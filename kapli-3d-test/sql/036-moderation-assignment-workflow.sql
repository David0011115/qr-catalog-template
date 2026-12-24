-- Карточка SQL
-- Название: Дела «В работе у меня»
-- Тема: Модерация: сотрудники
-- Что делает: Сотрудник берёт дело себе, остальные видят, что оно занято.
-- Где используется: Очередь дел в панели.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- 036-moderation-assignment-workflow.sql
-- KAPLI-3D TEST ONLY. Apply after 023, 024-formatted-appeal-messages,
-- 028, 029, 031 and (for match-player reports) 034.
-- Adds personal "taken by me" worklists and Arbiter Court assignment notices.
-- Does not touch production, player_saves, sanctions automatically, or game data.

begin;

do $$
begin
  if to_regclass('public.kapli_moderation_queue') is null
     or to_regclass('public.kapli_moderation_appeals') is null
     or to_regclass('public.kapli_system_messages') is null
     or to_regclass('public.player_profiles') is null then
    raise exception 'missing_required_moderation_tables';
  end if;
  if to_regclass('public.kapli_chat_reports') is null then
    raise exception 'missing_required_table: public.kapli_chat_reports (apply 028 first)';
  end if;
end;
$$;

-- Track the first staff member and exact time who accepted each case.
alter table public.kapli_moderation_queue
  add column if not exists assigned_at timestamptz;

alter table public.kapli_moderation_appeals
  add column if not exists assigned_to uuid references auth.users(id) on delete set null,
  add column if not exists assigned_at timestamptz;

alter table public.kapli_moderation_appeals
  drop constraint if exists kapli_moderation_appeals_status_check;
alter table public.kapli_moderation_appeals
  add constraint kapli_moderation_appeals_status_check
  check (status in ('pending','in_review','accepted','rejected'));

create index if not exists kapli_mod_queue_assigned_idx
  on public.kapli_moderation_queue(assigned_to, assigned_at desc)
  where status = 'in_review';
create index if not exists kapli_mod_appeals_assigned_idx
  on public.kapli_moderation_appeals(assigned_to, assigned_at desc)
  where status = 'in_review';

-- Assignment notices use the same player-visible Arbiter Court thread.
-- Keep assignment notices separate from final decisions so both can coexist.
alter table public.kapli_system_messages
  add column if not exists assignment_key text;

alter table public.kapli_system_messages
  drop constraint if exists kapli_system_messages_decision_check,
  drop constraint if exists kapli_system_messages_message_type_check,
  drop constraint if exists kapli_system_messages_reference_check,
  drop constraint if exists kapli_system_messages_appeal_id_key;

alter table public.kapli_system_messages
  add constraint kapli_system_messages_decision_check
    check (decision in ('accepted','rejected','resolved','dismissed','in_review')),
  add constraint kapli_system_messages_message_type_check
    check (message_type in ('appeal','complaint','assignment')),
  add constraint kapli_system_messages_reference_check
    check (
      (message_type = 'appeal' and appeal_id is not null and queue_id is null and sanction_id is not null)
      or
      (message_type = 'complaint' and appeal_id is null and queue_id is not null and sanction_id is null)
      or
      (message_type = 'assignment' and assignment_key is not null and (
        (appeal_id is not null and queue_id is null and sanction_id is not null)
        or
        (appeal_id is null and queue_id is not null and sanction_id is null)
      ))
    );

drop index if exists public.kapli_system_messages_queue_uidx;
drop index if exists public.kapli_system_messages_queue_recipient_uidx;
create unique index if not exists kapli_system_messages_complaint_queue_recipient_uidx
  on public.kapli_system_messages(queue_id, recipient)
  where queue_id is not null and message_type = 'complaint';
create unique index if not exists kapli_system_messages_appeal_final_uidx
  on public.kapli_system_messages(appeal_id)
  where appeal_id is not null and message_type = 'appeal';
create unique index if not exists kapli_system_messages_assignment_key_uidx
  on public.kapli_system_messages(assignment_key)
  where assignment_key is not null;

