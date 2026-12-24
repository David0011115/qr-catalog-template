-- Карточка SQL
-- Название: Старые решения по сопернику
-- Тема: Проверки и черновики
-- Что делает: Первый вариант решений по жалобам на соперника.
-- Где используется: Заменён файлом 038.
-- Повтор: нельзя, файл не нужен
-- Обратим: да
-- Вид: не запускать
-- По записи: тестовая нет, основная нет

-- 035-match-player-report-court-decisions.sql
-- KAPLI-3D TEST ONLY. Requires 029, 031 and 034.
-- Sends final match-player complaint decisions through the official Arbiter Court DM thread.
-- The message is sent only to the reporting player, never to the reported opponent.
-- in_review sends no message. No automatic sanctions.
-- SUPERSEDED BY 038: a new database can skip this file (034 -> 036 -> 037 -> 038).

begin;

do $$
begin
  if to_regclass('public.kapli_system_messages') is null then
    raise exception 'missing_required_table: public.kapli_system_messages (apply 029 first)';
  end if;
  if to_regclass('public.kapli_moderation_queue') is null then
    raise exception 'missing_required_table: public.kapli_moderation_queue';
  end if;
  if to_regclass('public.kapli_match_player_reports') is null then
    raise exception 'missing_required_table: public.kapli_match_player_reports (apply 034 first)';
  end if;
  if to_regclass('public.player_profiles') is null then
    raise exception 'missing_required_table: public.player_profiles';
  end if;
  -- 036 rebuilt the message indexes this version relies on; its replacement is 038
  if exists (select 1 from information_schema.columns
              where table_schema='public' and table_name='kapli_system_messages' and column_name='assignment_key') then
    raise exception 'superseded: 036 is already applied, run 038 instead of 035';
  end if;
end;
$$;

-- Keep the same official decision handler used by public chat reports (031),
-- and add the match-player-report route.
create or replace function public.kapli_mod_admin_resolve_queue(
  p_queue_id bigint,
  p_status text,
  p_note text default ''
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  q record;
  match_report record;
  reporter record;
  reviewer_nickname text;
  clean_note text;
  message_body text;
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;

  if p_status is null or p_status not in ('in_review','resolved','dismissed') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;

  select mq.id, mq.category, mq.source, mq.source_id,
         mq.reported_user_id, mq.reporter_user_id, mq.evidence
    into q
    from public.kapli_moderation_queue mq
   where mq.id = p_queue_id
     and mq.status in ('pending','in_review')
   for update;

  if not found then
    return false;
  end if;

  clean_note := left(coalesce(p_note,''),1000);

  update public.kapli_moderation_queue
     set status = p_status,
         assigned_to = case when p_status = 'in_review' then auth.uid() else assigned_to end,
         resolved_at = case when p_status in ('resolved','dismissed') then now() else null end,
         resolution = clean_note
   where id = p_queue_id;

  if p_status in ('resolved','dismissed') then
    select nullif(btrim(pp.nickname),'')
      into reviewer_nickname
      from public.player_profiles pp
     where pp.user_id = auth.uid();

    -- Existing public-chat complaint flow: send to every actual reporter.
    if q.category = 'chat_report' and q.source = 'chat' then
      message_body :=
        '⚖️ АРБИТР СУДА' || E'\n' ||
        'ОФИЦИАЛЬНОЕ ПОСТАНОВЛЕНИЕ' || E'\n' ||
        '━━━━━━━━━━━━━━━━━━━━' || E'\n\n' ||
        'Жалоба №' || q.id || E'\n' ||
        'Сообщение публичного чата №' || q.source_id || E'\n\n' ||
        'РЕШЕНИЕ' || E'\n' ||
        case when p_status = 'resolved' then 'Жалоба удовлетворена.' else 'Жалоба отклонена.' end ||
        case when clean_note <> '' then E'\n\nКОММЕНТАРИЙ АДМИНИСТРАЦИИ' || E'\n«' || left(clean_note,650) || '»' else '' end ||
        E'\n\nРАССМОТРЕЛ' || E'\n' || coalesce(reviewer_nickname,'Администрация');

      for reporter in
        select distinct cr.reporter_user_id
          from public.kapli_chat_reports cr
         where cr.queue_id = q.id
      loop
        insert into public.kapli_system_messages(
          recipient, appeal_id, sanction_id, decision, body,
          queue_id, message_type, expires_at
        )
        values (
          reporter.reporter_user_id, null, null, p_status, left(message_body,1000),
          q.id, 'complaint', now() + interval '48 hours'
        )
        on conflict (queue_id, recipient) where queue_id is not null do nothing;
      end loop;

    -- Post-match opponent report: one reporter, verified against the stored report.
    elsif q.source = 'game'
       and q.evidence->>'case_type' = 'match_player_report' then
      select r.match_id, r.match_mode, r.reporter_user_id, r.reported_user_id,
             r.reporter_nickname, r.reported_nickname, r.reason_category,
             r.reason_details
        into match_report
        from public.kapli_match_player_reports r
       where r.queue_id = q.id
       limit 1;

      if found then
        message_body :=
          '⚖️ АРБИТР СУДА' || E'\n' ||
          'ОФИЦИАЛЬНОЕ ПОСТАНОВЛЕНИЕ' || E'\n' ||
          '━━━━━━━━━━━━━━━━━━━━' || E'\n\n' ||
          'Жалоба на соперника №' || q.id || E'\n' ||
          'Матч: ' || match_report.match_id::text || E'\n' ||
          'Режим: ' || case when match_report.match_mode = 'territory' then 'Захват территории' else 'Спина к спине' end || E'\n' ||
          'Заявитель: ' || coalesce(match_report.reporter_nickname,'Игрок') || E'\n' ||
          'Игрок, на которого подана жалоба: ' || coalesce(match_report.reported_nickname,'Игрок') || E'\n\n' ||
          'РЕШЕНИЕ' || E'\n' ||
          case when p_status = 'resolved' then 'Жалоба удовлетворена.' else 'Жалоба отклонена.' end ||
          case when clean_note <> '' then E'\n\nКОММЕНТАРИЙ ПО РЕЗУЛЬТАТАМ ПРОВЕРКИ' || E'\n«' || left(clean_note,600) || '»' else '' end ||
          E'\n\nРАССМОТРЕЛ' || E'\n' || coalesce(reviewer_nickname,'Администрация') ||
          E'\n\nЭто решение по обращению. Оно не означает автоматического применения санкции.';

        insert into public.kapli_system_messages(
          recipient, appeal_id, sanction_id, decision, body,
          queue_id, message_type, expires_at
        )
        values (
          match_report.reporter_user_id, null, null, p_status, left(message_body,1000),
          q.id, 'complaint', now() + interval '48 hours'
        )
        on conflict (queue_id, recipient) where queue_id is not null do nothing;
      end if;
    end if;
  end if;

  return true;
end;
$$;

revoke all on function public.kapli_mod_admin_resolve_queue(bigint,text,text)
  from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_resolve_queue(bigint,text,text)
  to authenticated;

comment on function public.kapli_mod_admin_resolve_queue(bigint,text,text) is
  'TEST: resolves moderation queue cases. Final public-chat and post-match player-report decisions are sent by Arbiter Court to actual reporters only; in_review sends no message.';

commit;
