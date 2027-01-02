-- Карточка SQL
-- Название: Роль тестировщика и его ответы
-- Тема: Модерация: сотрудники
-- Что делает: Владелец назначает тестировщика по нику и подтверждает его телефон. Тестировщик принимает обязанности, отвечает на задания и присылает поломки со снимками, владелец видит всё это в HUGIN ID.
-- Где используется: HUGIN ID: приложение тестировщика и экран владельца «Тестировщики». Сама игра эти таблицы не читает.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Только добавляет новое, ничего из того, что уже работает, не меняет. Ответы и поломки хранятся 90 дней, снимки удаляются сразу после исправления.
-- По записи: тестовая нет, основная нет

-- One file for both bases: first the test one, then the main one. Needs kapli_mod_is_admin() and player_profiles, both are there. Can be run again.
begin;

-- what has to be accepted now: { part: version }. The owner's application writes it, so the texts live in one place (kapli-admin/team.js)
create table if not exists public.kapli_tester_rules (
  id integer primary key default 1 check (id = 1),
  need jsonb not null default '{}'::jsonb,
  changed_at timestamptz not null default now()
);
insert into public.kapli_tester_rules (id) values (1) on conflict do nothing;

create table if not exists public.kapli_testers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users(id) on delete set null,
  trial_until timestamptz,                       -- null: no trial period for this person
  accepted jsonb not null default '{}'::jsonb,
  accepted_at timestamptz,
  more_at timestamptz,                           -- «Ещё 3 дня»: the three days are counted anew from here
  ended_at timestamptz,
  ended_how text not null default '' check (ended_how in ('','off','left')),
  ended_point text not null default '' check (char_length(ended_point) <= 20),
  ended_why text not null default '' check (char_length(ended_why) <= 500),
  appeal text not null default '' check (char_length(appeal) <= 500),
  appeal_at timestamptz,
  reply text not null default '' check (char_length(reply) <= 500)
);
create table if not exists public.kapli_tester_devices (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.kapli_testers(user_id) on delete cascade,
  key_print text not null,
  name text not null default '' check (char_length(name) <= 60),
  status text not null default 'wait' check (status in ('wait','ok','no')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (user_id, key_print)
);
create table if not exists public.kapli_tester_jobs (
  ver text primary key check (ver ~ '^[0-9]{1,3}\.[0-9]{1,3}(\.[0-9]{1,3})?$'),
  steps integer not null check (steps between 1 and 30),
  given_at timestamptz not null default now()
);
create table if not exists public.kapli_tester_answers (
  user_id uuid not null references public.kapli_testers(user_id) on delete cascade,
  ver text not null,
  step integer not null,
  k text not null check (k in ('y','n','s')),     -- works, does not work, could not check
  body text not null default '' check (char_length(body) <= 1100),
  info text not null default '' check (char_length(info) <= 200),
  at timestamptz not null default now(),
  primary key (user_id, ver, step)
);
create table if not exists public.kapli_tester_reports (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.kapli_testers(user_id) on delete cascade,
  mark uuid not null,                             -- made by the phone: a second press or a lost answer does not make a second report
  ver text not null default '', step integer,     -- an answer «Не работает»; empty: «Срочно»
  body text not null check (char_length(body) between 1 and 500),
  how text not null default '' check (char_length(how) <= 500),
  info text not null default '' check (char_length(info) <= 200),
  status text not null default 'new' check (status in ('new','work','fixed','no')),
  reply text not null default '' check (char_length(reply) <= 500),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  unique (user_id, mark)
);
create table if not exists public.kapli_tester_pics (
  report_id bigint not null references public.kapli_tester_reports(id) on delete cascade,
  n integer not null check (n between 1 and 3),
  pic text not null check (char_length(pic) <= 420000),
  primary key (report_id, n)
);
create index if not exists kapli_tester_reports_time_idx on public.kapli_tester_reports (created_at);
create index if not exists kapli_tester_answers_time_idx on public.kapli_tester_answers (at);

alter table public.kapli_tester_rules enable row level security;
alter table public.kapli_testers enable row level security;
alter table public.kapli_tester_devices enable row level security;
alter table public.kapli_tester_jobs enable row level security;
alter table public.kapli_tester_answers enable row level security;
alter table public.kapli_tester_reports enable row level security;
alter table public.kapli_tester_pics enable row level security;
revoke all on table public.kapli_tester_rules, public.kapli_testers, public.kapli_tester_devices, public.kapli_tester_jobs, public.kapli_tester_answers, public.kapli_tester_reports, public.kapli_tester_pics from public, anon, authenticated;

create or replace function public.kapli_tester_clean() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.kapli_tester_jobs where given_at < now() - interval '90 days';   -- a task goes before its answers, so it never comes back as unanswered
  delete from public.kapli_tester_answers where at < now() - interval '90 days';
  delete from public.kapli_tester_reports where created_at < now() - interval '90 days';   -- with the pictures
  delete from public.kapli_testers where ended_at < now() - interval '90 days';   -- who was a tester is forgotten too
end; $$;

-- ended, none, new (duties never accepted), ok, old (duties changed, three days are running), frozen
create or replace function public.kapli_tester_state(p_user uuid, out state text, out freeze_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare t public.kapli_testers; r public.kapli_tester_rules;
begin
  select * into t from public.kapli_testers x where x.user_id = p_user; select * into r from public.kapli_tester_rules x where x.id = 1;
  if t.user_id is null then state := 'none'; return; end if;
  if t.ended_at is not null then state := 'ended'; return; end if;
  if t.accepted_at is not null and r.need <> '{}'::jsonb and t.accepted @> r.need then state := 'ok'; return; end if;
  -- nothing to accept yet: the days do not run
  freeze_at := case when r.need <> '{}'::jsonb then greatest(t.granted_at, t.more_at, r.changed_at) + interval '3 days' end;
  state := case when coalesce(now() > freeze_at, false) then 'frozen' when t.accepted_at is null then 'new' else 'old' end;
end; $$;
create or replace function public.kapli_tester_print(p_key text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  if coalesce(p_key, '') !~ '^[A-Za-z0-9_-]{32,80}$' then raise exception 'bad_key' using errcode = 'P0001'; end if;
  return encode(sha256(convert_to(p_key, 'UTF8')), 'hex');
end; $$;
-- every request of a tester begins here: the account, the role and the device
create or replace function public.kapli_tester_gate(p_key text, p_work boolean default true) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); s text;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  s := (public.kapli_tester_state(v_uid)).state;
  if s in ('none','ended') then raise exception 'not_tester' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.kapli_tester_devices d where d.user_id = v_uid and d.key_print = public.kapli_tester_print(p_key) and d.status = 'ok') then raise exception 'device' using errcode = 'P0001'; end if;
  if p_work and s not in ('ok','old') then raise exception 'duties' using errcode = 'P0001'; end if;
  return v_uid;
end; $$;

-- ===== the tester =====
-- who I am. A new device of a tester is written down and waits for the owner; of a stranger nothing is kept
create or replace function public.kapli_tester_me(p_key text, p_name text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_print text := public.kapli_tester_print(p_key); t public.kapli_testers; s record; v_dev text; r jsonb;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  select * into t from public.kapli_testers x where x.user_id = v_uid; select * into s from public.kapli_tester_state(v_uid);
  if s.state = 'none' then return jsonb_build_object('state', 'none'); end if;
  r := jsonb_build_object('state', s.state, 'nick', (select p.nickname from public.player_profiles p where p.user_id = v_uid), 'granted_at', t.granted_at);
  if s.state = 'ended' then return r || jsonb_build_object('ended_at', t.ended_at, 'how', t.ended_how, 'point', t.ended_point, 'why', t.ended_why, 'appeal', t.appeal, 'reply', t.reply); end if;
  perform pg_advisory_xact_lock(hashtext('kapli_tester_dev' || v_uid::text));
  select d.status into v_dev from public.kapli_tester_devices d where d.user_id = v_uid and d.key_print = v_print;
  if v_dev is null then
    if (select count(*) from public.kapli_tester_devices d where d.user_id = v_uid and d.status <> 'ok') >= 5 then v_dev := 'many';
    else insert into public.kapli_tester_devices (user_id, key_print, name) values (v_uid, v_print, left(regexp_replace(coalesce(p_name, ''), '[^[:alnum:] .,×()-]', '', 'g'), 60)); v_dev := 'wait'; end if;
  end if;
  r := r || jsonb_build_object('device', v_dev);
  if v_dev <> 'ok' then return r; end if;
  return r || jsonb_build_object('freeze_at', s.freeze_at, 'trial_until', t.trial_until, 'accepted', t.accepted, 'accepted_at', t.accepted_at,
    'need', (select x.need from public.kapli_tester_rules x where x.id = 1),
    'jobs', coalesce((select jsonb_agg(j.ver) from public.kapli_tester_jobs j where j.given_at > now() - interval '90 days'), '[]'::jsonb),
    'answers', coalesce((select jsonb_agg(jsonb_build_object('ver', a.ver, 'step', a.step, 'k', a.k, 'text', a.body, 'at', a.at)) from public.kapli_tester_answers a where a.user_id = v_uid), '[]'::jsonb),
    'reports', coalesce((select jsonb_agg(x.j order by x.id desc) from (select q.id, jsonb_build_object('id', q.id, 'ver', q.ver, 'step', q.step, 'text', q.body, 'how', q.how, 'status', q.status, 'reply', q.reply, 'at', q.created_at) j
      from public.kapli_tester_reports q where q.user_id = v_uid order by q.id desc limit 50) x), '[]'::jsonb));
end; $$;

create or replace function public.kapli_tester_accept(p_key text, p_parts jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.kapli_tester_gate(p_key, false); v_need jsonb;
begin
  select x.need into v_need from public.kapli_tester_rules x where x.id = 1;
  if v_need = '{}'::jsonb or jsonb_typeof(p_parts) is distinct from 'object' or not p_parts @> v_need then return 'old'; end if;   -- the application of the phone shows an older text
  update public.kapli_testers set accepted = v_need, accepted_at = now(), more_at = null where user_id = v_uid;   -- only what was asked is kept
  return 'ok';
end; $$;

create or replace function public.kapli_tester_answer(p_key text, p_ver text, p_step integer, p_k text, p_text text default '', p_info text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.kapli_tester_gate(p_key);
begin
  if p_k is null or p_k not in ('y','n','s') then raise exception 'bad_request' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.kapli_tester_jobs j where j.ver = p_ver and p_step >= 0 and p_step < j.steps) then return 'gone'; end if;   -- the owner has taken the task back
  insert into public.kapli_tester_answers (user_id, ver, step, k, body, info) values (v_uid, p_ver, p_step, p_k, left(btrim(coalesce(p_text, '')), 1100), left(coalesce(p_info, ''), 200))
    on conflict (user_id, ver, step) do update set k = excluded.k, body = excluded.body, info = excluded.info, at = now();
  return 'ok';
end; $$;

create or replace function public.kapli_tester_report(p_key text, p_mark uuid, p_text text, p_how text default '', p_info text default '', p_ver text default '', p_step integer default null, p_pics text[] default '{}') returns text
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.kapli_tester_gate(p_key); v_id bigint; v_text text := left(btrim(coalesce(p_text, '')), 500); v_pics text[] := coalesce(p_pics, '{}'); p text; i integer := 0;
begin
  if p_mark is null or v_text = '' or cardinality(v_pics) > 3 or array_ndims(v_pics) > 1 then raise exception 'bad_request' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('kapli_tester_report' || v_uid::text));
  if exists (select 1 from public.kapli_tester_reports r where r.user_id = v_uid and r.mark = p_mark) then return 'ok'; end if;
  if (select count(*) from public.kapli_tester_reports r where r.user_id = v_uid and r.created_at > now() - interval '1 day') >= 20 then return 'limit'; end if;
  if coalesce(p_ver, '') <> '' and not exists (select 1 from public.kapli_tester_jobs j where j.ver = p_ver and p_step >= 0 and p_step < j.steps) then return 'gone'; end if;
  insert into public.kapli_tester_reports (user_id, mark, ver, step, body, how, info) values (v_uid, p_mark, coalesce(p_ver, ''), case when coalesce(p_ver, '') <> '' then p_step end, v_text, left(btrim(coalesce(p_how, '')), 500), left(coalesce(p_info, ''), 200)) returning id into v_id;
  foreach p in array v_pics loop
    i := i + 1; if p is null or char_length(p) > 420000 or p !~ '^data:image/(webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$' then raise exception 'bad_picture' using errcode = 'P0001'; end if;
    insert into public.kapli_tester_pics (report_id, n, pic) values (v_id, i, p);
  end loop;
  if coalesce(p_ver, '') <> '' then   -- «Не работает» is the answer to the step as well: both or nothing
    insert into public.kapli_tester_answers (user_id, ver, step, k, body, info) values (v_uid, p_ver, p_step, 'n', v_text, left(coalesce(p_info, ''), 200))
      on conflict (user_id, ver, step) do update set k = 'n', body = excluded.body, info = excluded.info, at = now();
  end if;
  return 'ok';
end; $$;

-- the help is voluntary: a tester leaves without asking, from any state
create or replace function public.kapli_tester_leave(p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.kapli_tester_gate(p_key, false);
begin
  update public.kapli_testers set ended_at = now(), ended_how = 'left', ended_point = '', ended_why = '' where user_id = v_uid and ended_at is null;
  delete from public.kapli_tester_devices where user_id = v_uid; return true;
end; $$;
-- «Обжаловать»: once for a removal
create or replace function public.kapli_tester_appeal(p_text text) returns text
language plpgsql security definer set search_path = '' as $$
declare v text := left(btrim(coalesce(p_text, '')), 500);
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  if char_length(v) < 3 then raise exception 'bad_request' using errcode = 'P0001'; end if;
  update public.kapli_testers set appeal = v, appeal_at = now() where user_id = auth.uid() and ended_how = 'off' and ended_at is not null and appeal = '';
  return case when found then 'ok' else 'closed' end;
end; $$;

-- ===== the owner =====
create or replace function public.kapli_tester_admin_list() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  perform public.kapli_tester_clean();
  return jsonb_build_object('need', (select x.need from public.kapli_tester_rules x where x.id = 1),
    'jobs', coalesce((select jsonb_agg(j.ver) from public.kapli_tester_jobs j), '[]'::jsonb),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', t.user_id, 'nick', (select p.nickname from public.player_profiles p where p.user_id = t.user_id), 'by', (select p.nickname from public.player_profiles p where p.user_id = t.granted_by),
        'state', s.state, 'freeze_at', s.freeze_at, 'granted_at', t.granted_at, 'trial_until', t.trial_until, 'accepted_at', t.accepted_at,
        'ended_at', t.ended_at, 'how', t.ended_how, 'point', t.ended_point, 'why', t.ended_why, 'appeal', t.appeal, 'appeal_at', t.appeal_at, 'reply', t.reply,
        'devices', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'name', d.name, 'status', d.status, 'at', d.created_at) order by d.id) from public.kapli_tester_devices d where d.user_id = t.user_id), '[]'::jsonb),
        'answers', coalesce((select jsonb_agg(jsonb_build_object('ver', a.ver, 'step', a.step, 'k', a.k, 'text', a.body, 'info', a.info, 'at', a.at) order by a.at desc) from public.kapli_tester_answers a where a.user_id = t.user_id), '[]'::jsonb)) order by t.ended_at desc nulls first, t.granted_at)
      from public.kapli_testers t cross join lateral public.kapli_tester_state(t.user_id) s), '[]'::jsonb),
    'reports', coalesce((select jsonb_agg(x.j order by x.id desc) from (select r.id, jsonb_build_object('id', r.id, 'nick', (select p.nickname from public.player_profiles p where p.user_id = r.user_id), 'ver', r.ver, 'step', r.step, 'text', r.body, 'how', r.how, 'info', r.info,
        'status', r.status, 'reply', r.reply, 'at', r.created_at, 'pics', (select count(*) from public.kapli_tester_pics c where c.report_id = r.id)) j from public.kapli_tester_reports r order by r.id desc limit 200) x), '[]'::jsonb));