-- Queue RPC now returns assignment identity and timestamp to staff.
drop function if exists public.kapli_mod_admin_queue(text);
create function public.kapli_mod_admin_queue(p_status text default 'pending')
returns table (
  id bigint, category text, priority text, status text,
  reported_user_id uuid, reported_nickname text, reporter_user_id uuid,
  source text, source_id bigint, evidence jsonb, created_at timestamptz, resolution text,
  severity_score integer, severity_level text, severity_label text, severity_reason text,
  assigned_to uuid, assigned_at timestamptz, assigned_nickname text
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;
  return query
    select q.id, q.category, q.priority, q.status,
           q.reported_user_id, target.nickname, q.reporter_user_id,
           q.source, q.source_id, q.evidence, q.created_at, q.resolution,
           q.severity_score, q.severity_level, q.severity_label, q.severity_reason,
           q.assigned_to, q.assigned_at, staff.nickname
      from public.kapli_moderation_queue q
      left join public.player_profiles target on target.user_id = q.reported_user_id
      left join public.player_profiles staff on staff.user_id = q.assigned_to
     where p_status = 'all' or q.status = p_status
     order by q.severity_score desc nulls last, q.created_at desc
     limit 200;
end;
$$;

-- Appeals RPC includes the current owner of an in-review appeal.
drop function if exists public.kapli_mod_staff_appeals(text);
create function public.kapli_mod_staff_appeals(p_status text default 'pending')
returns table (
  id bigint, sanction_id bigint, user_id uuid, nickname text,
  body text, status text, created_at timestamptz, review_note text,
  sanction_kind text, sanction_reason text, ends_at timestamptz,
  assigned_to uuid, assigned_at timestamptz, assigned_nickname text
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;
  return query
    select a.id, a.sanction_id, a.user_id, p.nickname,
           a.body, a.status, a.created_at, a.review_note,
           s.kind, s.reason, s.ends_at,
           a.assigned_to, a.assigned_at, staff.nickname
      from public.kapli_moderation_appeals a
      join public.kapli_sanctions s on s.id = a.sanction_id
      left join public.player_profiles p on p.user_id = a.user_id
      left join public.player_profiles staff on staff.user_id = a.assigned_to
     where p_status = 'all' or a.status = p_status
     order by a.created_at desc
     limit 200;
end;
$$;

-- Take an appeal into work. A case already owned by another staff member cannot be stolen.
create or replace function public.kapli_mod_admin_claim_appeal(p_appeal_id bigint)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare a record; staff_nickname text; notice_body text;
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;

  select ap.id, ap.sanction_id, ap.user_id, ap.status, ap.assigned_to
    into a
    from public.kapli_moderation_appeals ap
   where ap.id = p_appeal_id
   for update;

  if not found then return false; end if;
  if a.status in ('accepted','rejected') then return false; end if;
  if a.status = 'in_review' then
    return coalesce(a.assigned_to = auth.uid(),false);
  end if;

  update public.kapli_moderation_appeals
     set status = 'in_review', assigned_to = auth.uid(), assigned_at = now()
   where id = p_appeal_id and status = 'pending';

  if not found then return false; end if;

  select nullif(btrim(pp.nickname),'') into staff_nickname
    from public.player_profiles pp where pp.user_id = auth.uid();

  notice_body :=
    '⚖️ АРБИТР СУДА' || E'\n' ||
    'УВЕДОМЛЕНИЕ О ХОДЕ РАССМОТРЕНИЯ' || E'\n' ||
    '━━━━━━━━━━━━━━━━━━━━' || E'\n\n' ||
    'Ваша апелляция №' || a.id || ' принята в работу.' || E'\n' ||
    'Рассматривает: ' || coalesce(staff_nickname,'Сотрудник модерации') || E'\n' ||
    'Принята: ' || to_char(now() at time zone 'UTC','DD.MM.YYYY HH24:MI') || ' UTC' || E'\n\n' ||
    'Окончательное постановление будет направлено отдельным сообщением.';

  insert into public.kapli_system_messages(
    recipient, appeal_id, sanction_id, decision, body,
    message_type, assignment_key, expires_at
  )
  values (
    a.user_id, a.id, a.sanction_id, 'in_review', left(notice_body,1000),
    'assignment', 'appeal:' || a.id::text || ':assigned', now() + interval '48 hours'
  )
  on conflict (assignment_key) where assignment_key is not null do nothing;

  return true;
end;
$$;

-- Extend final appeal decisions to include appeals already in review.
-- The final message is still authored by Arbiter Court; ban appeal limits remain unchanged.
create or replace function public.kapli_mod_admin_review_appeal(
  p_appeal_id bigint, p_decision text, p_note text default ''
)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  sid bigint; skind text; target uuid; actor_role text;
  clean_note text; reviewer_nickname text; message_body text;
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;
  if p_decision not in ('accepted','rejected') then
    raise exception 'invalid_decision' using errcode = 'P0001';
  end if;

  select a.sanction_id, s.kind, a.user_id
    into sid, skind, target
    from public.kapli_moderation_appeals a
    join public.kapli_sanctions s on s.id = a.sanction_id
   where a.id = p_appeal_id and a.status in ('pending','in_review')
   for update of a;

  if sid is null then return false; end if;
  if p_decision = 'accepted' and skind in ('ban','temp_ban')
     and not public.kapli_mod_is_admin() then
    raise exception 'admin_ban_only' using errcode = 'P0001';
  end if;

  clean_note := left(coalesce(p_note,''),1000);

  update public.kapli_moderation_appeals
     set status = p_decision,
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         review_note = clean_note,
         assigned_to = coalesce(assigned_to,auth.uid()),
         assigned_at = coalesce(assigned_at,now())
   where id = p_appeal_id and status in ('pending','in_review');

  if p_decision = 'accepted' then
    update public.kapli_sanctions
       set revoked_at = now(), revoked_by = auth.uid(),
           revoke_reason = 'Апелляция удовлетворена'
     where id = sid and revoked_at is null;

    actor_role := case when public.kapli_mod_is_admin() then 'admin' else 'moderator' end;
    insert into public.kapli_moderation_actions(
      action, actor_user_id, actor_role, target_user_id,
      sanction_id, sanction_kind, reason
    )
    values (
      'appeal_sanction_revoked', auth.uid(), actor_role, target,
      sid, skind, left(coalesce(clean_note,'Апелляция удовлетворена'),500)
    );
  end if;

  select nullif(btrim(pp.nickname),'') into reviewer_nickname
    from public.player_profiles pp where pp.user_id = auth.uid();

  message_body :=
    '⚖️ АРБИТР СУДА' || E'\n' ||
    'ОФИЦИАЛЬНОЕ ПОСТАНОВЛЕНИЕ' || E'\n' ||
    '━━━━━━━━━━━━━━━━━━━━' || E'\n\n' ||
    'Апелляция №' || p_appeal_id || E'\n' ||
    'Наказание №' || sid || E'\n\n' ||
    'РЕШЕНИЕ' || E'\n' ||
    case when p_decision = 'accepted' then 'Апелляция удовлетворена.' else 'Апелляция отклонена.' end ||
    case when clean_note <> '' then E'\n\nКОММЕНТАРИЙ АДМИНИСТРАЦИИ' || E'\n«' || left(clean_note,650) || '»' else '' end ||
    E'\n\nРАССМОТРЕЛ' || E'\n' || coalesce(reviewer_nickname,'Администрация');

  insert into public.kapli_system_messages(
    recipient, appeal_id, sanction_id, decision, body,
    message_type, expires_at
  )
  values (
    target, p_appeal_id, sid, p_decision, left(message_body,1000),
    'appeal', now() + interval '48 hours'
  )
  on conflict (appeal_id) where appeal_id is not null and message_type = 'appeal' do nothing;

  return true;
end;
$$;

-- Claim a complaint/case from the queue. A case already assigned to another staff member
-- cannot disappear into an unowned state or be silently reassigned.
create or replace function public.kapli_mod_admin_resolve_queue(
  p_queue_id bigint, p_status text, p_note text default ''
)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  q record; reporter_id uuid; staff_nickname text;
  clean_note text; message_body text; reporter_ids uuid[];
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;
  if p_status not in ('in_review','resolved','dismissed') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;

  select mq.id, mq.category, mq.source, mq.source_id, mq.reported_user_id,
         mq.reporter_user_id, mq.status, mq.assigned_to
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
        'ОФИЦИАЛЬНОЕ ПОСТАНОВЛЕНИЕ' || E'\n' ||
        '━━━━━━━━━━━━━━━━━━━━' || E'\n\n' ||
        'Обращение №' || q.id || E'\n' ||
        case when q.source = 'chat' then 'Сообщение публичного чата №' || coalesce(q.source_id::text,'—') || E'\n' else '' end ||
        'РЕШЕНИЕ' || E'\n' ||
        case when p_status = 'resolved' then 'Жалоба удовлетворена.' else 'Жалоба отклонена.' end ||
        case when clean_note <> '' then E'\n\nКОММЕНТАРИЙ ПО РЕЗУЛЬТАТАМ ПРОВЕРКИ' || E'\n«' || left(clean_note,650) || '»' else '' end ||
        E'\n\nРАССМОТРЕЛ' || E'\n' || coalesce(staff_nickname,'Администрация') ||
        E'\n\nРешение по обращению не означает автоматического применения санкции.';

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

revoke all on function public.kapli_mod_admin_claim_appeal(bigint) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_claim_appeal(bigint) to authenticated;
revoke all on function public.kapli_mod_admin_review_appeal(bigint,text,text) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_review_appeal(bigint,text,text) to authenticated;
revoke all on function public.kapli_mod_admin_resolve_queue(bigint,text,text) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_resolve_queue(bigint,text,text) to authenticated;
revoke all on function public.kapli_mod_staff_appeals(text) from public, anon, authenticated;
grant execute on function public.kapli_mod_staff_appeals(text) to authenticated;
revoke all on function public.kapli_mod_admin_queue(text) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_queue(text) to authenticated;

comment on function public.kapli_mod_admin_resolve_queue(bigint,text,text) is
  'TEST: first staff member to claim a complaint is recorded; reporter(s) receive an Arbiter Court assignment notice and final decision.';
comment on function public.kapli_mod_admin_claim_appeal(bigint) is
  'TEST: claims an appeal for the current staff member and sends the appellant an Arbiter Court assignment notice.';

commit;
