-- Карточка SQL
-- Название: Спорные фразы
-- Тема: Модерация: чат
-- Что делает: Отправляет неясное сообщение на проверку человеку.
-- Где используется: Очередь дел в панели.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · migration 019
-- Hold explicitly configured context-dependent phrases for administrator review.
-- No automatic mute/ban is issued for review matches.
-- Target: Supabase TEST project kccwtpveezsrgwfnflhf.
-- Run manually in the TEST SQL Editor after migration 017.
-- Does not touch production, player_saves, or gameplay data.

begin;

-- This is deliberately a separate allowlisted phrase set. A NULL result from
-- kapli_text_banned() means "not an obvious insult/spam match", NOT "ambiguous".
create table if not exists public.kapli_review_phrases (
  id bigint generated always as identity primary key,
  phrase text not null,
  phrase_norm text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

alter table public.kapli_review_phrases enable row level security;
revoke all on public.kapli_review_phrases from public, anon, authenticated;

-- Initial phrase comes from the previously tested ambiguous example.
-- It is held for review only; it does not trigger a sanction.
insert into public.kapli_review_phrases(phrase, phrase_norm)
values ('Ну ты и чудик', 'nu ty i cudik')
on conflict (phrase_norm) do update
  set phrase = excluded.phrase, active = true;

-- Match only complete phrase sequences after the same Cyrillic/leet skeleton
-- normalization used by the existing filter. Punctuation is treated as a separator.
create or replace function public.kapli_review_phrase_match(p_body text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  with normalized as (
    select trim(regexp_replace(
      public.kapli_skeleton(coalesce(p_body, ''), 'e'),
      '[^a-z0-9]+', ' ', 'g'
    )) as body_norm
  )
  select rp.phrase
    from public.kapli_review_phrases rp, normalized n
   where rp.active
     and n.body_norm <> ''
     and position(' ' || rp.phrase_norm || ' ' in ' ' || n.body_norm || ' ') > 0
   order by char_length(rp.phrase_norm) desc, rp.id
   limit 1;
$$;

-- Internal capture routine. It keeps the original text and context in the
-- existing staff-only queue, deduplicates identical submissions, and caps
-- automatic review cases at five per player/source per ten minutes.
create or replace function public.kapli_review_queue_capture(
  p_source text,
  p_body text,
  p_matched_phrase text,
  p_recipient uuid default null,
  p_recipient_nickname text default null,
  p_source_id bigint default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  nick text;
  body_norm text;
  recent_n integer;
begin
  if me is null or p_source not in ('chat','dm')
     or p_body is null or char_length(p_body) > 500
     or nullif(btrim(p_matched_phrase), '') is null then
    raise exception 'invalid_review_capture' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(me::text || ':review:' || p_source, 0)
  );

  select p.nickname into nick
    from public.player_profiles p
   where p.user_id = me;

  body_norm := trim(regexp_replace(
    public.kapli_skeleton(p_body, 'e'), '[^a-z0-9]+', ' ', 'g'
  ));

  -- Do not create duplicate open cases for the same text in a short window.
  if exists (
    select 1
      from public.kapli_moderation_queue q
     where q.reported_user_id = me
       and q.source = p_source
       and q.category = 'other'
       and q.status in ('pending','in_review')
       and q.created_at >= now() - interval '10 minutes'
       and q.evidence->>'body_norm' = body_norm
  ) then
    return false;
  end if;

  select count(*)::integer into recent_n
    from public.kapli_moderation_queue q
   where q.reported_user_id = me
     and q.source = p_source
     and q.category = 'other'
     and q.created_at >= now() - interval '10 minutes';

  if recent_n >= 5 then
    return false;
  end if;

  insert into public.kapli_moderation_queue(
    category, priority, status, reported_user_id, reporter_user_id,
    source, source_id, evidence
  )
  values (
    'other', 'normal', 'pending', me, null,
    p_source, p_source_id,
    jsonb_build_object(
      'case_type', 'ambiguous_message_review',
      'review_reason', 'Совпадение с фразой, требующей контекстной проверки',
      'matched_phrase', p_matched_phrase,
      'body_snapshot', left(p_body, 500),
      'body_norm', body_norm,
      'nickname_snapshot', coalesce(nick, 'Игрок без профиля'),
      'submitted_at', clock_timestamp(),
      'recipient_user_id', p_recipient,
      'recipient_nickname', p_recipient_nickname,
      'automatic_sanction', false
    )
  );

  return true;
end;
$$;

revoke all on function public.kapli_review_phrase_match(text)
  from public, anon, authenticated;
revoke all on function public.kapli_review_queue_capture(text,text,text,uuid,text,bigint)
  from public, anon, authenticated;

-- Public chat: preserve all existing sanction, dictionary, daily-cap and flood
-- checks. A review phrase is held from publication and routed to the staff queue.
create or replace function public.kapli_chat_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  nick text;
  clean_body text := btrim(coalesce(new.body, ''));
  banned_kind text;
  review_phrase text;
  guard_result text;
  daily_n integer;
begin
  if me is null then raise exception 'not_signed_in' using errcode = 'P0001'; end if;
  if clean_body = '' or char_length(clean_body) > 500 then
    raise exception 'invalid_message' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.kapli_sanctions s
     where s.user_id = me and s.revoked_at is null
       and s.kind in ('ban','temp_ban') and (s.kind = 'ban' or s.ends_at > now())
  ) then
    if exists (select 1 from public.kapli_sanctions s
      where s.user_id = me and s.revoked_at is null and s.kind = 'ban') then
      raise exception 'banned' using errcode = 'P0001';
    end if;
    raise exception 'temp_banned' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.kapli_sanctions s
    where s.user_id = me and s.revoked_at is null
      and s.kind = 'mute' and s.ends_at > now()) then
    raise exception 'muted' using errcode = 'P0001';
  end if;

  select p.nickname into nick from public.player_profiles p where p.user_id = me;
  if nick is null or btrim(nick) = '' then
    raise exception 'profile_missing' using errcode = 'P0001';
  end if;

  banned_kind := public.kapli_text_banned(clean_body);
  if banned_kind is not null then
    if banned_kind in ('insult','spam') then
      perform public.kapli_mod_record_violation(me,banned_kind,'chat',null,clean_body);
    end if;
    return null;
  end if;

  review_phrase := public.kapli_review_phrase_match(clean_body);
  if review_phrase is not null then
    perform public.kapli_review_queue_capture('chat', clean_body, review_phrase, null, null, new.id);
    return null;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  select count(*)::integer into daily_n
    from public.kapli_chat c
   where c.user_id = me
     and c.created_at >= ((now() at time zone 'UTC')::date::timestamp at time zone 'UTC');
  if daily_n >= 500 then
    raise exception 'daily_limit' using errcode = 'P0001';
  end if;

  guard_result := public.kapli_message_guard_check(me, 'chat', clean_body);
  if guard_result <> 'ok' then return null; end if;

  new.user_id := me;
  new.nickname := nick;
  new.body := clean_body;
  new.created_at := now();
  return new;
