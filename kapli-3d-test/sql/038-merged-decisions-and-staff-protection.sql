-- Карточка SQL
-- Название: Решения по делам
-- Тема: Модерация: сотрудники
-- Что делает: Собирает решения по делам в одно место и задаёт правила для сотрудников.
-- Где используется: Решения в панели. Заменил файл 035.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- 038-merged-decisions-and-staff-protection.sql
-- KAPLI-3D TEST ONLY. Apply manually in Supabase TEST project kccwtpveezsrgwfnflhf after 034, 036 and 037.
-- 1) One kapli_mod_admin_resolve_queue: the assignment workflow of 036 + the match-opponent rulings of 035.
--    035 is not needed any more (it had a typo and never ran; after 036 it could not work anyway).
-- 2) Staff protection: no sanctions on yourself or an administrator, only an administrator sanctions a moderator.
-- 3) A moderator cannot lift their own sanction (directly or by accepting their own appeal).
-- Changes functions and adds one trigger; no data is changed. Safe to run twice.

begin;

do $$
begin
  if to_regclass('public.kapli_match_player_reports') is null then
    raise exception 'missing_required_table: public.kapli_match_player_reports (apply 034 first)';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='kapli_system_messages' and column_name='assignment_key') then
    raise exception 'missing_required_column: kapli_system_messages.assignment_key (apply 036 first)';
  end if;
  if to_regprocedure('public.kapli_mod_admin_revoke_ban(bigint,text)') is null then
    raise exception 'missing_required_function: kapli_mod_admin_revoke_ban (apply 037 first)';
  end if;
end;
$$;

