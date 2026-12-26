-- Карточка SQL
-- Название: Модерация: включить фильтр
-- Тема: Модерация: чат
-- Что делает: Включает автоматические муты, защиту от спама и действие наказаний в чате и личных сообщениях.
-- Где используется: Общий чат и личные сообщения основной игры.
-- Повтор: безопасен
-- Обратим: да, прежние функции лежат в копии 061
-- Важно: ТОЛЬКО ПОСЛЕ ВЫПУСКА 2.10.0: прежняя игра не умеет объяснить игроку мут. Заменяет две функции: отправку в чат и личное сообщение. Сначала 062–065. Повтор безопасен.
-- По записи: тестовая нет, основная нет

-- ОСНОВНАЯ БАЗА, адрес начинается на kprk. В тестовой не запускать: там всё это уже есть.
begin;
set local lock_timeout = '10s';
do $$ begin
  if to_regprocedure('public.kapli_mod_is_insult(text)') is null then raise exception 'Сначала файл 064. Ничего не изменено.'; end if;
  if not exists (select 1 from public.kapli_admins) then raise exception 'Сначала файл 065. Ничего не изменено.'; end if;
end $$;

CREATE OR REPLACE FUNCTION public.kapli_chat_before_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  me uuid := auth.uid();
  nick text;
  clean_body text := btrim(regexp_replace(coalesce(new.body, ''), '\s+', ' ', 'g'));
  banned_kind text;
  review_phrase text;
  guard_result text;
  daily_n integer;
begin
  if me is null then raise exception 'not_signed_in' using errcode = 'P0001'; end if;
  if clean_body = '' or char_length(clean_body) > 200 then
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

  if public.kapli_mod_is_insult(clean_body) then
    perform public.kapli_mod_record_violation(me, 'insult', 'chat', null, clean_body);
    return null;
  end if;
  -- the list of the main game: the message does not pass, nobody is punished
  banned_kind := public.kapli_text_banned(clean_body);
  if banned_kind = 'bad' then return null; end if;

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
  new.hidden := false;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.kapli_dm_send(p_nick text, p_body text)
 RETURNS TABLE(id bigint, created_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if other is null or not public.kapli_dm_allowed(me, other) then
    raise exception 'not_friends';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if (select count(*) from public.kapli_dm d
       where d.sender = me and d.created_at > now() - interval '1 day') >= 500 then
    raise exception 'daily_limit';
  end if;

  if public.kapli_mod_is_insult(t) then
    perform public.kapli_mod_record_violation(me, 'insult', 'dm', null, t);
    return;
  end if;
  banned_kind := public.kapli_text_banned(t);
  if banned_kind = 'bad' then return; end if;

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
$function$;

revoke all on function public.kapli_chat_before_insert() from public, anon, authenticated;
revoke all on function public.kapli_dm_send(text,text) from public, anon;
grant execute on function public.kapli_dm_send(text,text) to authenticated;

-- по этой функции панель видит, что наказания в игре уже действуют
create or replace function public.kapli_mod_rules_on() returns boolean
language sql stable set search_path to '' as 'select true';
revoke all on function public.kapli_mod_rules_on() from public, anon;
grant execute on function public.kapli_mod_rules_on() to authenticated;
commit;

-- must be: true, true, true
select pg_get_functiondef('public.kapli_chat_before_insert()'::regprocedure) like '%kapli_mod_is_insult%' as "чат под фильтром",
  pg_get_functiondef('public.kapli_dm_send(text,text)'::regprocedure) like '%kapli_mod_is_insult%' as "личные под фильтром",
  to_regprocedure('public.kapli_mod_rules_on()') is not null as "панель знает";