end;
$$;

-- DMs: preserve friend/block, sanction, daily-cap and flood checks. Review matches
-- are not delivered to the recipient and do not cause an automatic sanction.
create or replace function public.kapli_dm_send(p_nick text, p_body text)
returns table (id bigint, created_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  other uuid := public.kapli_find_player(p_nick);
  t text := btrim(coalesce(p_body, ''));
  other_nick text;
  banned_kind text;
  review_phrase text;
  guard_result text;
begin
  if me is null then raise exception 'not_signed_in' using errcode = 'P0001'; end if;
  if t = '' then raise exception 'empty'; end if;
  if exists (
    select 1 from public.kapli_sanctions s
     where s.user_id = me and s.revoked_at is null
       and s.kind in ('ban','temp_ban') and (s.kind = 'ban' or s.ends_at > now())
  ) then
    if exists (select 1 from public.kapli_sanctions s
      where s.user_id = me and s.revoked_at is null and s.kind = 'ban') then
      raise exception 'banned' using errcode = 'P0001';
    end if;
    raise exception 'temp_banned' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.kapli_sanctions s
    where s.user_id = me and s.revoked_at is null
      and s.kind = 'mute' and s.ends_at > now()) then
    raise exception 'muted' using errcode = 'P0001';
  end if;
  if other is null or not public.kapli_are_friends(me, other)
     or public.kapli_is_blocked(me, other) then
    raise exception 'not_friends';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if (select count(*) from public.kapli_dm d
       where d.sender = me and d.created_at > now() - interval '1 day') >= 500 then
    raise exception 'daily_limit';
  end if;

  banned_kind := public.kapli_text_banned(t);
  if banned_kind is not null then
    if banned_kind in ('insult','spam') then
      perform public.kapli_mod_record_violation(me,banned_kind,'dm',null,t);
    end if;
    return;
  end if;

  review_phrase := public.kapli_review_phrase_match(t);
  if review_phrase is not null then
    select p.nickname into other_nick
      from public.player_profiles p where p.user_id = other;
    perform public.kapli_review_queue_capture(
      'dm', t, review_phrase, other, other_nick, null
    );
    return;
  end if;

  guard_result := public.kapli_message_guard_check(me, 'dm', t);
  if guard_result <> 'ok' then return; end if;

  return query
    insert into public.kapli_dm(sender,recipient,body)
    values (me,other,left(t,300))
    returning public.kapli_dm.id, public.kapli_dm.created_at;
end;
$$;

revoke all on function public.kapli_dm_send(text,text) from public, anon;
grant execute on function public.kapli_dm_send(text,text) to authenticated;

commit;

-- Verification after applying in TEST:
-- 1) Send "Ну ты и чудик" in public chat: it must not appear publicly and must create one queue item.
-- 2) Send the same phrase in a DM: it must not reach the recipient and must create one queue item.
-- 3) "Привет, как дела?", "идиотизм", and "суконный" must not create queue items.
-- 4) The queue is visible only through the existing administrator RPCs.
-- 5) No mute/ban/counter increment is expected for a review-only match.