-- 1) ---------------------------------------------------------------------------------------------
create or replace function public.kapli_mod_admin_resolve_queue(
  p_queue_id bigint, p_status text, p_note text default ''
)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  q record; match_report record; is_match_report boolean := false;
  reporter_id uuid; staff_nickname text; subject text; head text; tail text;
  clean_note text; message_body text; reporter_ids uuid[];
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;
  if p_status is null or p_status not in ('in_review','resolved','dismissed') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;

  select mq.id, mq.category, mq.source, mq.source_id, mq.reported_user_id,
         mq.reporter_user_id, mq.status, mq.assigned_to, mq.evidence
    into q
    from public.kapli_moderation_queue mq
   where mq.id = p_queue_id
   for update;

  if not found then return false; end if;
  if q.status in ('resolved','dismissed') then return false; end if;

  clean_note := left(coalesce(p_note,''),1000);

  if p_status = 'in_review' then
    if q.status = 'in_review' then
      return coalesce(q.assigned_to = auth.uid(),false);
    end if;

    update public.kapli_moderation_queue
       set status = 'in_review', assigned_to = auth.uid(), assigned_at = now(),
           resolved_at = null
     where id = p_queue_id and status = 'pending';

    if not found then return false; end if;

    select nullif(btrim(pp.nickname),'') into staff_nickname
      from public.player_profiles pp where pp.user_id = auth.uid();

    if q.category = 'chat_report' and q.source = 'chat' then
      select array_agg(distinct cr.reporter_user_id)
        into reporter_ids
        from public.kapli_chat_reports cr
       where cr.queue_id = q.id;
      if reporter_ids is null then reporter_ids := array[q.reporter_user_id]::uuid[]; end if;
    else
      reporter_ids := array[q.reporter_user_id]::uuid[];
    end if;

    foreach reporter_id in array coalesce(reporter_ids,'{}'::uuid[]) loop
      if reporter_id is not null then
        message_body :=
          '⚖️ АРБИТР СУДА' || E'\n' ||
          'УВЕДОМЛЕНИЕ О ХОДЕ РАССМОТРЕНИЯ' || E'\n' ||
          '━━━━━━━━━━━━━━━━━━━━' || E'\n\n' ||
          'Ваша жалоба №' || q.id || ' принята в работу.' || E'\n' ||
          'Рассматривает: ' || coalesce(staff_nickname,'Сотрудник модерации') || E'\n' ||
          'Принята: ' || to_char(now() at time zone 'UTC','DD.MM.YYYY HH24:MI') || ' UTC' || E'\n\n' ||
          'Окончательное постановление будет направлено отдельным сообщением.';

        insert into public.kapli_system_messages(
          recipient, appeal_id, sanction_id, decision, body,
          queue_id, message_type, assignment_key, expires_at
        )
        values (
          reporter_id, null, null, 'in_review', left(message_body,1000),
          q.id, 'assignment', 'queue:' || q.id::text || ':' || reporter_id::text,
          now() + interval '48 hours'
        )
        on conflict (assignment_key) where assignment_key is not null do nothing;
      end if;
    end loop;

    return true;
  end if;

  -- Final decision; if a case was resolved directly, record the decision-maker as its owner.
  update public.kapli_moderation_queue
     set status = p_status,
         assigned_to = coalesce(assigned_to,auth.uid()),
         assigned_at = coalesce(assigned_at,now()),
         resolved_at = now(),
         resolution = clean_note
   where id = p_queue_id;

  select nullif(btrim(pp.nickname),'') into staff_nickname
    from public.player_profiles pp where pp.user_id = auth.uid();

  -- Report on a match opponent (034): the ruling names the match, the mode and both players.
  if q.source = 'game' and q.evidence->>'case_type' = 'match_player_report' then
    select r.match_id, r.match_mode, r.reporter_user_id, r.reporter_nickname, r.reported_nickname
      into match_report
      from public.kapli_match_player_reports r
     where r.queue_id = q.id
     limit 1;
    is_match_report := found;
  end if;
  if is_match_report then
    subject :=
      'Жалоба на соперника №' || q.id || E'\n' ||
      'Матч: ' || match_report.match_id::text || E'\n' ||
      'Режим: ' || case when match_report.match_mode = 'territory' then 'Захват территории' else 'Спина к спине' end || E'\n' ||
      'Заявитель: ' || coalesce(match_report.reporter_nickname,'Игрок') || E'\n' ||
      'Игрок, на которого подана жалоба: ' || coalesce(match_report.reported_nickname,'Игрок') || E'\n\n';
  else
    subject :=
      'Обращение №' || q.id || E'\n' ||
      case when q.source = 'chat' then 'Сообщение публичного чата №' || coalesce(q.source_id::text,'—') || E'\n' else '' end;
  end if;

  if q.category = 'chat_report' and q.source = 'chat' then
    select array_agg(distinct cr.reporter_user_id)
      into reporter_ids
      from public.kapli_chat_reports cr
     where cr.queue_id = q.id;
    if reporter_ids is null then reporter_ids := array[q.reporter_user_id]::uuid[]; end if;
  elsif is_match_report then
    reporter_ids := array[match_report.reporter_user_id]::uuid[];
  else
    reporter_ids := array[q.reporter_user_id]::uuid[];
  end if;

  foreach reporter_id in array coalesce(reporter_ids,'{}'::uuid[]) loop
    if reporter_id is not null then
      head :=
        '⚖️ АРБИТР СУДА' || E'\n' ||
        'ОФИЦИАЛЬНОЕ ПОСТАНОВЛЕНИЕ' || E'\n' ||
        '━━━━━━━━━━━━━━━━━━━━' || E'\n\n' ||
        subject ||
        'РЕШЕНИЕ' || E'\n' ||
        case when p_status = 'resolved' then 'Жалоба удовлетворена.' else 'Жалоба отклонена.' end;
      tail :=
        E'\n\nРАССМОТРЕЛ' || E'\n' || coalesce(staff_nickname,'Администрация') ||
        E'\n\nРешение по обращению не означает автоматического применения санкции.';
      -- the note takes the room that is left, so a long one never cuts off who decided the case
      message_body := head ||
        case when clean_note <> '' then
          E'\n\nКОММЕНТАРИЙ ПО РЕЗУЛЬТАТАМ ПРОВЕРКИ' || E'\n«' ||
          left(clean_note, greatest(0, least(650, 1000 - 44 - char_length(head) - char_length(tail)))) || '»'
        else '' end || tail;

      insert into public.kapli_system_messages(
        recipient, appeal_id, sanction_id, decision, body,
        queue_id, message_type, expires_at
      )
      values (
        reporter_id, null, null, p_status, left(message_body,1000),
        q.id, 'complaint', now() + interval '48 hours'
      )
      on conflict (queue_id, recipient)
        where queue_id is not null and message_type = 'complaint'
      do nothing;
    end if;
  end loop;

  return true;
