-- Карточка SQL
-- Название: Апелляции игроков
-- Тема: Модерация: жалобы
-- Что делает: Игрок может оспорить наказание и видеть ответ.
-- Где используется: Окно наказания в игре.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · migration 020 · player appeals for every sanction
-- Apply manually in Supabase SQL Editor for TEST project kccwtpveezsrgwfnflhf.
-- Adds a player-facing appeal history endpoint and restricts submissions to active sanctions.
-- Does not touch production, player_saves, or game data.

begin;

create or replace function public.kapli_mod_my_appeals()
returns table (
  sanction_id bigint,
  kind text,
  reason text,
  source text,
  sanction_created_at timestamptz,
  ends_at timestamptz,
  revoked_at timestamptz,
  appeal_id bigint,
  appeal_status text,
  appeal_created_at timestamptz,
  review_note text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  return query
    select s.id, s.kind, s.reason, s.source, s.created_at, s.ends_at, s.revoked_at,
           a.id, a.status, a.created_at, a.review_note
      from public.kapli_sanctions s
      left join public.kapli_moderation_appeals a
        on a.sanction_id = s.id and a.user_id = auth.uid()
     where s.user_id = auth.uid()
     order by s.created_at desc
     limit 100;
end;
$$;

-- Keep the existing one-appeal-per-sanction rule. An appeal is accepted only
-- while the sanction is active; this covers mute, temporary ban and permanent ban.
create or replace function public.kapli_mod_submit_appeal(p_sanction_id bigint, p_body text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare new_id bigint;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if char_length(trim(coalesce(p_body,''))) < 10 or char_length(p_body) > 2000 then
    raise exception 'appeal_length' using errcode = 'P0001';
  end if;
  if not exists (
    select 1
      from public.kapli_sanctions s
     where s.id = p_sanction_id
       and s.user_id = auth.uid()
       and s.revoked_at is null
       and (s.kind = 'ban' or s.ends_at > now())
  ) then
    raise exception 'sanction_not_active_or_not_owned' using errcode = 'P0001';
  end if;

  insert into public.kapli_moderation_appeals(sanction_id, user_id, body)
  values (p_sanction_id, auth.uid(), trim(p_body))
  returning id into new_id;
  return new_id;
exception when unique_violation then
  raise exception 'appeal_already_sent' using errcode = 'P0001';
end;
$$;

-- Staff can read appeals; moderators may decide mute appeals, while SQL review
-- policy keeps temporary/permanent account-ban revocation admin-only.
create or replace function public.kapli_mod_staff_appeals(p_status text default 'pending')
returns table (
  id bigint,
  sanction_id bigint,
  user_id uuid,
  nickname text,
  body text,
  status text,
  created_at timestamptz,
  review_note text,
  sanction_kind text,
  sanction_reason text,
  ends_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;
  return query
    select a.id, a.sanction_id, a.user_id, p.nickname, a.body, a.status,
           a.created_at, a.review_note, s.kind, s.reason, s.ends_at
      from public.kapli_moderation_appeals a
      join public.kapli_sanctions s on s.id = a.sanction_id
      left join public.player_profiles p on p.user_id = a.user_id
     where p_status = 'all' or a.status = p_status
     order by a.created_at desc
     limit 200;
end;
$$;

revoke all on function public.kapli_mod_my_appeals() from public, anon;
revoke all on function public.kapli_mod_submit_appeal(bigint,text) from public, anon;
revoke all on function public.kapli_mod_staff_appeals(text) from public, anon;
grant execute on function public.kapli_mod_my_appeals() to authenticated;
grant execute on function public.kapli_mod_submit_appeal(bigint,text) to authenticated;
grant execute on function public.kapli_mod_staff_appeals(text) to authenticated;

commit;
