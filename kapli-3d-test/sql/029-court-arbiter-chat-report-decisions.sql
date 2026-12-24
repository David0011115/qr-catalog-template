-- Карточка SQL
-- Название: Решение по жалобе
-- Тема: Модерация: жалобы
-- Что делает: Арбитр присылает официальное решение по жалобе на чат.
-- Где используется: Переписка «Арбитр».
-- Повтор: безопасен
-- Обратим: частично, у старых сообщений появился срок показа
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · migration 029 · court-arbiter decisions for public chat reports
-- Target: Supabase TEST project kccwtpveezsrgwfnflhf.
-- Extends the existing official Arbiter thread used by appeals.
-- Public-chat report decisions are sent to the reported player; player-visible messages expire after 48 hours.
-- Rows are retained in the database. No automatic sanctions are issued.
-- Does not touch production or player_saves.

begin;

do $$
begin
  if to_regclass('public.kapli_system_messages') is null then
    raise exception 'missing_required_table: public.kapli_system_messages (apply 023 first)';
  end if;
  if to_regclass('public.kapli_moderation_queue') is null then
    raise exception 'missing_required_table: public.kapli_moderation_queue';
  end if;
end;
$$;

-- Reuse the same official message channel for appeals and chat-report decisions.
alter table public.kapli_system_messages
  alter column appeal_id drop not null,
  alter column sanction_id drop not null;

alter table public.kapli_system_messages
  add column if not exists queue_id bigint
    references public.kapli_moderation_queue(id) on delete restrict,
  add column if not exists message_type text not null default 'appeal',
  add column if not exists expires_at timestamptz;

-- Existing appeal messages also follow the agreed 48-hour player-visible window.
update public.kapli_system_messages
   set expires_at = created_at + interval '48 hours'
 where expires_at is null;

alter table public.kapli_system_messages
  alter column expires_at set default (now() + interval '48 hours'),
  alter column expires_at set not null;

alter table public.kapli_system_messages
  drop constraint if exists kapli_system_messages_decision_check,
  drop constraint if exists kapli_system_messages_message_type_check,
  drop constraint if exists kapli_system_messages_reference_check;

alter table public.kapli_system_messages
  add constraint kapli_system_messages_decision_check
    check (decision in ('accepted','rejected','resolved','dismissed')),
  add constraint kapli_system_messages_message_type_check
    check (message_type in ('appeal','complaint')),
  add constraint kapli_system_messages_reference_check
    check (
      (message_type = 'appeal' and appeal_id is not null and queue_id is null and sanction_id is not null)
      or
      (message_type = 'complaint' and appeal_id is null and queue_id is not null and sanction_id is null)
    );

create unique index if not exists kapli_system_messages_queue_uidx
  on public.kapli_system_messages(queue_id)
  where queue_id is not null;

create index if not exists kapli_system_messages_recipient_expiry_idx
  on public.kapli_system_messages(recipient, expires_at desc, id desc);

-- The player sees only unexpired messages; the database keeps the full record.
create or replace function public.kapli_mod_my_system_thread()
returns table(last_id bigint,last_body text,last_at timestamptz,unread integer)
language plpgsql stable security definer set search_path=''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode='P0001';
  end if;

  return query
    select m.id, m.body, m.created_at,
      (select count(*)::int
         from public.kapli_system_messages u
        where u.recipient=auth.uid()
          and u.expires_at > now()
          and u.read_at is null)
      from public.kapli_system_messages m
     where m.recipient=auth.uid()
       and m.expires_at > now()
     order by m.id desc
     limit 1;
end;
$$;

