-- Карточка SQL
-- Название: Ответ тому, кто пожаловался
-- Тема: Модерация: жалобы
-- Что делает: Решение получает каждый, кто подал жалобу.
-- Где используется: Переписка «Арбитр».
-- Повтор: безопасен
-- Обратим: частично, у старых решений другой получатель
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · migration 031 · send court decisions to complaint reporters
-- Target: Supabase TEST project kccwtpveezsrgwfnflhf.
-- Requires 028-public-chat-reports.sql and 029-court-arbiter-chat-report-decisions.sql.
-- Sends one official decision to every player who filed a report, never to the reported player.
-- Existing complaint notifications are reassigned/backfilled to the actual reporters.
-- Does not modify appeals, production, or player_saves.

begin;

do $$
begin
  if to_regclass('public.kapli_system_messages') is null then
    raise exception 'missing_required_table: public.kapli_system_messages (apply 023 and 029 first)';
  end if;
  if to_regclass('public.kapli_moderation_queue') is null then
    raise exception 'missing_required_table: public.kapli_moderation_queue';
  end if;
  if to_regclass('public.kapli_chat_reports') is null then
    raise exception 'missing_required_table: public.kapli_chat_reports (apply 028 first)';
  end if;
end;
$$;

-- A single complaint case may now have one message per reporter.
drop index if exists public.kapli_system_messages_queue_uidx;

-- The old 029 implementation could create one message addressed to reported_user_id.
-- Reassign that existing row to the first actual reporter, preserving its body and audit row.
update public.kapli_system_messages sm
   set recipient = (
     select cr.reporter_user_id
       from public.kapli_chat_reports cr
      where cr.queue_id = sm.queue_id
      order by cr.created_at, cr.id
      limit 1
   )
 where sm.message_type = 'complaint'
   and sm.queue_id is not null
   and exists (
     select 1 from public.kapli_chat_reports cr
      where cr.queue_id = sm.queue_id
   )
   and sm.recipient is distinct from (
     select cr.reporter_user_id
       from public.kapli_chat_reports cr
      where cr.queue_id = sm.queue_id
      order by cr.created_at, cr.id
      limit 1
   );

create unique index if not exists kapli_system_messages_queue_recipient_uidx
  on public.kapli_system_messages(queue_id, recipient)
  where queue_id is not null;

-- Backfill any additional reporters for already-finalized complaints.
-- Existing official body/expiry is reused where available; otherwise a matching
-- Arbiter decision is reconstructed from the retained queue record.
insert into public.kapli_system_messages(
  recipient, appeal_id, sanction_id, decision, body,
  queue_id, message_type, expires_at
)
select
  cr.reporter_user_id,
  null,
  null,
  q.status,
  coalesce(
    existing.body,
    '⚖️ АРБИТР СУДА' || E'\n' ||
    'ОФИЦИАЛЬНОЕ ПОСТАНОВЛЕНИЕ' || E'\n' ||
    '━━━━━━━━━━━━━━━━━━━━' || E'\n\n' ||
    'Жалоба №' || q.id || E'\n' ||
    'Сообщение публичного чата №' || q.source_id || E'\n\n' ||
    'РЕШЕНИЕ' || E'\n' ||
    case when q.status = 'resolved' then 'Жалоба удовлетворена.' else 'Жалоба отклонена.' end ||
    case when coalesce(q.resolution,'') <> ''
      then E'\n\nКОММЕНТАРИЙ АДМИНИСТРАЦИИ' || E'\n«' || left(q.resolution,650) || '»'
      else '' end ||
    E'\n\nРАССМОТРЕЛ' || E'\n' || coalesce(nullif(btrim(reviewer.nickname),''),'Администрация')
  ),
  q.id,
  'complaint',
  coalesce(existing.expires_at, q.resolved_at + interval '48 hours', now() + interval '48 hours')
from public.kapli_chat_reports cr
join public.kapli_moderation_queue q on q.id = cr.queue_id
left join lateral (
  select sm.body, sm.expires_at
    from public.kapli_system_messages sm
   where sm.queue_id = q.id
     and sm.message_type = 'complaint'
   order by sm.id
   limit 1
) existing on true
left join public.player_profiles reviewer on reviewer.user_id = q.assigned_to
where q.category = 'chat_report'
  and q.source = 'chat'
  and q.status in ('resolved','dismissed')
on conflict (queue_id, recipient) where queue_id is not null do nothing;

-- Replace the final-decision handler: notify each reporter, not the reported player.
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

  select mq.id, mq.category, mq.source, mq.source_id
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

  if p_status in ('resolved','dismissed')
     and q.category = 'chat_report'
     and q.source = 'chat' then

    select nullif(btrim(pp.nickname),'')
      into reviewer_nickname
      from public.player_profiles pp
     where pp.user_id = auth.uid();

    message_body :=
      '⚖️ АРБИТР СУДА' || E'\n' ||
      'ОФИЦИАЛЬНОЕ ПОСТАНОВЛЕНИЕ' || E'\n' ||
      '━━━━━━━━━━━━━━━━━━━━' || E'\n\n' ||
      'Жалоба №' || q.id || E'\n' ||
      'Сообщение публичного чата №' || q.source_id || E'\n\n' ||
      'РЕШЕНИЕ' || E'\n' ||
      case
        when p_status = 'resolved' then 'Жалоба удовлетворена.'
        else 'Жалоба отклонена.'
      end ||
      case
        when clean_note <> '' then
          E'\n\nКОММЕНТАРИЙ АДМИНИСТРАЦИИ' || E'\n«' ||
          left(clean_note,650) || '»'
        else ''
      end ||
      E'\n\nРАССМОТРЕЛ' || E'\n' ||
      coalesce(reviewer_nickname,'Администрация');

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
  end if;

  return true;
end;
$$;

revoke all on function public.kapli_mod_admin_resolve_queue(bigint,text,text) from public,anon,authenticated;
grant execute on function public.kapli_mod_admin_resolve_queue(bigint,text,text) to authenticated;

comment on index public.kapli_system_messages_queue_recipient_uidx is
  'One Arbiter complaint decision per complaint case and reporting player.';

commit;
