-- Карточка SQL
-- Название: Важность жалоб
-- Тема: Модерация: жалобы
-- Что делает: Ставит серьёзные дела выше остальных.
-- Где используется: Порядок дел в панели.
-- Повтор: безопасен
-- Обратим: частично, важность старых дел пересчитана
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · migration 024
-- Explainable hybrid severity ranking for moderation cases.
-- Uses category rules, message/evidence signals, and repeated incoming reports.
-- Repeated reports affect triage priority only; they do NOT establish guilt or issue sanctions.
-- Apply manually in TEST Supabase project kccwtpveezsrgwfnflhf.
-- Does not touch production, player_saves, or gameplay data.

begin;

alter table public.kapli_moderation_queue
  add column if not exists severity_score integer not null default 15
    check (severity_score between 0 and 100),
  add column if not exists severity_level text not null default 'low'
    check (severity_level in ('low','medium','high','critical')),
  add column if not exists severity_label text not null default 'Низкая',
  add column if not exists severity_reason text not null default 'Базовая оценка категории; требуется проверка сотрудника',
  add column if not exists severity_updated_at timestamptz not null default now();

create index if not exists kapli_mod_queue_severity_idx
  on public.kapli_moderation_queue(status, severity_score desc, created_at desc);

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
    when score_n >= 80 then 'critical'
    when score_n >= 60 then 'high'
    when score_n >= 35 then 'medium'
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

create or replace function public.kapli_mod_queue_set_severity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare result jsonb;
begin
  result := public.kapli_mod_case_severity(
    new.category, coalesce(new.evidence, '{}'::jsonb), new.reported_user_id, new.id
  );
  new.severity_score := (result->>'score')::integer;
  new.severity_level := result->>'level';
  new.severity_label := result->>'label';
  new.severity_reason := result->>'reason';
  new.severity_updated_at := now();
  new.priority := case new.severity_level
    when 'critical' then 'urgent'
    when 'high' then 'high'
    when 'medium' then 'normal'
    else 'low'
  end;
  return new;
end;
$$;

drop trigger if exists kapli_mod_queue_severity_before_write on public.kapli_moderation_queue;
create trigger kapli_mod_queue_severity_before_write
before insert or update of category, evidence, reported_user_id
on public.kapli_moderation_queue
for each row execute function public.kapli_mod_queue_set_severity();

-- Backfill existing cases through the same transparent scoring function.
update public.kapli_moderation_queue q
   set severity_score = (public.kapli_mod_case_severity(q.category, q.evidence, q.reported_user_id, q.id)->>'score')::integer,
       severity_level = public.kapli_mod_case_severity(q.category, q.evidence, q.reported_user_id, q.id)->>'level',
       severity_label = public.kapli_mod_case_severity(q.category, q.evidence, q.reported_user_id, q.id)->>'label',
       severity_reason = public.kapli_mod_case_severity(q.category, q.evidence, q.reported_user_id, q.id)->>'reason',
       severity_updated_at = now(),
       priority = case public.kapli_mod_case_severity(q.category, q.evidence, q.reported_user_id, q.id)->>'level'
         when 'critical' then 'urgent'
         when 'high' then 'high'
         when 'medium' then 'normal'
         else 'low'
       end;

drop function if exists public.kapli_mod_admin_queue(text);
create function public.kapli_mod_admin_queue(p_status text default 'pending')
returns table (
  id bigint, category text, priority text, status text,
  reported_user_id uuid, reported_nickname text, reporter_user_id uuid,
  source text, source_id bigint, evidence jsonb, created_at timestamptz, resolution text,
  severity_score integer, severity_level text, severity_label text, severity_reason text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;
  return query
    select q.id, q.category, q.priority, q.status,
           q.reported_user_id, p.nickname, q.reporter_user_id,
           q.source, q.source_id, q.evidence, q.created_at, q.resolution,
           q.severity_score, q.severity_level, q.severity_label, q.severity_reason
      from public.kapli_moderation_queue q
      left join public.player_profiles p on p.user_id = q.reported_user_id
     where p_status = 'all' or q.status = p_status
     order by q.severity_score desc, q.created_at desc
     limit 200;
end;
$$;

revoke all on function public.kapli_mod_case_severity(text,jsonb,uuid,bigint) from public, anon, authenticated;
revoke all on function public.kapli_mod_queue_set_severity() from public, anon, authenticated;
revoke all on function public.kapli_mod_admin_queue(text) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_queue(text) to authenticated;

commit;

-- TEST after manual application:
-- 1) Read queue as admin and moderator: each case shows score, level and reason.
-- 2) Check a threat-category case ranks above a neutral context-review case.
-- 3) Add evidence and verify the score/reason are recalculated.
-- 4) Add repeated reports for one target and verify only triage priority changes.
-- 5) Confirm no sanctions, mutes, bans, counters, or player_saves are changed by ranking.