end;
$$;

-- 2) ---------------------------------------------------------------------------------------------
-- The same function as in 015 plus the staff checks.
create or replace function public.kapli_mod_admin_set_sanction(
  p_user_id uuid, p_kind text, p_minutes integer, p_reason text
) returns bigint language plpgsql security definer set search_path = ''
as $$
declare new_id bigint; actor_role text;
begin
  if p_kind = 'mute' then
    if not public.kapli_mod_is_moderator() then raise exception 'staff_only' using errcode = 'P0001'; end if;
  elsif p_kind in ('temp_ban','ban') then
    if not public.kapli_mod_is_admin() then raise exception 'admin_ban_only' using errcode = 'P0001'; end if;
  else
    raise exception 'invalid_sanction' using errcode = 'P0001';
  end if;
  if p_user_id is null then raise exception 'invalid_sanction' using errcode = 'P0001'; end if;
  -- staff protection: nobody sanctions themselves or an administrator; a moderator answers only to an administrator
  if p_user_id = auth.uid() then raise exception 'self_sanction' using errcode = 'P0001'; end if;
  if exists (select 1 from public.kapli_admins a where a.user_id = p_user_id) then
    raise exception 'admin_protected' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.kapli_moderators m where m.user_id = p_user_id)
     and not public.kapli_mod_is_admin() then
    raise exception 'staff_protected' using errcode = 'P0001';
  end if;
  if char_length(trim(coalesce(p_reason,''))) < 3 or char_length(p_reason) > 500 then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;
  if p_kind = 'mute' and (p_minutes is null or p_minutes < 1 or p_minutes > 43200) then
    raise exception 'invalid_duration' using errcode = 'P0001';
  end if;
  if p_kind = 'temp_ban' and (p_minutes is null or p_minutes < 1440 or p_minutes > 10080) then
    raise exception 'invalid_duration' using errcode = 'P0001';
  end if;
  insert into public.kapli_sanctions(user_id, kind, reason, source, created_by, ends_at)
  values (p_user_id, p_kind, trim(p_reason), 'admin', auth.uid(),
    case when p_kind = 'ban' then null else now() + make_interval(mins => p_minutes) end)
  returning id into new_id;
  actor_role := case when public.kapli_mod_is_admin() then 'admin' else 'moderator' end;
  insert into public.kapli_moderation_actions(action, actor_user_id, actor_role, target_user_id, sanction_id, sanction_kind, reason)
  values ('sanction_issued', auth.uid(), actor_role, p_user_id, new_id, p_kind, trim(p_reason));
  return new_id;
end;
$$;

-- 3) ---------------------------------------------------------------------------------------------
-- A trigger, because a sanction is lifted from several functions (revoke, revoke_ban, accepted appeal).
create or replace function public.kapli_mod_sanction_self_revoke_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.revoked_at is null and new.revoked_at is not null
     and old.user_id = auth.uid() and not public.kapli_mod_is_admin() then
    raise exception 'self_revoke' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists kapli_mod_sanction_self_revoke_guard on public.kapli_sanctions;
create trigger kapli_mod_sanction_self_revoke_guard
  before update of revoked_at on public.kapli_sanctions
  for each row execute function public.kapli_mod_sanction_self_revoke_guard();

revoke all on function public.kapli_mod_sanction_self_revoke_guard() from public, anon, authenticated;
revoke all on function public.kapli_mod_admin_resolve_queue(bigint,text,text) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_resolve_queue(bigint,text,text) to authenticated;
revoke all on function public.kapli_mod_admin_set_sanction(uuid,text,integer,text) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_set_sanction(uuid,text,integer,text) to authenticated;

comment on function public.kapli_mod_admin_resolve_queue(bigint,text,text) is
  'TEST 038: the first staff member to claim a case is recorded; reporters get an Arbiter Court notice and the final ruling (match details for opponent reports).';

commit;
