-- Карточка SQL
-- Название: Хранитель аккаунтов
-- Тема: Защита и уборка
-- Что делает: Заявки «Забыл пароль», сообщения Хранителя и секретное слово. Игрок видит, кто взял заявку в работу и кто решил.
-- Где используется: Окно «Забыл пароль» в тестовой игре и заявки в панели, видны только администратору.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Сначала файлы 049 и 050. Новый пароль ставит отдельная функция kapli-recover, её подключают после этого файла.
-- По записи: тестовая да, основная нет

-- Kapli-3D TEST. Requests «forgot the password»: a guest sends one and reads the answers with the random key of the request,
-- which stays in the browser. The decision is always made by the administrator. The letters of the Arbiter are not touched. Can be run again.
begin;

create table if not exists public.kapli_account_words (
  user_id uuid primary key references auth.users(id) on delete cascade,
  word text not null,
  set_at timestamptz not null default now()
);
create table if not exists public.kapli_account_requests (
  id bigint generated always as identity primary key,
  key_print text not null unique,
  user_id uuid references auth.users(id) on delete cascade,
  nick text not null check (char_length(nick) between 1 and 16),
  mail text check (char_length(mail) between 5 and 254),
  telegram text check (telegram is null or telegram ~ '^@[A-Za-z][A-Za-z0-9_]{4,31}$'),
  nick_ok boolean not null default false,
  device_ok boolean not null default false,
  word_ok boolean,
  word_tries integer not null default 0,
  owner_says text check (owner_says in ('mine','not_mine')),
  status text not null default 'new' check (status in ('new','ask','answered','approved','denied','done','cancelled')),
  approved_until timestamptz,
  closed_at timestamptz,
  closed_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.kapli_account_requests alter column mail drop not null;   -- the contact goes earlier than the request; an older copy of the table gets it too
create index if not exists kapli_account_requests_user_idx on public.kapli_account_requests (user_id) where closed_at is null;
create index if not exists kapli_account_requests_mail_idx on public.kapli_account_requests (lower(mail), created_at);
create table if not exists public.kapli_account_messages (
  id bigint generated always as identity primary key,
  request_id bigint not null references public.kapli_account_requests(id) on delete cascade,
  author text not null check (author in ('keeper','support','player')),
  code text,
  body text not null default '' check (char_length(body) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists kapli_account_messages_request_idx on public.kapli_account_messages (request_id, id);
-- who took the request into work and who decided: the player reads the nickname, as in the letters of the Arbiter. Written so that an older copy of the tables gets it too
alter table public.kapli_account_requests add column if not exists assigned_to uuid references auth.users(id) on delete set null, add column if not exists assigned_at timestamptz;
alter table public.kapli_account_requests drop constraint if exists kapli_account_requests_status_check;
alter table public.kapli_account_requests add constraint kapli_account_requests_status_check check (status in ('new','work','ask','answered','approved','denied','done','cancelled'));
alter table public.kapli_account_messages add column if not exists who text not null default '';
alter table public.kapli_account_words enable row level security;
alter table public.kapli_account_requests enable row level security;
alter table public.kapli_account_messages enable row level security;
revoke all on table public.kapli_account_words, public.kapli_account_requests, public.kapli_account_messages from public, anon, authenticated;

-- helpers, not for the players
create or replace function public.kapli_recover_print(p_key text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  if p_key is null or p_key !~ '^[0-9a-f]{64}$' then raise exception 'Bad key'; end if;
  return encode(sha256(convert_to(p_key, 'UTF8')), 'hex');
end; $$;
create or replace function public.kapli_recover_word(p_word text) returns text
language sql immutable set search_path = '' as $$ select lower(regexp_replace(btrim(coalesce(p_word, '')), '\s+', ' ', 'g')); $$;
create or replace function public.kapli_staff_name() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select left(btrim(p.nickname::text), 40) from public.player_profiles p where p.user_id = auth.uid() and btrim(p.nickname::text) <> ''), 'Администрация'); $$;
-- true, false, or null when the word was not given or the account has none; the work is the same in every case
create or replace function public.kapli_recover_word_ok(p_uid uuid, p_word text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_have text; v_same boolean; v_word text := public.kapli_recover_word(p_word);
begin
  if v_word = '' or char_length(v_word) > 40 then return null; end if;
  select w.word into v_have from public.kapli_account_words w where w.user_id = p_uid;
  v_same := extensions.crypt(v_word, coalesce(v_have, extensions.gen_salt('bf', 8))) = coalesce(v_have, '');
  return case when v_have is null then null else v_same end;
end; $$;
create or replace function public.kapli_recover_clean() returns void
language plpgsql security definer set search_path = '' as $$
begin
  with c as (update public.kapli_account_requests set status = 'cancelled', closed_at = now(), updated_at = now()
    where closed_at is null and updated_at < now() - interval '30 days' returning id)
  insert into public.kapli_account_messages (request_id, author, code) select c.id, 'keeper', 'closed' from c;   -- the player is told about every end of a request
  update public.kapli_account_requests set telegram = null, mail = null where (telegram is not null or mail is not null) and closed_at < now() - interval '30 days';   -- as the privacy policy 1.1 says
  delete from public.kapli_account_requests where closed_at < now() - interval '90 days';
end; $$;

-- ===== the player, signed in =====
create or replace function public.kapli_secret_word_set(p_word text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_word text := public.kapli_recover_word(p_word);
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if char_length(v_word) < 4 or char_length(v_word) > 40 then raise exception 'Bad word'; end if;
  insert into public.kapli_account_words as w (user_id, word) values (auth.uid(), extensions.crypt(v_word, extensions.gen_salt('bf', 8)))
    on conflict (user_id) do update set word = excluded.word, set_at = now();
  return true;
end; $$;
create or replace function public.kapli_secret_word_have() returns boolean
language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.kapli_account_words w where w.user_id = auth.uid()); $$;
-- somebody asks for a new password of my account while I am still signed in
create or replace function public.kapli_recover_alert() returns bigint
language sql stable security definer set search_path = '' as $$
  select r.id from public.kapli_account_requests r where r.user_id = auth.uid() and r.closed_at is null and r.owner_says is null order by r.id desc limit 1; $$;
create or replace function public.kapli_recover_alert_answer(p_id bigint, p_mine boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  update public.kapli_account_requests set owner_says = case when p_mine then 'mine' else 'not_mine' end, updated_at = now()
    where id = p_id and user_id = auth.uid() and closed_at is null;
  return found;
end; $$;

-- ===== the player without the account: only with the key of the request =====
create or replace function public.kapli_recover_send(p_key text, p_nick text, p_mail text, p_word text default null, p_telegram text default null, p_mark text default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare v_print text := public.kapli_recover_print(p_key); v_nick text := btrim(coalesce(p_nick, '')); v_mail text := lower(btrim(coalesce(p_mail, '')));
  v_tg text := nullif(regexp_replace(btrim(coalesce(p_telegram, '')), '^@?', '@'), '@'); v_uid uuid; v_nick_ok boolean := false; v_dev boolean := false; v_word boolean; v_id bigint;
begin
  if exists (select 1 from public.kapli_account_requests r where r.key_print = v_print) then return 'ok'; end if;   -- the answer was lost on the way
  if char_length(v_nick) not between 1 and 16 or char_length(v_mail) not between 5 and 254 or v_mail !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Bad request'; end if;
  if v_tg is not null and v_tg !~ '^@[A-Za-z][A-Za-z0-9_]{4,31}$' then raise exception 'Bad telegram'; end if;
  perform public.kapli_recover_clean();
  perform pg_advisory_xact_lock(hashtext('kapli_recover_send'));
  if (select count(*) from public.kapli_account_requests r where lower(r.mail) = v_mail and r.created_at > now() - interval '1 day') >= 5
    or (select count(*) from public.kapli_account_requests r where r.created_at > now() - interval '1 day') >= 300 then return 'limit'; end if;
  select u.id into v_uid from auth.users u where lower(u.email) = v_mail limit 1;
  if v_uid is not null then
    v_nick_ok := exists (select 1 from public.player_profiles p where p.user_id = v_uid and lower(p.nickname::text) = lower(v_nick));
    if p_mark ~ '^[0-9a-f]{64}$' then
      v_dev := exists (select 1 from public.kapli_devices d where d.user_id = v_uid and d.mark = encode(sha256(convert_to(v_uid::text || ':' || p_mark, 'UTF8')), 'hex'));
    end if;
  end if;
  v_word := public.kapli_recover_word_ok(v_uid, p_word);
  insert into public.kapli_account_requests (key_print, user_id, nick, mail, telegram, nick_ok, device_ok, word_ok, word_tries)
    values (v_print, v_uid, v_nick, v_mail, v_tg, v_nick_ok, v_dev, v_word, case when public.kapli_recover_word(p_word) = '' then 0 else 1 end) returning id into v_id;
  insert into public.kapli_account_messages (request_id, author, code) values (v_id, 'keeper', 'got');
  return 'ok';
end; $$;

create or replace function public.kapli_recover_state(p_key text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r public.kapli_account_requests;
begin
  select * into r from public.kapli_account_requests x where x.key_print = public.kapli_recover_print(p_key);
  if r.id is null then return null; end if;
  return jsonb_build_object('nick', r.nick, 'created_at', r.created_at, 'until', r.approved_until,
    'status', case when r.status = 'approved' and r.approved_until < now() then 'expired' when r.status = 'answered' then case when r.assigned_to is null then 'new' else 'work' end else r.status end,
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'by', m.author, 'code', m.code, 'text', m.body, 'who', m.who, 'at', m.created_at) order by m.id)
      from public.kapli_account_messages m where m.request_id = r.id), '[]'::jsonb));
end; $$;

create or replace function public.kapli_recover_reply(p_key text, p_text text default '', p_word text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.kapli_account_requests; v_text text := left(btrim(coalesce(p_text, '')), 500); v_has boolean := public.kapli_recover_word(p_word) <> '';
begin
  select * into r from public.kapli_account_requests x where x.key_print = public.kapli_recover_print(p_key) for update;
  if r.id is null or r.closed_at is not null or r.status <> 'ask' then return 'closed'; end if;
  if v_text = '' and not v_has then raise exception 'Empty reply'; end if;
  if v_has and r.word_tries >= 5 then return 'limit'; end if;
  if v_has then
    r.word_ok := coalesce(public.kapli_recover_word_ok(r.user_id, p_word), r.word_ok);
    insert into public.kapli_account_messages (request_id, author, code) values (r.id, 'player', 'word');
  end if;
  if v_text <> '' then insert into public.kapli_account_messages (request_id, author, body) values (r.id, 'player', v_text); end if;
  update public.kapli_account_requests set word_ok = r.word_ok, word_tries = word_tries + v_has::int, status = 'answered', updated_at = now() where id = r.id;
  return 'ok';
end; $$;

create or replace function public.kapli_recover_cancel(p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.kapli_account_requests set status = 'cancelled', closed_at = now(), updated_at = now(), telegram = null
    where key_print = public.kapli_recover_print(p_key) and closed_at is null;
  return found;
end; $$;

-- ===== the administrator =====
create or replace function public.kapli_recover_admin_list(p_closed boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  perform public.kapli_recover_clean();
  return coalesce((select jsonb_agg(x.j order by x.id desc) from (
    select r.id, jsonb_build_object('id', r.id, 'nick', r.nick, 'mail', r.mail, 'telegram', r.telegram, 'status', r.status, 'until', r.approved_until,
      'mail_ok', r.user_id is not null, 'nick_ok', r.nick_ok, 'device_ok', r.device_ok, 'word_ok', r.word_ok, 'word_tries', r.word_tries,
      'word_set_at', (select w.set_at from public.kapli_account_words w where w.user_id = r.user_id),
      'devices', (select count(*) from public.kapli_devices d where d.user_id = r.user_id),
      'owner_says', r.owner_says, 'assigned_to', r.assigned_to, 'assigned_nick', (select p.nickname from public.player_profiles p where p.user_id = r.assigned_to), 'created_at', r.created_at, 'updated_at', r.updated_at, 'closed_at', r.closed_at,
      'asked_before', (select count(*) from public.kapli_account_requests b where b.id < r.id and b.mail = r.mail),
      'messages', (select jsonb_agg(jsonb_build_object('by', m.author, 'code', m.code, 'text', m.body, 'who', m.who, 'at', m.created_at) order by m.id)
        from public.kapli_account_messages m where m.request_id = r.id)) j
    from public.kapli_account_requests r where (r.closed_at is not null) = coalesce(p_closed, false) order by r.id desc limit 100) x), '[]'::jsonb);
end; $$;

create or replace function public.kapli_recover_admin_act(p_id bigint, p_act text, p_text text default '') returns boolean
language plpgsql security definer set search_path = '' as $$
declare r public.kapli_account_requests; v_text text := left(btrim(coalesce(p_text, '')), 500);
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  select * into r from public.kapli_account_requests x where x.id = p_id for update;
  if r.id is null or r.closed_at is not null then return false; end if;
  if p_act = 'take' then   -- a request of a colleague cannot be taken away, a second press changes nothing
    if r.assigned_to is not null then return r.assigned_to = auth.uid(); end if;
    if r.status not in ('new','answered') then return false; end if;
    insert into public.kapli_account_messages (request_id, author, code, who) values (r.id, 'keeper', 'taken', public.kapli_staff_name());
    update public.kapli_account_requests set status = 'work', assigned_to = auth.uid(), assigned_at = now(), updated_at = now() where id = r.id;
    return true;
  end if;
  update public.kapli_account_requests set assigned_to = auth.uid(), assigned_at = now() where id = r.id and assigned_to is null;
  if p_act in ('ask_word', 'ask_friend') then
    insert into public.kapli_account_messages (request_id, author, code, who) values (r.id, 'keeper', p_act, public.kapli_staff_name());
    update public.kapli_account_requests set status = 'ask', approved_until = null, updated_at = now() where id = r.id;
  elsif p_act = 'say' then   -- own words of a person, not of the Keeper
    if v_text = '' then raise exception 'empty_text' using errcode = 'P0001'; end if;
    insert into public.kapli_account_messages (request_id, author, body, who) values (r.id, 'support', v_text, public.kapli_staff_name());
    update public.kapli_account_requests set status = 'ask', approved_until = null, updated_at = now() where id = r.id;
  elsif p_act = 'approve' then
    if r.user_id is null then raise exception 'no_account' using errcode = 'P0001'; end if;
    insert into public.kapli_account_messages (request_id, author, code, who) values (r.id, 'keeper', 'approved', public.kapli_staff_name());
    update public.kapli_account_requests set status = 'approved', approved_until = now() + interval '7 days', owner_says = null, updated_at = now() where id = r.id;
  elsif p_act = 'deny' then
    insert into public.kapli_account_messages (request_id, author, code, who) values (r.id, 'keeper', 'denied', public.kapli_staff_name());
    update public.kapli_account_requests set status = 'denied', approved_until = null, closed_at = now(), closed_by = auth.uid(), updated_at = now() where id = r.id;
  else raise exception 'invalid_action' using errcode = 'P0001'; end if;
  return true;
end; $$;

-- ===== only for the function kapli-recover on the server =====
create or replace function public.kapli_recover_take(p_key text) returns uuid
language sql stable security definer set search_path = '' as $$
  select r.user_id from public.kapli_account_requests r where r.key_print = public.kapli_recover_print(p_key)
    and r.status = 'approved' and r.closed_at is null and r.approved_until > now() and r.owner_says is distinct from 'not_mine'; $$;
create or replace function public.kapli_recover_done(p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare r public.kapli_account_requests;
begin
  select * into r from public.kapli_account_requests x where x.key_print = public.kapli_recover_print(p_key) and x.status = 'approved' for update;
  if r.id is null then return false; end if;
  insert into public.kapli_account_messages (request_id, author, code) values (r.id, 'keeper', 'done');
  update public.kapli_account_requests set status = 'done', closed_at = now(), updated_at = now() where id = r.id;
  with c as (update public.kapli_account_requests set status = 'cancelled', closed_at = now(), updated_at = now() where user_id = r.user_id and closed_at is null returning id)
  insert into public.kapli_account_messages (request_id, author, code) select c.id, 'keeper', 'closed' from c;
  delete from auth.sessions where user_id = r.user_id;   -- the old phones have to sign in with the new password
  return true;
end; $$;

revoke all on function public.kapli_staff_name(), public.kapli_recover_print(text), public.kapli_recover_word(text), public.kapli_recover_word_ok(uuid, text), public.kapli_recover_clean(),
  public.kapli_recover_take(text), public.kapli_recover_done(text) from public, anon, authenticated;
grant execute on function public.kapli_recover_take(text), public.kapli_recover_done(text) to service_role;
revoke all on function public.kapli_secret_word_set(text), public.kapli_secret_word_have(), public.kapli_recover_alert(), public.kapli_recover_alert_answer(bigint, boolean),
  public.kapli_recover_admin_list(boolean), public.kapli_recover_admin_act(bigint, text, text) from public, anon;
grant execute on function public.kapli_secret_word_set(text), public.kapli_secret_word_have(), public.kapli_recover_alert(), public.kapli_recover_alert_answer(bigint, boolean),
  public.kapli_recover_admin_list(boolean), public.kapli_recover_admin_act(bigint, text, text) to authenticated;
revoke all on function public.kapli_recover_send(text, text, text, text, text, text), public.kapli_recover_state(text), public.kapli_recover_reply(text, text, text), public.kapli_recover_cancel(text) from public;
grant execute on function public.kapli_recover_send(text, text, text, text, text, text), public.kapli_recover_state(text), public.kapli_recover_reply(text, text, text), public.kapli_recover_cancel(text) to anon, authenticated;

commit;

-- must be: true
select to_regprocedure('public.kapli_recover_state(text)') is not null as "заявки о пароле";