drop function if exists public.kapli_mod_my_system_messages(bigint,integer);
create function public.kapli_mod_my_system_messages(p_after bigint default null,p_limit integer default 60)
returns table(id bigint,mine boolean,body text,created_at timestamptz,read_at timestamptz,expires_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode='P0001';
  end if;

  return query
    select m.id,false,m.body,m.created_at,m.read_at,m.expires_at
      from public.kapli_system_messages m
     where m.recipient=auth.uid()
       and m.expires_at > now()
       and (p_after is null or m.id > p_after)
     order by m.id desc
     limit least(greatest(coalesce(p_limit,60),1),100);
end;
$$;

create or replace function public.kapli_mod_my_system_read()
returns integer language plpgsql security definer set search_path=''
as $$
declare n integer;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode='P0001';
  end if;

  update public.kapli_system_messages
     set read_at=now()
   where recipient=auth.uid()
     and expires_at > now()
     and read_at is null;
  get diagnostics n=row_count;
  return n;
end;
$$;

-- Final decisions on public-chat reports generate one official court message.
-- "in_review" only changes queue ownership/status and never sends a message.
create or replace function public.kapli_mod_admin_resolve_queue(
  p_queue_id bigint,
  p_status text,
  p_note text default ''
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  q record;
  reviewer_nickname text;
  clean_note text;
  message_body text;
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;

  if p_status is null or p_status not in ('in_review','resolved','dismissed') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;

  select mq.id, mq.category, mq.source, mq.source_id, mq.reported_user_id
    into q
    from public.kapli_moderation_queue mq
   where mq.id = p_queue_id
     and mq.status in ('pending','in_review')
   for update;

  if not found then
    return false;
  end if;

  clean_note := left(coalesce(p_note,''),1000);

  update public.kapli_moderation_queue
     set status = p_status,
         assigned_to = case when p_status = 'in_review' then auth.uid() else assigned_to end,
         resolved_at = case when p_status in ('resolved','dismissed') then now() else null end,
         resolution = clean_note
   where id = p_queue_id;

  if p_status in ('resolved','dismissed')
     and q.category = 'chat_report'
     and q.source = 'chat'
     and q.reported_user_id is not null then

    select nullif(btrim(pp.nickname),'')
      into reviewer_nickname
      from public.player_profiles pp
     where pp.user_id = auth.uid();

    message_body :=
      '⚖️ АРБИТР СУДА' || E'\n' ||
      'ОФИЦИАЛЬНОЕ ПОСТАНОВЛЕНИЕ' || E'\n' ||
      '━━━━━━━━━━━━━━━━━━━━' || E'\n\n' ||
      'Жалоба №' || q.id || E'\n' ||
      'Сообщение публичного чата №' || q.source_id || E'\n\n' ||
      'РЕШЕНИЕ' || E'\n' ||
      case
        when p_status = 'resolved' then 'Жалоба удовлетворена.'
        else 'Жалоба отклонена.'
      end ||
      case
        when clean_note <> '' then
          E'\n\nКОММЕНТАРИЙ АДМИНИСТРАЦИИ' || E'\n«' ||
          left(clean_note,650) || '»'
        else ''
      end ||
      E'\n\nРАССМОТРЕЛ' || E'\n' ||
      coalesce(reviewer_nickname,'Администрация');

    insert into public.kapli_system_messages(
      recipient, appeal_id, sanction_id, decision, body,
      queue_id, message_type, expires_at
    )
    values (
      q.reported_user_id, null, null, p_status, left(message_body,1000),
      q.id, 'complaint', now() + interval '48 hours'
    )
    on conflict (queue_id) where queue_id is not null do nothing;
  end if;

  return true;
end;
$$;

revoke all on function public.kapli_mod_my_system_thread() from public,anon,authenticated;
revoke all on function public.kapli_mod_my_system_messages(bigint,integer) from public,anon,authenticated;
revoke all on function public.kapli_mod_my_system_read() from public,anon,authenticated;
revoke all on function public.kapli_mod_admin_resolve_queue(bigint,text,text) from public,anon,authenticated;

grant execute on function public.kapli_mod_my_system_thread() to authenticated;
grant execute on function public.kapli_mod_my_system_messages(bigint,integer) to authenticated;
grant execute on function public.kapli_mod_my_system_read() to authenticated;
grant execute on function public.kapli_mod_admin_resolve_queue(bigint,text,text) to authenticated;

comment on column public.kapli_system_messages.expires_at is
  'Player-visible expiry. The message row remains stored after expiry for audit/history.';

commit;
