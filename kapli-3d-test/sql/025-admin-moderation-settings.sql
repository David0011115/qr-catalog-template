-- Карточка SQL
-- Название: Настройки модерации
-- Тема: Модерация: сотрудники
-- Что делает: Длина автоматического мута и пороги важности дел.
-- Где используется: Экран настроек в панели, меняет только администратор.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · migration 025
-- Admin-managed moderation settings with server-side role enforcement and audit history.
-- Defaults preserve current TEST behavior: 5 minutes per violation; severity cutoffs 35/60/80.
-- Moderators may read settings; only administrators may change them.
-- Existing sanctions are not modified retroactively.
-- Apply manually in TEST Supabase project kccwtpveezsrgwfnflhf.
-- Does not touch production, player_saves, or gameplay data.

begin;

create table if not exists public.kapli_moderation_settings (
  singleton boolean primary key default true check (singleton),
  mute_step_minutes integer not null default 5 check (mute_step_minutes between 1 and 60),
  severity_medium_min integer not null default 35 check (severity_medium_min between 1 and 99),
  severity_high_min integer not null default 60 check (severity_high_min between 2 and 99),
  severity_critical_min integer not null default 80 check (severity_critical_min between 3 and 100),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  constraint kapli_moderation_settings_severity_order
    check (severity_medium_min < severity_high_min and severity_high_min < severity_critical_min)
);

insert into public.kapli_moderation_settings(singleton)
values (true)
on conflict (singleton) do nothing;

create table if not exists public.kapli_moderation_settings_audit (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_role text not null check (actor_role = 'admin'),
  settings_before jsonb not null,
  settings_after jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists kapli_mod_settings_audit_created_idx
  on public.kapli_moderation_settings_audit(created_at desc);

alter table public.kapli_moderation_settings enable row level security;
alter table public.kapli_moderation_settings_audit enable row level security;
revoke all on public.kapli_moderation_settings from public, anon, authenticated;
revoke all on public.kapli_moderation_settings_audit from public, anon, authenticated;

-- Staff can read current settings; moderators receive no audit history.
create or replace function public.kapli_mod_admin_get_settings()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  s record;
  result jsonb;
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;

  select * into s
    from public.kapli_moderation_settings
   where singleton = true;

  if not found then
    raise exception 'settings_missing' using errcode = 'P0001';
  end if;

  result := jsonb_build_object(
    'mute_step_minutes', s.mute_step_minutes,
    'severity_medium_min', s.severity_medium_min,
    'severity_high_min', s.severity_high_min,
    'severity_critical_min', s.severity_critical_min,
    'updated_at', s.updated_at,
    'editable', public.kapli_mod_is_admin()
  );

  if public.kapli_mod_is_admin() then
    result := result || jsonb_build_object(
      'audit', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', a.id,
          'created_at', a.created_at,
          'settings_before', a.settings_before,
          'settings_after', a.settings_after
        ) order by a.created_at desc)
        from (
          select id, created_at, settings_before, settings_after
            from public.kapli_moderation_settings_audit
           order by created_at desc
           limit 15
        ) a
      ), '[]'::jsonb)
    );
  end if;

  return result;
end;
$$;

