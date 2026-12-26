-- Карточка SQL
-- Название: Модерация: словарь
-- Тема: Модерация: чат
-- Что делает: Загружает слова, за которые фильтр будет наказывать, и правила против спама.
-- Где используется: Автоматическая модерация чата и личных сообщений.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Пока никого не наказывает: это включит файл 067 после выпуска. Прежний фильтр ников и чата не меняет. Сначала 063. Повтор безопасен.
-- По записи: тестовая нет, основная нет

-- ОСНОВНАЯ БАЗА, адрес начинается на kprk. В тестовой не запускать: там всё это уже есть.
-- The words live apart from kapli_banned_words, so the check of nicknames stays exactly as it was. Whole words only: a word inside another word is not a match.

begin;
set local lock_timeout = '10s';
do $$ begin
  if to_regprocedure('public.kapli_mod_record_violation(uuid,text,text,bigint,text)') is null then raise exception 'Сначала файл 063. Ничего не изменено.'; end if;
end $$;

create table if not exists public.kapli_insult_words (word text primary key);
alter table public.kapli_insult_words enable row level security;
revoke all on table public.kapli_insult_words from public, anon, authenticated;
insert into public.kapli_insult_words(word) values
  ('идиот'), ('идиоты'), ('идиота'), ('идиотом'), ('1диот'), ('иди0т'), ('дебил'), ('дебилы'),
  ('дебила'), ('дебилом'), ('д3бил'), ('дeбил'), ('деб1л'), ('кретин'), ('кретины'), ('кретина'),
  ('придурок'), ('придурки'), ('придурка'), ('тупица'), ('тупорылый'), ('тупорылая'), ('безмозглый'), ('имбецил'),
  ('кретиноид'), ('урод'), ('уроды'), ('уродина'), ('мразь'), ('мразота'), ('гнида'), ('гниды'),
  ('тварь'), ('твари'), ('ублюдок'), ('ублюдки'), ('выродок'), ('выродки'), ('ничтожество'), ('чмо'),
  ('падла'), ('паскуда'), ('сволочь'), ('сволочи'), ('мудак'), ('мудаки'), ('мудила'), ('мудозвон'),
  ('мyдак'), ('мудaк'), ('говнюк'), ('говнюки'), ('говноед'), ('долбоеб'), ('долбоёб'), ('долбаеб'),
  ('долбаёб'), ('еблан'), ('ебланы'), ('охламон'), ('пиздюк'), ('пиздобол'), ('пизданутый'), ('уебок'),
  ('уёбок'), ('уебки'), ('сука'), ('суки'), ('сукин'), ('сучка'), ('сyка'), ('cyка'),
  ('гандон'), ('гондон'), ('шлюха'), ('шлюхи'), ('пидор'), ('пидоры'), ('пидорас'), ('пидорасы'),
  ('педераст'), ('педерасты'), ('гомик'), ('гомики'), ('п1дор'), ('пид0р'), ('пидop'), ('пид0рас'),
  ('п1дорас'), ('пидopac'), ('пидоp'), ('хуй'), ('хуи'), ('xуй'), ('хуy'), ('xyй')
on conflict (word) do nothing;

insert into public.kapli_review_phrases(phrase, phrase_norm) values ('Ну ты и чудик', 'nu ty i cudik') on conflict (phrase_norm) do nothing;

