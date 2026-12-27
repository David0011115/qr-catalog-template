-- Карточка SQL
-- Название: Обращения в поддержку
-- Тема: Защита и уборка
-- Что делает: Игрок пишет в поддержку прямо в игре, ответ приходит туда же. Помощник поддержки пишет сам: принято, взято в работу и кем, исправлено, не подтвердилось, закрыто.
-- Где используется: Окно «Поддержка» в тестовой игре и вкладка «Обращения» в панели, видна только администратору.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Сначала файл 051. Каждую ночь сам удаляет контакты через 30 дней после закрытия, а обращения через 90.
-- По записи: тестовая да, основная нет

-- Kapli-3D TEST. Requests to the support. A signed-in player sees the requests of the account, a guest those of this browser
-- (a random key kept there). Only the administrator reads and answers. Can be run again.
begin;

create table if not exists public.kapli_support_requests (
  id bigint generated always as identity primary key,
  key_print text not null,
  user_id uuid references auth.users(id) on delete cascade,
  topic text not null check (topic in ('bug','login','reward','other')),
  contact text not null default '' check (char_length(contact) <= 254 and (contact = '' or contact ~ '^@[A-Za-z][A-Za-z0-9_]{4,31}$' or contact ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$')),   -- Telegram or mail, never a phone number
  version text not null default '' check (char_length(version) <= 40),
  report text not null default '' check (char_length(report) <= 3000),
  status text not null default 'new' check (status in ('new','checking','replied','answered','closed')),   -- checking: taken into work; answered: the player wrote again
  seen_id bigint not null default 0,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists kapli_support_requests_user_idx on public.kapli_support_requests (user_id, created_at);
create index if not exists kapli_support_requests_key_idx on public.kapli_support_requests (key_print, created_at);
create table if not exists public.kapli_support_messages (
  id bigint generated always as identity primary key,
  request_id bigint not null references public.kapli_support_requests(id) on delete cascade,
  author text not null check (author in ('player','helper','support')),   -- helper: the system writes by a decision of the administration, support: a person
  code text not null default '' check (code in ('','got','taken','fixed','denied','more','closed','coins')),   -- the text of a code lives in the game, so it is translated
  body text not null default '' check (char_length(body) <= 1000),
  check ((author = 'helper') = (code <> '') and (code <> '') <> (body <> '')),
  created_at timestamptz not null default now()
);
create index if not exists kapli_support_messages_request_idx on public.kapli_support_messages (request_id, id);
-- who took the request into work and who answered: the player reads the nickname, as in the letters of the Arbiter. Written so that an older copy of the tables gets it too
alter table public.kapli_support_requests add column if not exists assigned_to uuid references auth.users(id) on delete set null, add column if not exists assigned_at timestamptz;
alter table public.kapli_support_messages add column if not exists who text not null default '';
alter table public.kapli_support_messages drop constraint if exists kapli_support_messages_code_check;
alter table public.kapli_support_messages add constraint kapli_support_messages_code_check check (code in ('','got','taken','fixed','denied','more','closed','coins'));
alter table public.kapli_support_requests enable row level security;
alter table public.kapli_support_messages enable row level security;
revoke all on table public.kapli_support_requests, public.kapli_support_messages from public, anon, authenticated;

create or replace function public.kapli_support_clean() returns void
language plpgsql security definer set search_path = '' as $$
begin
  with c as (update public.kapli_support_requests set status = 'closed', closed_at = now(), updated_at = now()
    where status = 'replied' and updated_at < now() - interval '30 days' returning id)   -- answered long ago and the player is silent
  insert into public.kapli_support_messages (request_id, author, code) select c.id, 'helper', 'closed' from c;
  update public.kapli_support_requests set contact = '' where contact <> '' and closed_at < now() - interval '30 days';   -- the contact goes earlier than the talk
  delete from public.kapli_support_requests where closed_at < now() - interval '90 days';
end; $$;
-- mine: the account's own, or a guest's with the key of this browser
create or replace function public.kapli_support_mine(p_user uuid, p_print text, p_key text) returns boolean
language sql stable set search_path = '' as $$
  select case when p_user is not null then coalesce(p_user = auth.uid(), false) else p_print = public.kapli_recover_print(p_key) end; $$;

-- ===== the player, signed in or a guest =====
create or replace function public.kapli_support_send(p_key text, p_topic text, p_text text, p_contact text default '', p_version text default '', p_report text default '')
returns text
language plpgsql security definer set search_path = '' as $$
declare v_print text := public.kapli_recover_print(p_key); v_uid uuid := auth.uid(); v_text text := btrim(coalesce(p_text, '')); v_id bigint; v_msg bigint; v_day timestamptz := now() - interval '1 day';
begin
  if coalesce(p_topic, '') not in ('bug','login','reward','other') or char_length(v_text) not between 3 and 1000 then raise exception 'Bad request'; end if;
  if coalesce(p_contact, '') <> '' and (char_length(p_contact) > 254 or (p_contact !~ '^@[A-Za-z][A-Za-z0-9_]{4,31}$' and p_contact !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$')) then raise exception 'Bad contact'; end if;
  perform public.kapli_support_clean();
  perform pg_advisory_xact_lock(hashtext('kapli_support_send'));
  -- the answer was lost on the way and the player pressed the button again
  if exists (select 1 from public.kapli_support_requests r join public.kapli_support_messages m on m.request_id = r.id
    where r.key_print = v_print and r.user_id is not distinct from v_uid and r.created_at > now() - interval '10 minutes' and m.author = 'player' and m.body = v_text) then return 'ok'; end if;
  if (select count(*) from public.kapli_support_requests r where r.created_at > v_day and (r.key_print = v_print or r.user_id = v_uid)) >= 3 then return 'limit'; end if;
  -- a crowd of guests must not close the door for the accounts, and for the other guests only for an hour, not for the day
  if v_uid is null and (select count(*) from public.kapli_support_requests r where r.created_at > now() - interval '1 hour' and r.user_id is null) >= 60 then return 'busy'; end if;
  insert into public.kapli_support_requests (key_print, user_id, topic, contact, version, report)
    values (v_print, v_uid, p_topic, coalesce(p_contact, ''), left(coalesce(p_version, ''), 40), left(coalesce(p_report, ''), 3000)) returning id into v_id;
  insert into public.kapli_support_messages (request_id, author, body) values (v_id, 'player', v_text);
  insert into public.kapli_support_messages (request_id, author, code) values (v_id, 'helper', 'got') returning id into v_msg;
  update public.kapli_support_requests set seen_id = v_msg where id = v_id;   -- the player sees it at once, it is not a new answer
  return 'ok';
end; $$;

create or replace function public.kapli_support_list(p_key text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  return coalesce((select jsonb_agg(x.j order by x.id desc) from (
    select r.id, jsonb_build_object('id', r.id, 'topic', r.topic, 'status', case when r.status = 'answered' and r.assigned_to is not null then 'checking' else r.status end, 'created_at', r.created_at, 'updated_at', r.updated_at,
      'fresh', exists (select 1 from public.kapli_support_messages m where m.request_id = r.id and m.author <> 'player' and m.id > r.seen_id),
      'messages', (select jsonb_agg(jsonb_build_object('id', m.id, 'by', m.author, 'code', m.code, 'text', m.body, 'who', m.who, 'at', m.created_at) order by m.id)
        from public.kapli_support_messages m where m.request_id = r.id)) j
    from public.kapli_support_requests r where public.kapli_support_mine(r.user_id, r.key_print, p_key) order by r.id desc limit 10) x), '[]'::jsonb);
end; $$;

create or replace function public.kapli_support_seen(p_key text, p_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.kapli_support_requests r set seen_id = coalesce((select max(m.id) from public.kapli_support_messages m where m.request_id = r.id), 0)
    where r.id = p_id and public.kapli_support_mine(r.user_id, r.key_print, p_key);
  return found;
end; $$;

create or replace function public.kapli_support_reply(p_key text, p_id bigint, p_text text) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.kapli_support_requests; v_text text := btrim(coalesce(p_text, ''));
begin
  if char_length(v_text) not between 1 and 1000 then raise exception 'Bad request'; end if;
  select * into r from public.kapli_support_requests x where x.id = p_id and public.kapli_support_mine(x.user_id, x.key_print, p_key) for update;
  if r.id is null or r.status = 'closed' then return 'closed'; end if;
  if (select count(*) from public.kapli_support_messages m where m.request_id = r.id and m.author = 'player' and m.created_at > now() - interval '1 day') >= 10 then return 'limit'; end if;
  insert into public.kapli_support_messages (request_id, author, body) values (r.id, 'player', v_text);
  update public.kapli_support_requests set status = case when status = 'new' then 'new' else 'answered' end, updated_at = now() where id = r.id;
  return 'ok';
end; $$;

create or replace function public.kapli_support_close(p_key text, p_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.kapli_support_requests r set status = 'closed', closed_at = now(), updated_at = now()
    where r.id = p_id and r.status <> 'closed' and public.kapli_support_mine(r.user_id, r.key_print, p_key);
  return found;
end; $$;

-- ===== the administrator =====
create or replace function public.kapli_support_admin_list(p_closed boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  perform public.kapli_support_clean();
  return coalesce((select jsonb_agg(x.j order by x.updated_at desc) from (
    select r.updated_at, jsonb_build_object('id', r.id, 'topic', r.topic, 'status', r.status, 'contact', r.contact, 'version', r.version, 'report', r.report,
      'assigned_to', r.assigned_to, 'assigned_nick', (select p.nickname from public.player_profiles p where p.user_id = r.assigned_to), 'user_id', r.user_id, 'nick', (select p.nickname from public.player_profiles p where p.user_id = r.user_id),
      'created_at', r.created_at, 'updated_at', r.updated_at, 'closed_at', r.closed_at,
      'messages', (select jsonb_agg(jsonb_build_object('by', m.author, 'code', m.code, 'text', m.body, 'who', m.who, 'at', m.created_at) order by m.id)
        from public.kapli_support_messages m where m.request_id = r.id)) j
    from public.kapli_support_requests r where (r.status = 'closed') = coalesce(p_closed, false) order by r.updated_at desc limit 200) x), '[]'::jsonb);
end; $$;

create or replace function public.kapli_support_admin_act(p_id bigint, p_act text, p_text text default '') returns boolean
language plpgsql security definer set search_path = '' as $$
declare r public.kapli_support_requests; v_text text := left(btrim(coalesce(p_text, '')), 1000);
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  select * into r from public.kapli_support_requests x where x.id = p_id for update;
  if r.id is null or r.status = 'closed' then return false; end if;
  if p_act = 'take' then   -- a request of a colleague cannot be taken away, a second press changes nothing
    if r.assigned_to is not null then return r.assigned_to = auth.uid(); end if;
    if r.status not in ('new','answered') then return false; end if;
    insert into public.kapli_support_messages (request_id, author, code, who) values (r.id, 'helper', 'taken', public.kapli_staff_name());
    update public.kapli_support_requests set status = 'checking', assigned_to = auth.uid(), assigned_at = now(), updated_at = now() where id = r.id;
    return true;
  end if;
  update public.kapli_support_requests set assigned_to = auth.uid(), assigned_at = now() where id = r.id and assigned_to is null;
  if p_act = 'say' then
    if v_text = '' then raise exception 'empty_text' using errcode = 'P0001'; end if;
    insert into public.kapli_support_messages (request_id, author, body, who) values (r.id, 'support', v_text, public.kapli_staff_name());
    update public.kapli_support_requests set status = 'replied', updated_at = now() where id = r.id;
  elsif p_act in ('fixed','denied','more') then
    insert into public.kapli_support_messages (request_id, author, code, who) values (r.id, 'helper', p_act, public.kapli_staff_name());
    update public.kapli_support_requests set status = 'replied', updated_at = now() where id = r.id;
  elsif p_act = 'close' then
    insert into public.kapli_support_messages (request_id, author, code, who) values (r.id, 'helper', 'closed', public.kapli_staff_name());
    update public.kapli_support_requests set status = 'closed', closed_at = now(), updated_at = now() where id = r.id;
  else raise exception 'invalid_action' using errcode = 'P0001'; end if;
  return true;
end; $$;

-- numbers for «Статистика»: no names, texts or contacts. A closed request is kept for 90 days, so there is nothing to compare 90 days with
create or replace function public.kapli_support_admin_stats(p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n integer := greatest(1, least(coalesce(p_days, 7), 90)); v_day date := (now() at time zone 'Asia/Almaty')::date;
  t0 timestamptz := (v_day - (n - 1))::timestamp at time zone 'Asia/Almaty'; tp timestamptz := (v_day - (2 * n - 1))::timestamp at time zone 'Asia/Almaty';
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  return jsonb_build_object('days', n,
    'support', (select jsonb_build_object(
        'received', count(*) filter (where r.created_at >= t0),
        'received_before', case when n <= 30 then count(*) filter (where r.created_at >= tp and r.created_at < t0) end,
        'closed', count(*) filter (where r.closed_at >= t0),
        'waiting', count(*) filter (where r.status in ('new','answered')),
        'checking', count(*) filter (where r.status = 'checking'),
        'oldest', min(r.updated_at) filter (where r.status in ('new','answered')),
        'minutes', round((percentile_cont(0.5) within group (order by extract(epoch from f.at - r.created_at)) filter (where r.created_at >= t0 and f.at is not null) / 60)::numeric),
        'topics', jsonb_build_object('bug', count(*) filter (where r.topic = 'bug' and r.created_at >= t0), 'login', count(*) filter (where r.topic = 'login' and r.created_at >= t0),
          'reward', count(*) filter (where r.topic = 'reward' and r.created_at >= t0), 'other', count(*) filter (where r.topic = 'other' and r.created_at >= t0)))
      from public.kapli_support_requests r
      left join lateral (select min(m.created_at) as at from public.kapli_support_messages m
        where m.request_id = r.id and m.author <> 'player' and m.code not in ('got','taken','closed')) f on true),   -- the first real answer
    'pass', (select jsonb_build_object(
        'received', count(*) filter (where q.created_at >= t0),
        'received_before', case when n <= 30 then count(*) filter (where q.created_at >= tp and q.created_at < t0) end,
        'waiting', count(*) filter (where q.status in ('new','answered')),
        'done', count(*) filter (where q.status = 'done' and q.closed_at >= t0),
        'denied', count(*) filter (where q.status = 'denied' and q.closed_at >= t0))
      from public.kapli_account_requests q));
end; $$;

revoke all on function public.kapli_support_clean(), public.kapli_support_mine(uuid, text, text) from public, anon, authenticated;
revoke all on function public.kapli_support_admin_list(boolean), public.kapli_support_admin_act(bigint, text, text), public.kapli_support_admin_stats(integer) from public, anon;
grant execute on function public.kapli_support_admin_list(boolean), public.kapli_support_admin_act(bigint, text, text), public.kapli_support_admin_stats(integer) to authenticated;
revoke all on function public.kapli_support_send(text, text, text, text, text, text), public.kapli_support_list(text), public.kapli_support_seen(text, bigint),
  public.kapli_support_reply(text, bigint, text), public.kapli_support_close(text, bigint) from public;
grant execute on function public.kapli_support_send(text, text, text, text, text, text), public.kapli_support_list(text), public.kapli_support_seen(text, bigint),
  public.kapli_support_reply(text, bigint, text), public.kapli_support_close(text, bigint) to anon, authenticated;

-- the periods promised in the policy, every night at 03:30 (Almaty), even if nobody opens the requests
do $cron$ begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('kapli-requests-cleanup', '30 22 * * *', 'select public.kapli_recover_clean(), public.kapli_support_clean()');
  end if;
end $cron$;

commit;

-- must be: true
select to_regprocedure('public.kapli_support_list(text)') is not null as "обращения";