-- Only an administrator may update settings. All values are validated again on the server.
create or replace function public.kapli_mod_admin_update_settings(
  p_mute_step_minutes integer,
  p_severity_medium_min integer,
  p_severity_high_min integer,
  p_severity_critical_min integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row public.kapli_moderation_settings%rowtype;
  new_row public.kapli_moderation_settings%rowtype;
  before_json jsonb;
  after_json jsonb;
begin
  if not public.kapli_mod_is_admin() then
    raise exception 'admin_only' using errcode = 'P0001';
  end if;

  if p_mute_step_minutes is null or p_mute_step_minutes < 1 or p_mute_step_minutes > 60
     or p_severity_medium_min is null or p_severity_medium_min < 1 or p_severity_medium_min > 99
     or p_severity_high_min is null or p_severity_high_min < 2 or p_severity_high_min > 99
     or p_severity_critical_min is null or p_severity_critical_min < 3 or p_severity_critical_min > 100
     or p_severity_medium_min >= p_severity_high_min
     or p_severity_high_min >= p_severity_critical_min then
    raise exception 'invalid_moderation_settings' using errcode = 'P0001';
  end if;

  select * into old_row
    from public.kapli_moderation_settings
   where singleton = true
   for update;

  if not found then
    raise exception 'settings_missing' using errcode = 'P0001';
  end if;

  before_json := jsonb_build_object(
    'mute_step_minutes', old_row.mute_step_minutes,
    'severity_medium_min', old_row.severity_medium_min,
    'severity_high_min', old_row.severity_high_min,
    'severity_critical_min', old_row.severity_critical_min
  );

  update public.kapli_moderation_settings
     set mute_step_minutes = p_mute_step_minutes,
         severity_medium_min = p_severity_medium_min,
         severity_high_min = p_severity_high_min,
         severity_critical_min = p_severity_critical_min,
         updated_at = now(),
         updated_by = auth.uid()
   where singleton = true
   returning * into new_row;

  after_json := jsonb_build_object(
    'mute_step_minutes', new_row.mute_step_minutes,
    'severity_medium_min', new_row.severity_medium_min,
    'severity_high_min', new_row.severity_high_min,
    'severity_critical_min', new_row.severity_critical_min
  );

  insert into public.kapli_moderation_settings_audit(
    actor_user_id, actor_role, settings_before, settings_after
  ) values (auth.uid(), 'admin', before_json, after_json);

  -- Recalculate existing queue labels and priorities using the new cutoffs.
  -- This changes triage only; it does not create or revoke sanctions.
  update public.kapli_moderation_queue q
     set severity_score = (s.result->>'score')::integer,
         severity_level = s.result->>'level',
         severity_label = s.result->>'label',
         severity_reason = s.result->>'reason',
         severity_updated_at = now(),
         priority = case s.result->>'level'
           when 'critical' then 'urgent'
           when 'high' then 'high'
           when 'medium' then 'normal'
           else 'low'
         end
    from (
      select q2.id,
             public.kapli_mod_case_severity(
               q2.category, coalesce(q2.evidence, '{}'::jsonb), q2.reported_user_id, q2.id
             ) as result
        from public.kapli_moderation_queue q2
    ) s
   where q.id = s.id;

  return jsonb_build_object(
    'mute_step_minutes', new_row.mute_step_minutes,
    'severity_medium_min', new_row.severity_medium_min,
    'severity_high_min', new_row.severity_high_min,
    'severity_critical_min', new_row.severity_critical_min,
    'updated_at', new_row.updated_at,
    'editable', true
  );
end;
$$;

-- Keep the existing severity calculation intact, but source its level cutoffs from settings.
create or replace function public.kapli_mod_case_severity(
  p_category text,
  p_evidence jsonb,
  p_reported_user_id uuid,
  p_exclude_id bigint default null
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  score_n integer;
  repeat_n integer := 0;
  medium_min integer := 35;
  high_min integer := 60;
  critical_min integer := 80;
  body_text text := lower(coalesce(
    p_evidence->>'body_snapshot',
    p_evidence->>'text',
    p_evidence->>'message',
    p_evidence->>'description',
    ''
  ));
  reasons text[] := array[]::text[];
  level_name text;
  label_name text;
begin
  select s.severity_medium_min, s.severity_high_min, s.severity_critical_min
    into medium_min, high_min, critical_min
    from public.kapli_moderation_settings s
   where s.singleton = true;

  score_n := case p_category
    when 'threat' then 70
    when 'scam' then 60
    when 'bullying' then 45
    when 'advertising' then 30
    when 'chat_report' then 25
    when 'dm_report' then 25
    else 15
  end;
  reasons := array_append(reasons, 'Базовый риск категории: ' || coalesce(p_category, 'other'));

  if body_text ~ '(^|[^[:alnum:]_])(убью|убить|угрожаю|угроза|найду тебя|расправлюсь)([^[:alnum:]_]|$)' then
    score_n := score_n + 25;
    reasons := array_append(reasons, 'В тексте обнаружены возможные признаки угрозы');
  end if;

  if body_text ~ '(^|[^[:alnum:]_])(чит|читы|читер|читерство|эксплойт|взлом|speedhack|aimbot|wallhack)([^[:alnum:]_]|$)' then
    score_n := score_n + 20;
    reasons := array_append(reasons, 'Есть признаки сообщения о читах или взломе');
  end if;

  if body_text ~ '(парол|код подтверж|перевед|деньг|обман|мошен|украл аккаунт)' then
    score_n := score_n + 15;
    reasons := array_append(reasons, 'В тексте есть признаки возможного мошенничества или кражи данных');
  end if;

  if coalesce(nullif(btrim(p_evidence->>'body_snapshot'), ''), '') <> '' then
    score_n := score_n + 5;
    reasons := array_append(reasons, 'Сохранён исходный текст');
  end if;

  if (case when jsonb_typeof(p_evidence->'attachments') = 'array'
           then jsonb_array_length(p_evidence->'attachments') > 0 else false end)
     or nullif(p_evidence->>'screenshot_url','') is not null
     or nullif(p_evidence->>'clip_url','') is not null
     or nullif(p_evidence->>'log_ref','') is not null then
    score_n := score_n + 10;
    reasons := array_append(reasons, 'К делу приложены дополнительные материалы');
  end if;

  if p_reported_user_id is not null then
    select count(*)::integer into repeat_n
      from public.kapli_moderation_queue q
     where q.reported_user_id = p_reported_user_id
       and q.created_at >= now() - interval '30 days'
       and q.status <> 'dismissed'
       and (p_exclude_id is null or q.id <> p_exclude_id);
  end if;

  if repeat_n >= 5 then
    score_n := score_n + 20;
    reasons := array_append(reasons, 'Пять и более обращений по игроку за 30 дней; это сигнал для приоритетной проверки, не доказательство вины');
  elsif repeat_n >= 3 then
    score_n := score_n + 10;
    reasons := array_append(reasons, 'Три или более обращения по игроку за 30 дней; это сигнал для проверки, не доказательство вины');
  end if;

  score_n := least(score_n, 100);
  level_name := case
    when score_n >= critical_min then 'critical'
    when score_n >= high_min then 'high'
    when score_n >= medium_min then 'medium'
    else 'low'
  end;
  label_name := case level_name
    when 'critical' then 'Критическая'
    when 'high' then 'Высокая'
    when 'medium' then 'Средняя'
    else 'Низкая'
  end;

  return jsonb_build_object(
    'score', score_n,
    'level', level_name,
    'label', label_name,
    'reason', array_to_string(reasons, '; ')
  );
end;
$$;

-- Keep automatic mute behavior, replacing only the hard-coded five-minute step with the setting.
create or replace function public.kapli_mod_record_violation(
  p_user_id uuid, p_type text, p_source text, p_source_id bigint default null, p_body text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  d date := (now() at time zone 'UTC')::date;
  n integer;
  step_minutes integer := 5;
  mins integer;
  expiry timestamptz;
  active_id bigint;
  violation_id bigint;
  new_sanction_id bigint;
begin
  if p_user_id is null or p_type is null or p_type not in ('insult','spam') then
    raise exception 'invalid_violation' using errcode = 'P0001';
  end if;
  if p_source is null or p_source not in ('chat','dm','manual','system') then
    raise exception 'invalid_source' using errcode = 'P0001';
  end if;

  select s.mute_step_minutes into step_minutes
    from public.kapli_moderation_settings s
   where s.singleton = true;
  step_minutes := greatest(1, least(coalesce(step_minutes, 5), 60));

  insert into public.kapli_moderation_counters(user_id, violation_type, day_utc, violation_count, updated_at)
  values (p_user_id, p_type, d, 1, now())
  on conflict (user_id, violation_type, day_utc)
  do update set violation_count = public.kapli_moderation_counters.violation_count + 1,
                updated_at = now()
  returning violation_count into n;

  mins := n * step_minutes;
  insert into public.kapli_moderation_violations
    (user_id, violation_type, source, source_id, body_snapshot, day_utc, count_for_day, mute_minutes)
  values (p_user_id, p_type, p_source, p_source_id, left(coalesce(p_body,''),1000), d, n, mins)
  returning id into violation_id;

  expiry := now() + make_interval(mins => mins);
  select id into active_id
    from public.kapli_sanctions
   where user_id = p_user_id and kind = 'mute' and source = 'automatic'
     and revoked_at is null and ends_at > now()
   order by ends_at desc limit 1;

  if active_id is null then
    insert into public.kapli_sanctions(user_id, kind, reason, source, ends_at)
    values (p_user_id, 'mute',
      case p_type when 'insult' then 'Оскорбления' else 'Спам или флуд' end,
      'automatic', expiry)
    returning id into new_sanction_id;
  else
    update public.kapli_sanctions
       set ends_at = greatest(ends_at, expiry),
           reason = case p_type when 'insult' then 'Оскорбления' else 'Спам или флуд' end
     where id = active_id
    returning id into new_sanction_id;
  end if;

  insert into public.kapli_sanction_evidence
    (sanction_id, violation_id, source, source_id, violation_type, body_snapshot)
  values (new_sanction_id, violation_id, p_source, p_source_id, p_type, left(coalesce(p_body,''),1000));

  insert into public.kapli_moderation_actions
    (action, actor_user_id, actor_role, target_user_id, sanction_id, sanction_kind, reason)
  values ('automatic_mute_issued', null, 'arbiter', p_user_id, new_sanction_id, 'mute',
    case p_type when 'insult' then 'Оскорбления' else 'Спам или флуд' end);

  return jsonb_build_object('count', n, 'mute_minutes', mins, 'day_utc', d, 'violation_id', violation_id);
end;
$$;

revoke all on function public.kapli_mod_admin_get_settings() from public, anon, authenticated;
revoke all on function public.kapli_mod_admin_update_settings(integer,integer,integer,integer) from public, anon, authenticated;
revoke all on function public.kapli_mod_case_severity(text,jsonb,uuid,bigint) from public, anon, authenticated;
revoke all on function public.kapli_mod_record_violation(uuid,text,text,bigint,text) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_get_settings() to authenticated;
grant execute on function public.kapli_mod_admin_update_settings(integer,integer,integer,integer) to authenticated;

commit;

-- TEST after manual application:
-- 1) Admin can read and save settings; moderator can read but cannot save; player cannot read.
-- 2) Invalid ranges and unordered severity thresholds are rejected by the server.
-- 3) Settings changes create an audit row with before/after values.
-- 4) Severity labels/priorities in the queue recalculate after threshold changes.
-- 5) A new automatic violation uses the configured mute step; old sanctions stay unchanged.
-- 6) Confirm no automatic ban, no player_saves changes, and no production changes.