CREATE OR REPLACE FUNCTION public.kapli_mod_skeleton(p text, p_three text DEFAULT 'e'::text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select regexp_replace(
    regexp_replace(
      replace(
        translate(
          translate(
            lower(coalesce(p, '')),
            'абвгдеёжзийклмнопрстуфхцчшщыэюя',
            'abvgdeezziiklmnoprstufxccssyeua'
          ),
          '012456789',
          'oizasgtbg'
        ),
        '3',
        case
          when lower(coalesce(p_three, 'e')) in ('з', 'z') then 'z'
          else 'e'
        end
      ),
      '[ъь]',
      '',
      'g'
    ),
    '(.)\1+',
    '\1',
    'g'
  );
$function$;

create or replace function public.kapli_mod_is_insult(p text)
 returns boolean
 language sql
 stable security definer
 set search_path to ''
as $function$
  select exists (
    select 1 from public.kapli_insult_words w
    where public.kapli_mod_skeleton(w.word, 'e') in (select t from regexp_split_to_table(public.kapli_mod_skeleton(p, 'e'), '[^a-z0-9]+') t where t <> '')
       or public.kapli_mod_skeleton(w.word, 'з') in (select t from regexp_split_to_table(public.kapli_mod_skeleton(p, 'з'), '[^a-z0-9]+') t where t <> ''));
$function$;

CREATE OR REPLACE FUNCTION public.kapli_review_phrase_match(p_body text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with normalized as (
    select trim(regexp_replace(
      public.kapli_mod_skeleton(coalesce(p_body, ''), 'e'),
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
$function$;

CREATE OR REPLACE FUNCTION public.kapli_review_queue_capture(p_source text, p_body text, p_matched_phrase text, p_recipient uuid DEFAULT NULL::uuid, p_recipient_nickname text DEFAULT NULL::text, p_source_id bigint DEFAULT NULL::bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    public.kapli_mod_skeleton(p_body, 'e'), '[^a-z0-9]+', ' ', 'g'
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
$function$;

CREATE OR REPLACE FUNCTION public.kapli_message_guard_check(p_user_id uuid, p_source text, p_body text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  prior_at timestamptz;
  event_at timestamptz := clock_timestamp();
  event_hash text;
  burst_n integer;
  repeat_n integer;
  event_id bigint;
begin
  if auth.uid() is null or p_user_id is distinct from auth.uid()
     or p_source not in ('chat','dm') or p_body is null then
    raise exception 'invalid_message_guard' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  event_hash := md5(regexp_replace(lower(btrim(p_body)), '\s+', ' ', 'g'));
  select max(e.created_at) into prior_at
    from public.kapli_message_guard_events e
   where e.user_id = p_user_id;

  insert into public.kapli_message_guard_events(user_id, source, body_hash, created_at)
  values (p_user_id, p_source, event_hash, event_at)
  returning id into event_id;

  -- Keep only a short technical window; actual moderation evidence is stored separately.
  delete from public.kapli_message_guard_events
   where user_id = p_user_id and created_at < event_at - interval '2 days';

  select count(*)::integer into burst_n
    from public.kapli_message_guard_events e
   where e.user_id = p_user_id and e.created_at >= event_at - interval '10 seconds';

  select count(*)::integer into repeat_n
    from public.kapli_message_guard_events e
   where e.user_id = p_user_id and e.body_hash = event_hash
     and e.created_at >= event_at - interval '60 seconds';

  -- Record one violation when a threshold is first reached in the current sliding window.
  if repeat_n = 3 or burst_n = 5 then
    perform public.kapli_mod_record_violation(
      p_user_id, 'spam', p_source, null, left(p_body, 1000)
    );
    return 'spam';
  end if;

  if prior_at is not null and prior_at > event_at - interval '3 seconds' then
    -- Return instead of raising: the attempt must commit so burst detection can count it.
    return 'too_fast';
  end if;

  return 'ok';
end;
$function$;

revoke all on function public.kapli_mod_skeleton(text,text), public.kapli_mod_is_insult(text), public.kapli_review_phrase_match(text),
  public.kapli_review_queue_capture(text,text,text,uuid,text,bigint), public.kapli_message_guard_check(uuid,text,text) from public, anon, authenticated;
commit;

-- must be: 96, true, true, true
select (select count(*) from public.kapli_insult_words) as "слов в словаре", public.kapli_mod_is_insult('ну ты и иди0т!') as "оскорбление узнаёт",
  not public.kapli_mod_is_insult('привет, хорошая игра') as "обычный текст пропускает",
  not has_table_privilege('anon', 'public.kapli_insult_words', 'select') and not has_table_privilege('authenticated', 'public.kapli_insult_words', 'select') as "словарь скрыт";
