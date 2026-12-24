-- Карточка SQL
-- Название: Повторные жалобы
-- Тема: Модерация: жалобы
-- Что делает: Правильно считает, сколько раз жаловались на одного игрока.
-- Где используется: Порядок дел в панели.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · migration 026
-- Correct complaint recurrence thresholds and refresh all cases for the affected player.
-- Depends on 024-complaint-severity-ranking.sql and 025-admin-moderation-settings.sql.
-- Repeated reports are triage signals only; this migration never issues sanctions.
-- Apply manually in TEST Supabase project kccwtpveezsrgwfnflhf.
-- Does not touch production, player_saves, or gameplay data.

begin;

-- A case being scored is excluded from the count. Therefore:
-- 2 other active cases + current case = 3 total -> recurrence bonus +10.
-- 4 other active cases + current case = 5 total -> recurrence bonus +20.
-- This fixes the one-case-late thresholds in migration 024.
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

  if repeat_n >= 4 then
    score_n := score_n + 20;
    reasons := array_append(reasons, 'Пять и более активных обращений по игроку за 30 дней с учётом текущего дела; это сигнал для приоритетной проверки, не доказательство вины');
  elsif repeat_n >= 2 then
    score_n := score_n + 10;
    reasons := array_append(reasons, 'Три или более активных обращения по игроку за 30 дней с учётом текущего дела; это сигнал для проверки, не доказательство вины');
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

-- Recalculate every non-dismissed and dismissed case for one target using the
-- same scoring function. This keeps older queue cards in sync when recurrence changes.
create or replace function public.kapli_mod_queue_recalculate_repeat_severity(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null then
    return;
  end if;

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
       where q2.reported_user_id = p_user_id
    ) s
   where q.id = s.id;
end;
$$;

-- One-time backfill: bring existing cases into line with the corrected recurrence count.
do $$
declare
  target record;
begin
  for target in
    select distinct reported_user_id
      from public.kapli_moderation_queue
     where reported_user_id is not null
  loop
    perform public.kapli_mod_queue_recalculate_repeat_severity(target.reported_user_id);
  end loop;
end;
$$;

-- When a new case appears, or a case is dismissed/reopened/reassigned,
-- refresh both the old and new target's recurrence scores.
create or replace function public.kapli_mod_queue_refresh_repeat_severity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if TG_OP = 'UPDATE'
     and old.reported_user_id is not null
     and old.reported_user_id is distinct from new.reported_user_id then
    perform public.kapli_mod_queue_recalculate_repeat_severity(old.reported_user_id);
  end if;

  if new.reported_user_id is not null then
    perform public.kapli_mod_queue_recalculate_repeat_severity(new.reported_user_id);
  end if;

  return null;
end;
$$;

drop trigger if exists kapli_mod_queue_refresh_repeat_after_change on public.kapli_moderation_queue;
create trigger kapli_mod_queue_refresh_repeat_after_change
after insert or update of reported_user_id, status
on public.kapli_moderation_queue
for each row execute function public.kapli_mod_queue_refresh_repeat_severity();

-- Add a partial index for the 30-day recurrence lookup.
create index if not exists kapli_mod_queue_reported_user_recent_idx
  on public.kapli_moderation_queue(reported_user_id, created_at desc)
  where status <> 'dismissed';

revoke all on function public.kapli_mod_case_severity(text,jsonb,uuid,bigint) from public, anon, authenticated;
revoke all on function public.kapli_mod_queue_recalculate_repeat_severity(uuid) from public, anon, authenticated;
revoke all on function public.kapli_mod_queue_refresh_repeat_severity() from public, anon, authenticated;

commit;

-- After applying, run 027-complaint-severity-readonly-check.sql.
-- Expected: a third active case gives the recurrence bonus; a fifth gives the larger bonus.
-- No sanctions, counters, bans, mutes, player_saves, or gameplay data are changed by ranking.
