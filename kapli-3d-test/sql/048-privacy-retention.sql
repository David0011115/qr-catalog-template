-- Карточка SQL
-- Название: Удаление записей по срокам
-- Тема: Защита и уборка
-- Что делает: Каждую ночь удаляет то, чему вышел срок по политике 1.1.
-- Где используется: Выполняет обещание из политики конфиденциальности.
-- Повтор: безопасен
-- Обратим: нет, удалённые записи не вернуть
-- Важно: Удаляет безвозвратно. Сначала смотрим вместе, что именно уйдёт.
-- По записи: тестовая нет, основная нет

-- Kapli-3D TEST: the retention periods promised in the privacy policy 1.1, once a day.
-- This file deletes nothing by itself: the first clean-up runs the next night at 03:20 (Almaty).
-- See beforehand what it will remove:  select * from public.kapli_privacy_cleanup(true);
-- Switch it off:  select cron.unschedule('kapli-privacy-cleanup');
-- Can be run again.
begin;

create extension if not exists pg_cron;

-- p_dry = true only counts
create or replace function public.kapli_privacy_cleanup(p_dry boolean default true)
returns table (what text, n bigint)
language plpgsql security definer set search_path = ''
as $$
declare k bigint; busy uuid[]; has_notes boolean := to_regclass('public.kapli_mod_player_notes') is not null;
begin
  -- players with a penalty in force or an open appeal: their evidence stays
  select coalesce(array_agg(distinct u.user_id), '{}') into busy from (
    select s.user_id from public.kapli_sanctions s where s.revoked_at is null and (s.ends_at is null or s.ends_at > now())
    union select a.user_id from public.kapli_moderation_appeals a where a.status in ('pending','in_review')) u;

  -- common chat: 72 hours, a message of an open case waits for its end
  if p_dry then
    select count(*) into k from public.kapli_chat c where c.created_at < now() - interval '72 hours'
      and not exists (select 1 from public.kapli_moderation_queue q where q.source = 'chat' and q.source_id = c.id and q.status in ('pending','in_review'));
  else
    delete from public.kapli_chat c where c.created_at < now() - interval '72 hours'
      and not exists (select 1 from public.kapli_moderation_queue q where q.source = 'chat' and q.source_id = c.id and q.status in ('pending','in_review'));
    get diagnostics k = row_count;
  end if;
  what := 'сообщения общего чата старше 72 часов'; n := k; return next;

  -- private messages: 7 days; a case keeps its own copy of the reported message
  if p_dry then select count(*) into k from public.kapli_dm d where d.created_at < now() - interval '7 days';
  else delete from public.kapli_dm d where d.created_at < now() - interval '7 days'; get diagnostics k = row_count; end if;
  what := 'личные сообщения старше 7 дней'; n := k; return next;

  -- closed cases: the texts go after 30 days, the case itself stays for the statistics
  if p_dry then
    select count(*) into k from public.kapli_moderation_queue q where q.status in ('resolved','dismissed') and coalesce(q.resolved_at, q.created_at) < now() - interval '30 days'
      and not q.evidence ? 'text_deleted' and not coalesce(q.reported_user_id = any(busy), false);
  else
    update public.kapli_moderation_queue q set evidence = jsonb_strip_nulls(jsonb_build_object('text_deleted', true, 'case_type', q.evidence->'case_type',
        'reason_category', coalesce(q.evidence->'reason_category', q.evidence->'report_reasons'->0->'reason_category'), 'report_count', q.evidence->'report_count',
        'match_mode', q.evidence->'match_mode', 'match_id', q.evidence->'match_id'))
     where q.status in ('resolved','dismissed') and coalesce(q.resolved_at, q.created_at) < now() - interval '30 days'
      and not q.evidence ? 'text_deleted' and not coalesce(q.reported_user_id = any(busy), false);
    get diagnostics k = row_count;
  end if;
  what := 'тексты в делах, закрытых больше 30 дней назад'; n := k; return next;

  -- texts found by the automatic check
  if p_dry then select count(*) into k from public.kapli_moderation_violations v where v.created_at < now() - interval '30 days' and v.body_snapshot <> '' and v.user_id <> all(busy);
  else
    update public.kapli_sanction_evidence e set body_snapshot = '' from public.kapli_sanctions s
     where s.id = e.sanction_id and e.created_at < now() - interval '30 days' and e.body_snapshot <> '' and s.user_id <> all(busy);
    update public.kapli_moderation_violations v set body_snapshot = '' where v.created_at < now() - interval '30 days' and v.body_snapshot <> '' and v.user_id <> all(busy);
    get diagnostics k = row_count;
  end if;
  what := 'тексты автоматических нарушений старше 30 дней'; n := k; return next;

  -- letters of the Arbiter: the game shows them for 48 hours
  if p_dry then select count(*) into k from public.kapli_system_messages m where m.created_at < now() - interval '30 days';
  else delete from public.kapli_system_messages m where m.created_at < now() - interval '30 days'; get diagnostics k = row_count; end if;
  what := 'письма Арбитра старше 30 дней'; n := k; return next;

  if p_dry then select count(*) into k from public.kapli_moderation_appeals a where a.status in ('accepted','rejected') and a.created_at < now() - interval '12 months';
  else delete from public.kapli_moderation_appeals a where a.status in ('accepted','rejected') and a.created_at < now() - interval '12 months'; get diagnostics k = row_count; end if;
  what := 'апелляции старше 12 месяцев'; n := k; return next;

  if p_dry then select count(*) into k from public.kapli_moderation_actions a where a.created_at < now() - interval '12 months';
  else delete from public.kapli_moderation_actions a where a.created_at < now() - interval '12 months'; get diagnostics k = row_count; end if;
  what := 'журнал действий старше 12 месяцев'; n := k; return next;

  k := 0;
  if has_notes then
    if p_dry then execute 'select count(*) from public.kapli_mod_player_notes where created_at < now() - interval ''12 months''' into k;
    else execute 'delete from public.kapli_mod_player_notes where created_at < now() - interval ''12 months'''; get diagnostics k = row_count; end if;
  end if;
  what := 'заметки сотрудников старше 12 месяцев'; n := k; return next;
end;
$$;
revoke all on function public.kapli_privacy_cleanup(boolean) from public, anon, authenticated;

select cron.schedule('kapli-privacy-cleanup', '20 22 * * *', 'select public.kapli_privacy_cleanup(false)');   -- 22:20 UTC = 03:20 in Almaty

commit;

-- only a look: what the next night removes, and whether the schedule is on (the last row must be 1)
select what, n from public.kapli_privacy_cleanup(true)
union all
select 'расписание включено (должно быть 1)', count(*) from cron.job where jobname = 'kapli-privacy-cleanup' and active;