end; $$;

-- p_trial: days of the trial period, 0 switches it off for this person
create or replace function public.kapli_tester_admin_grant(p_nick text, p_trial integer default 14) returns text
language plpgsql security definer set search_path = '' as $$
declare v_ids uuid[];
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  select array_agg(p.user_id) into v_ids from public.player_profiles p where lower(p.nickname) = lower(btrim(coalesce(p_nick, '')));
  if v_ids is null then return 'nobody'; end if; if cardinality(v_ids) > 1 then return 'many'; end if;
  if exists (select 1 from public.kapli_testers t where t.user_id = v_ids[1] and t.ended_at is null) then return 'already'; end if;
  insert into public.kapli_testers (user_id, granted_by, trial_until) values (v_ids[1], auth.uid(), case when coalesce(p_trial, 0) > 0 then now() + make_interval(days => least(p_trial, 90)) end)
    on conflict (user_id) do update set granted_at = now(), granted_by = excluded.granted_by, trial_until = excluded.trial_until, accepted = '{}'::jsonb, accepted_at = null, more_at = null,
      ended_at = null, ended_how = '', ended_point = '', ended_why = '', appeal = '', appeal_at = null, reply = '';   -- back after a removal: everything from the beginning
  return 'ok';
end; $$;

-- more: three days more; trial: the period in days, 0 off; off: removal, only with a clause of the rules and a reason; reply: the answer to an appeal
create or replace function public.kapli_tester_admin_act(p_user uuid, p_act text, p_text text default '', p_point text default '', p_days integer default 0) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v text := left(btrim(coalesce(p_text, '')), 500); n integer;
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  if p_act = 'more' then update public.kapli_testers set more_at = now() where user_id = p_user and ended_at is null;
  elsif p_act = 'trial' then update public.kapli_testers set trial_until = case when coalesce(p_days, 0) > 0 then now() + make_interval(days => least(p_days, 90)) end where user_id = p_user and ended_at is null;
  elsif p_act = 'off' then
    if v = '' or btrim(coalesce(p_point, '')) = '' then raise exception 'reason_needed' using errcode = 'P0001'; end if;
    update public.kapli_testers set ended_at = now(), ended_how = 'off', ended_point = left(btrim(p_point), 20), ended_why = v, appeal = '', appeal_at = null, reply = '' where user_id = p_user and ended_at is null;
    get diagnostics n = row_count; if n > 0 then delete from public.kapli_tester_devices where user_id = p_user; end if; return n > 0;
  elsif p_act = 'reply' then
    if v = '' then raise exception 'empty_text' using errcode = 'P0001'; end if;
    update public.kapli_testers set reply = v where user_id = p_user and appeal <> '';
  else raise exception 'invalid_action' using errcode = 'P0001'; end if;
  return found;
