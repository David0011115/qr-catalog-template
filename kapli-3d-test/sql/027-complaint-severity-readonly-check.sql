-- Карточка SQL
-- Название: Проверка важности жалоб
-- Тема: Проверки и черновики
-- Что делает: Показывает, верно ли считается важность дел.
-- Где используется: Проверка файлов 024, 025 и 026.
-- Повтор: безопасен
-- Обратим: да, данных не меняет
-- Вид: проверка
-- По записи: тестовая нет, основная нет

-- KAPLI-3D TEST ONLY · read-only verification for migrations 024/025/026
-- Run manually in Supabase SQL Editor for TEST project kccwtpveezsrgwfnflhf.
-- This file performs SELECTs only. It does not insert/update/delete data or issue sanctions.

-- 1) Active severity thresholds and mute step configured by the administrator.
select
  mute_step_minutes,
  severity_medium_min,
  severity_high_min,
  severity_critical_min,
  updated_at
from public.kapli_moderation_settings
where singleton = true;

-- 2) Controlled scoring examples: category, content, saved text and attachment signals.
-- Expected with default thresholds 35/60/80:
-- neutral_other = low (15)
-- threat_category = high (70)
-- threat_text = critical (100, capped)
-- scam_text = high (75)
-- evidence_case = medium (40)
with examples(test_name, category, evidence) as (
  values
    ('neutral_other', 'other', '{}'::jsonb),
    ('threat_category', 'threat', '{}'::jsonb),
    ('threat_text', 'threat', '{"body_snapshot":"Я тебя найду и убью"}'::jsonb),
    ('scam_text', 'scam', '{"text":"обман и украл аккаунт"}'::jsonb),
    ('evidence_case', 'chat_report',
      '{"body_snapshot":"Проверьте это сообщение","attachments":[{"kind":"screenshot"}]}'::jsonb)
)
select
  e.test_name,
  s.result->>'score' as score,
  s.result->>'level' as level,
  s.result->>'label' as label,
  s.result->>'reason' as reason
from examples e
cross join lateral (
  select public.kapli_mod_case_severity(e.category, e.evidence, null, null) as result
) s
order by e.test_name;

-- 3) Recurrence candidates from real TEST queue data.
-- Function is evaluated as if one new case were submitted for each listed player.
-- Two existing active cases should add the "three or more" signal to that hypothetical case;
-- four existing active cases should add the stronger "five or more" signal.
with targets as (
  select
    q.reported_user_id,
    count(*) filter (
      where q.status <> 'dismissed'
        and q.created_at >= now() - interval '30 days'
    )::integer as active_cases_30d
  from public.kapli_moderation_queue q
  where q.reported_user_id is not null
  group by q.reported_user_id
  having count(*) filter (
    where q.status <> 'dismissed'
      and q.created_at >= now() - interval '30 days'
  ) >= 2
)
select
  t.reported_user_id,
  t.active_cases_30d,
  s.result->>'score' as hypothetical_next_case_score,
  s.result->>'level' as hypothetical_next_case_level,
  s.result->>'reason' as reason
from targets t
cross join lateral (
  select public.kapli_mod_case_severity('chat_report', '{}'::jsonb, t.reported_user_id, null) as result
) s
order by t.active_cases_30d desc
limit 20;

-- 4) Queue summary and consistency between severity level and triage priority.
select
  severity_level,
  priority,
  count(*) as cases
from public.kapli_moderation_queue
group by severity_level, priority
order by severity_level, priority;

select
  id,
  category,
  status,
  severity_score,
  severity_level,
  severity_label,
  priority,
  severity_reason
from public.kapli_moderation_queue
where priority is distinct from case severity_level
  when 'critical' then 'urgent'
  when 'high' then 'high'
  when 'medium' then 'normal'
  else 'low'
end
order by created_at desc
limit 50;

-- 5) Confirm the refresh trigger and supporting index exist.
select
  tgname as trigger_name,
  pg_get_triggerdef(oid) as trigger_definition
from pg_trigger
where tgrelid = 'public.kapli_moderation_queue'::regclass
  and not tgisinternal
  and tgname = 'kapli_mod_queue_refresh_repeat_after_change';

select
  to_regclass('public.kapli_mod_queue_reported_user_recent_idx') as recurrence_index;

-- 6) This diagnostic has no write statements. Ranking must never create sanctions.
