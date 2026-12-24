-- Карточка SQL
-- Название: Письма Арбитра
-- Тема: Модерация: жалобы
-- Что делает: Ответ по апелляции приходит игроку официальным сообщением.
-- Где используется: Переписка «Арбитр» в тестовой игре.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · official appeal messages and staff appeal alerts
-- Apply manually in Supabase SQL Editor for TEST project kccwtpveezsrgwfnflhf.
-- Does not touch production, player_saves, or game data.
begin;
create table if not exists public.kapli_system_messages (
 id bigint generated always as identity primary key,
 recipient uuid not null references auth.users(id) on delete cascade,
 appeal_id bigint not null references public.kapli_moderation_appeals(id) on delete cascade,
 sanction_id bigint not null references public.kapli_sanctions(id) on delete cascade,
 decision text not null check (decision in ('accepted','rejected')),
 body text not null check (char_length(body) between 1 and 1000),
 created_at timestamptz not null default now(),
 read_at timestamptz,
 unique (appeal_id)
);
create index if not exists kapli_system_messages_recipient_idx on public.kapli_system_messages(recipient,id desc);
alter table public.kapli_system_messages enable row level security;
revoke all on public.kapli_system_messages from public,anon,authenticated;
drop policy if exists kapli_system_messages_read_own on public.kapli_system_messages;
create policy kapli_system_messages_read_own on public.kapli_system_messages for select to authenticated using ((select auth.uid())=recipient);

create or replace function public.kapli_mod_my_system_thread()
returns table(last_id bigint,last_body text,last_at timestamptz,unread integer)
language plpgsql stable security definer set search_path=''
as $$
begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='P0001'; end if;
 return query select m.id,m.body,m.created_at,
  (select count(*)::int from public.kapli_system_messages u where u.recipient=auth.uid() and u.read_at is null)
 from public.kapli_system_messages m where m.recipient=auth.uid() order by m.id desc limit 1;
end; $$;

create or replace function public.kapli_mod_my_system_messages(p_after bigint default null,p_limit integer default 60)
returns table(id bigint,mine boolean,body text,created_at timestamptz,read_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='P0001'; end if;
 return query select m.id,false,m.body,m.created_at,m.read_at from public.kapli_system_messages m
 where m.recipient=auth.uid() and (p_after is null or m.id>p_after) order by m.id desc
 limit least(greatest(coalesce(p_limit,60),1),100);
end; $$;

create or replace function public.kapli_mod_my_system_read()
returns integer language plpgsql security definer set search_path=''
as $$
declare n integer;
begin
 if auth.uid() is null then raise exception 'not_authenticated' using errcode='P0001'; end if;
 update public.kapli_system_messages set read_at=now() where recipient=auth.uid() and read_at is null;
 get diagnostics n=row_count; return n;
end; $$;

create or replace function public.kapli_mod_admin_review_appeal(p_appeal_id bigint,p_decision text,p_note text default '')
returns boolean language plpgsql security definer set search_path=''
as $$
declare sid bigint; skind text; target uuid; actor_role text; clean_note text;
begin
 if not public.kapli_mod_is_moderator() then raise exception 'staff_only' using errcode='P0001'; end if;
 if p_decision not in ('accepted','rejected') then raise exception 'invalid_decision' using errcode='P0001'; end if;
 select a.sanction_id,s.kind,a.user_id into sid,skind,target from public.kapli_moderation_appeals a
 join public.kapli_sanctions s on s.id=a.sanction_id where a.id=p_appeal_id and a.status='pending' for update of a;
 if sid is null then return false; end if;
 if p_decision='accepted' and skind in ('ban','temp_ban') and not public.kapli_mod_is_admin() then
  raise exception 'admin_ban_only' using errcode='P0001';
 end if;
 clean_note:=left(coalesce(p_note,''),1000);
 update public.kapli_moderation_appeals set status=p_decision,reviewed_by=auth.uid(),reviewed_at=now(),review_note=clean_note
 where id=p_appeal_id and status='pending';
 if p_decision='accepted' then
  update public.kapli_sanctions set revoked_at=now(),revoked_by=auth.uid(),revoke_reason='Апелляция удовлетворена'
   where id=sid and revoked_at is null;
  actor_role:=case when public.kapli_mod_is_admin() then 'admin' else 'moderator' end;
  insert into public.kapli_moderation_actions(action,actor_user_id,actor_role,target_user_id,sanction_id,sanction_kind,reason)
  values('appeal_sanction_revoked',auth.uid(),actor_role,target,sid,skind,left(coalesce(clean_note,'Апелляция удовлетворена'),500));
 end if;
 insert into public.kapli_system_messages(recipient,appeal_id,sanction_id,decision,body)
 values(target,p_appeal_id,sid,p_decision,
  'Ваше обращение по апелляции #'||p_appeal_id||' (наказание #'||sid||') рассмотрено. Решение: '||
  case when p_decision='accepted' then 'апелляция удовлетворена.' else 'апелляция отклонена.' end||
  case when clean_note<>'' then E'\nКомментарий администрации: '||clean_note else '' end)
 on conflict(appeal_id) do nothing;
 return true;
end; $$;

revoke all on function public.kapli_mod_my_system_thread() from public,anon;
revoke all on function public.kapli_mod_my_system_messages(bigint,integer) from public,anon;
revoke all on function public.kapli_mod_my_system_read() from public,anon;
revoke all on function public.kapli_mod_admin_review_appeal(bigint,text,text) from public,anon,authenticated;
grant execute on function public.kapli_mod_my_system_thread() to authenticated;
grant execute on function public.kapli_mod_my_system_messages(bigint,integer) to authenticated;
grant execute on function public.kapli_mod_my_system_read() to authenticated;
grant execute on function public.kapli_mod_admin_review_appeal(bigint,text,text) to authenticated;
commit;