end; $$;

create or replace function public.kapli_tester_admin_device(p_id bigint, p_ok boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  update public.kapli_tester_devices set status = case when p_ok then 'ok' else 'no' end, decided_at = now() where id = p_id and p_ok is not null; return found;
end; $$;

-- the tasks as the owner has chosen them, { "2.11.0": how many steps }, and the versions of the duties. Called by his application, not by hand
create or replace function public.kapli_tester_admin_set(p_jobs jsonb default null, p_need jsonb default null) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  if jsonb_typeof(p_jobs) = 'object' then
    delete from public.kapli_tester_jobs j where not p_jobs ? j.ver;
    insert into public.kapli_tester_jobs (ver, steps) select e.key, e.value::integer from jsonb_each_text(p_jobs) e on conflict (ver) do update set steps = excluded.steps;
  end if;
  if jsonb_typeof(p_need) = 'object' and p_need <> '{}'::jsonb then
    update public.kapli_tester_rules set need = p_need, changed_at = now() where id = 1 and need <> p_need;
  end if;
  return true;
end; $$;

create or replace function public.kapli_tester_admin_report(p_id bigint, p_status text, p_reply text default '') returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  if p_status is null or p_status not in ('new','work','fixed','no') then raise exception 'invalid_action' using errcode = 'P0001'; end if;
  update public.kapli_tester_reports set status = p_status, reply = left(btrim(coalesce(p_reply, '')), 500), closed_at = case when p_status in ('fixed','no') then now() end where id = p_id;
  if not found then return false; end if;
  if p_status in ('fixed','no') then delete from public.kapli_tester_pics where report_id = p_id; end if;   -- the pictures are not needed any more
  return true;
end; $$;
create or replace function public.kapli_tester_admin_pics(p_id bigint) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  return coalesce((select jsonb_agg(c.pic order by c.n) from public.kapli_tester_pics c where c.report_id = p_id), '[]'::jsonb);
end; $$;

revoke all on function public.kapli_tester_clean(), public.kapli_tester_state(uuid), public.kapli_tester_print(text), public.kapli_tester_gate(text, boolean) from public, anon, authenticated;
revoke all on function public.kapli_tester_me(text, text), public.kapli_tester_accept(text, jsonb), public.kapli_tester_answer(text, text, integer, text, text, text), public.kapli_tester_report(text, uuid, text, text, text, text, integer, text[]),
  public.kapli_tester_leave(text), public.kapli_tester_appeal(text), public.kapli_tester_admin_list(), public.kapli_tester_admin_grant(text, integer), public.kapli_tester_admin_act(uuid, text, text, text, integer),
  public.kapli_tester_admin_device(bigint, boolean), public.kapli_tester_admin_set(jsonb, jsonb), public.kapli_tester_admin_report(bigint, text, text), public.kapli_tester_admin_pics(bigint) from public, anon;
grant execute on function public.kapli_tester_me(text, text), public.kapli_tester_accept(text, jsonb), public.kapli_tester_answer(text, text, integer, text, text, text), public.kapli_tester_report(text, uuid, text, text, text, text, integer, text[]),
  public.kapli_tester_leave(text), public.kapli_tester_appeal(text), public.kapli_tester_admin_list(), public.kapli_tester_admin_grant(text, integer), public.kapli_tester_admin_act(uuid, text, text, text, integer),
  public.kapli_tester_admin_device(bigint, boolean), public.kapli_tester_admin_set(jsonb, jsonb), public.kapli_tester_admin_report(bigint, text, text), public.kapli_tester_admin_pics(bigint) to authenticated;

-- every night at 03:40 (Almaty), even if nobody opens the application
do $cron$ begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('kapli-tester-cleanup', '40 22 * * *', 'select public.kapli_tester_clean()');
  end if;
end $cron$;

commit;

-- must be: true
select to_regprocedure('public.kapli_tester_me(text, text)') is not null and to_regprocedure('public.kapli_tester_admin_list()') is not null as "роль тестировщика";
