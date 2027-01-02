-- Карточка SQL
-- Название: Предупреждение и замок на бане
-- Тема: Модерация: жалобы
-- Что делает: Модератор может предупредить игрока письмом без наказания. Сервер сам считает, какой это раз, и следит за сроком по памятке: строже нельзя, бан закрыт, пока он не положен. Владелец открывает замок, если напишет причину.
-- Где используется: Панель модерации: «Дела» → участник ссоры → «Что делаем». Игрок видит письмо в «Системных» 7 дней.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Только добавляет новое, старых функций не меняет. Предупреждения хранятся 90 дней. В основной базе запускать после выхода новой политики и новой панели.
-- По записи: тестовая нет, основная нет

-- One file for both bases: first the test one, then the main one. Can be run again.
begin;

create table if not exists public.kapli_warnings (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  cause text not null check (char_length(cause) between 3 and 60),
  body text not null default '' check (char_length(body) <= 400),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists kapli_warnings_user_idx on public.kapli_warnings (user_id, created_at desc);
create index if not exists kapli_warnings_time_idx on public.kapli_warnings (created_at);
alter table public.kapli_warnings enable row level security;
revoke all on table public.kapli_warnings from public, anon, authenticated;

-- the letter of a warning lies where the other answers of the system lie
alter table public.kapli_system_messages
  drop constraint if exists kapli_system_messages_message_type_check,
  drop constraint if exists kapli_system_messages_reference_check;
alter table public.kapli_system_messages
  add constraint kapli_system_messages_message_type_check check (message_type in ('appeal','complaint','assignment','warning')),
  add constraint kapli_system_messages_reference_check check (
    (message_type = 'appeal' and appeal_id is not null and queue_id is null and sanction_id is not null)
    or (message_type = 'complaint' and appeal_id is null and queue_id is not null and sanction_id is null)
    or (message_type = 'assignment' and assignment_key is not null and (
      (appeal_id is not null and queue_id is null and sanction_id is not null)
      or (appeal_id is null and queue_id is not null and sanction_id is null)))
    or (message_type = 'warning' and appeal_id is null and queue_id is null and sanction_id is null));

-- the level of a cause: 1 light, 2 middle, 3 serious, 4 grave, 5 advertising, 6 a stray link. The same table as T.causes in kapli-admin-test/js/texts.js: change them together.
-- the words of older sanctions («Оскорбления», «Угрозы или травля»…) belong to the same levels
create or replace function public.kapli_mod_cause_level(p_reason text) returns integer
language sql immutable set search_path = '' as $$
  select case lower(btrim(split_part(coalesce(p_reason,''), ':', 1)))
    when 'спам' then 1 when 'спам или флуд' then 1 when 'мелкая грубость' then 1
    when 'оскорбление' then 2 when 'оскорбления' then 2 when 'провокация' then 2 when 'неприличное' then 2 when 'неприемлемый контент' then 2
    when 'угроза' then 3 when 'травля' then 3 when 'угрозы или травля' then 3 when 'обман' then 3 when 'унижение по нации или вере' then 3 when 'чужие личные данные' then 3 when 'обход мута' then 3
    when 'читы доказаны' then 4 when 'нечестная игра' then 4 when 'кража аккаунта' then 4 when 'угроза жизни' then 4 when 'опасность для ребёнка' then 4
    when 'реклама' then 5 when 'реклама или мошенничество' then 5
    when 'случайная ссылка' then 6
  end;
$$;
-- the three steps of a level: 0 a letter, 15 a mute for 15 minutes, -10080 a ban for 7 days, -1 a ban for good
create or replace function public.kapli_mod_steps(p_level integer) returns integer[]
language sql immutable set search_path = '' as $$
  select case p_level when 1 then array[0,15,180] when 2 then array[60,1440,4320] when 3 then array[1440,10080,-10080]
    when 4 then array[-10080,-1,-1] when 5 then array[4320,-10080,-1] when 6 then array[1440,4320,-10080] end;
$$;
-- how many times before: not cancelled, not by the program, 30 days for levels 1 and 2, 90 for the rest; advertising and links are counted together
create or replace function public.kapli_mod_before(p_user uuid, p_level integer) returns integer
language sql stable security definer set search_path = '' as $$
  with l as (select least(p_level, 5) as v, now() - case when p_level <= 2 then interval '30 days' else interval '90 days' end as since)
  select (select count(*)::int from public.kapli_sanctions s, l where s.user_id = p_user and s.revoked_at is null and s.source <> 'automatic' and s.created_at > l.since and least(public.kapli_mod_cause_level(s.reason), 5) = l.v)
       + (select count(*)::int from public.kapli_warnings w, l where w.user_id = p_user and w.created_at > l.since and least(public.kapli_mod_cause_level(w.cause), 5) = l.v);
$$;

-- one decision about one player. p_kind: warn, mute, temp_ban, ban; p_open: the owner opens the lock with a reason in words
create or replace function public.kapli_mod_admin_judge(p_user_id uuid, p_kind text, p_minutes integer, p_cause text, p_text text default '', p_open boolean default false)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  adm boolean := public.kapli_mod_is_admin(); lv integer; st integer[]; n integer; i integer; step integer; soft integer; x integer;
  cause text := btrim(coalesce(p_cause,'')); words text := btrim(coalesce(p_text,'')); res bigint;
begin
  if not public.kapli_mod_is_moderator() then raise exception 'staff_only' using errcode = 'P0001'; end if;
  if p_user_id is null or p_kind is null or p_kind not in ('warn','mute','temp_ban','ban') then raise exception 'invalid_sanction' using errcode = 'P0001'; end if;
  if p_kind in ('temp_ban','ban') and not adm then raise exception 'admin_ban_only' using errcode = 'P0001'; end if;
  if p_user_id = auth.uid() then raise exception 'self_sanction' using errcode = 'P0001'; end if;
  if exists (select 1 from public.kapli_admins a where a.user_id = p_user_id) then raise exception 'admin_protected' using errcode = 'P0001'; end if;
  if not adm and exists (select 1 from public.kapli_moderators m where m.user_id = p_user_id) then raise exception 'staff_protected' using errcode = 'P0001'; end if;
  lv := public.kapli_mod_cause_level(cause);
  if lv is null or position(':' in cause) > 0 then raise exception 'invalid_cause' using errcode = 'P0001'; end if;
  if char_length(words) > 400 then raise exception 'text_too_long' using errcode = 'P0001'; end if;
  if p_kind in ('mute','temp_ban') and (p_minutes is null or p_minutes < 1 or p_minutes > 43200) then raise exception 'invalid_duration' using errcode = 'P0001'; end if;

  -- two decisions about one player go one after another, so the second one sees the first
  perform pg_advisory_xact_lock(hashtextextended('kapli_judge:' || p_user_id::text, 0));
  st := public.kapli_mod_steps(lv); n := public.kapli_mod_before(p_user_id, lv); i := least(n, 2) + 1; step := st[i];
  x := case p_kind when 'warn' then 0 when 'mute' then p_minutes when 'temp_ban' then -p_minutes else -1 end;
  if p_kind in ('temp_ban','ban') then
    if char_length(words) < 3 then raise exception 'ban_text_required' using errcode = 'P0001'; end if;
    if not coalesce(p_open, false) and (step >= 0 or (p_kind = 'ban' and step <> -1)) then raise exception 'ban_locked' using errcode = 'P0001'; end if;
  elsif not adm then
    if lv = 4 then raise exception 'owner_decides' using errcode = 'P0001'; end if;
    if step >= 0 and x > step then raise exception 'too_strict' using errcode = 'P0001'; end if;
    -- one step softer at most: before the first one there is a letter for levels 1 and 2 and nothing for the rest
    soft := case when i > 1 then st[i-1] when lv <= 2 then 0 else step end;
    if soft < 0 or x < soft then raise exception 'too_soft' using errcode = 'P0001'; end if;
  end if;

  if p_kind <> 'warn' then
    return public.kapli_mod_admin_set_sanction(p_user_id, p_kind, case when p_kind = 'ban' then null else p_minutes end, cause || case when words = '' then '' else ': ' || words end);
  end if;
  delete from public.kapli_warnings where created_at < now() - interval '90 days';
  insert into public.kapli_warnings (user_id, cause, body, created_by) values (p_user_id, cause, words, auth.uid()) returning id into res;
  insert into public.kapli_system_messages (recipient, decision, body, message_type, expires_at)
  values (p_user_id, 'resolved', 'Предупреждение. Причина: ' || lower(left(cause,1)) || substr(cause,2) || '.' || case when words = '' then '' else ' ' || words || case when words ~ '[.!?…]$' then '' else '.' end end
    || ' Это ещё не наказание: играть и писать можно. Если повторится, чат закроется на время.', 'warning', now() + interval '7 days');
  insert into public.kapli_moderation_actions (action, actor_user_id, actor_role, target_user_id, reason)
  values ('warned', auth.uid(), case when adm then 'admin' else 'moderator' end, p_user_id, cause || case when words = '' then '' else ': ' || words end);
  return res;
end; $$;

-- the warnings of a player for the staff: they count as an earlier time
create or replace function public.kapli_mod_admin_warnings(p_user_id uuid)
returns table(id bigint, cause text, body text, created_at timestamptz, issuer_nickname text) language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.kapli_mod_is_moderator() then raise exception 'staff_only' using errcode = 'P0001'; end if;
  return query select w.id, w.cause, w.body, w.created_at, p.nickname from public.kapli_warnings w left join public.player_profiles p on p.user_id = w.created_by
    where w.user_id = p_user_id and w.created_at > now() - interval '90 days' order by w.created_at desc limit 50;
end; $$;

revoke all on function public.kapli_mod_cause_level(text), public.kapli_mod_steps(integer), public.kapli_mod_before(uuid,integer),
  public.kapli_mod_admin_judge(uuid,text,integer,text,text,boolean), public.kapli_mod_admin_warnings(uuid) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_judge(uuid,text,integer,text,text,boolean), public.kapli_mod_admin_warnings(uuid) to authenticated;
commit;

-- the answer must be true
select to_regclass('public.kapli_warnings') is not null
  and has_function_privilege('authenticated', 'public.kapli_mod_admin_judge(uuid,text,integer,text,text,boolean)', 'execute')
  and not has_function_privilege('anon', 'public.kapli_mod_admin_judge(uuid,text,integer,text,text,boolean)', 'execute')
  and not has_table_privilege('authenticated', 'public.kapli_warnings', 'select')
  as "предупреждение и замок на бане";
