-- Карточка SQL
-- Название: Причина жалобы
-- Тема: Модерация: жалобы
-- Что делает: К жалобе можно выбрать причину и дописать пояснение.
-- Где используется: Окно жалобы в чате.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · migration 030 · reasons for public chat reports
-- Target: Supabase TEST project kccwtpveezsrgwfnflhf.
-- Requires 028-public-chat-reports.sql (and its moderation core prerequisites).
-- Adds per-reporter reason details; keeps one queue case per reported message.
-- No sanctions are issued. Does not touch production or player_saves.

begin;

do $$
begin
  if to_regclass('public.kapli_chat_reports') is null then
    raise exception 'missing_required_table: public.kapli_chat_reports (apply migration 028 first)';
  end if;
  if to_regclass('public.kapli_moderation_queue') is null then
    raise exception 'missing_required_table: public.kapli_moderation_queue';
  end if;
end;
$$;

alter table public.kapli_chat_reports
  add column if not exists reason_category text,
  add column if not exists reason_details text;

update public.kapli_chat_reports
   set reason_category = 'other'
 where reason_category is null;

alter table public.kapli_chat_reports
  alter column reason_category set default 'other',
  alter column reason_category set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.kapli_chat_reports'::regclass
      and conname = 'kapli_chat_reports_reason_category_check'
  ) then
    alter table public.kapli_chat_reports
      add constraint kapli_chat_reports_reason_category_check
      check (reason_category in ('insult','threats','spam','inappropriate','advertising','other'));
  end if;
end;
$$;

drop function if exists public.kapli_chat_report(bigint);

create function public.kapli_chat_report(
  p_message bigint,
  p_reason_category text default 'other',
  p_reason_details text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  msg record;
  reporter_nickname text;
  new_report_id bigint;
  queue_case_id bigint;
  clean_details text := nullif(btrim(p_reason_details), '');
  reason_label text;
  reason_entry jsonb;
begin
  if me is null then
    raise exception 'not_signed_in' using errcode = 'P0001';
  end if;

  if p_message is null then
    raise exception 'invalid_message' using errcode = 'P0001';
  end if;

  if p_reason_category is null
     or p_reason_category not in ('insult','threats','spam','inappropriate','advertising','other') then
    raise exception 'invalid_report_reason' using errcode = 'P0001';
  end if;

  if clean_details is not null and char_length(clean_details) > 500 then
    raise exception 'report_details_too_long' using errcode = 'P0001';
  end if;

  reason_label := case p_reason_category
    when 'insult' then 'Оскорбление или унижение'
    when 'threats' then 'Угрозы или травля'
    when 'spam' then 'Спам или флуд'
    when 'inappropriate' then 'Неприемлемый контент'
    when 'advertising' then 'Реклама или мошенничество'
    else 'Другая причина'
  end;

  select c.id, c.user_id, c.nickname, c.body, c.created_at
    into msg
  from public.kapli_chat c
  where c.id = p_message
    and c.created_at > now() - interval '3 days';

  if not found or msg.user_id = me then
    return 'none';
  end if;

  select p.nickname into reporter_nickname
  from public.player_profiles p
  where p.user_id = me;

  perform pg_advisory_xact_lock(p_message);

  insert into public.kapli_chat_reports(
    message_id, reporter_user_id, reason, reason_category, reason_details
  )
  values (
    msg.id, me,
    reason_label || case when clean_details is null then '' else ': ' || clean_details end,
    p_reason_category, clean_details
  )
  on conflict (message_id, reporter_user_id) do nothing
  returning id into new_report_id;

  if new_report_id is null then
    return 'already';
  end if;

  reason_entry := jsonb_build_object(
    'report_id', new_report_id,
    'reporter_nickname', coalesce(reporter_nickname, 'Игрок'),
    'reason_category', p_reason_category,
    'reason_details', clean_details,
    'reported_at', now()
  );

  select q.id into queue_case_id
  from public.kapli_moderation_queue q
  where q.category = 'chat_report'
    and q.source = 'chat'
    and q.source_id = msg.id
    and q.status in ('pending', 'in_review')
  order by q.created_at desc, q.id desc
  limit 1
  for update;

  if queue_case_id is null then
    insert into public.kapli_moderation_queue(
      category, priority, status, reported_user_id, reporter_user_id,
      source, source_id, evidence
    )
    values (
      'chat_report', 'normal', 'pending', msg.user_id, me,
      'chat', msg.id,
      jsonb_build_object(
        'case_type', 'public_chat_report',
        'report_id', new_report_id,
        'message_id', msg.id,
        'message_nickname', msg.nickname,
        'message_body', msg.body,
        'message_created_at', msg.created_at,
        'first_reporter_nickname', coalesce(reporter_nickname, 'Игрок'),
        'report_count', 1,
        'report_reason', reason_label,
        'report_reasons', jsonb_build_array(reason_entry)
      )
    )
    returning id into queue_case_id;
  else
    update public.kapli_moderation_queue q
       set evidence = coalesce(q.evidence, '{}'::jsonb) ||
         jsonb_build_object(
           'report_count',
             coalesce(nullif(q.evidence->>'report_count', '')::integer, 1) + 1,
           'last_reported_at', now(),
           'last_reporter_nickname', coalesce(reporter_nickname, 'Игрок'),
           'report_reasons',
             (case when jsonb_typeof(q.evidence->'report_reasons') = 'array'
                   then q.evidence->'report_reasons' else '[]'::jsonb end)
             || jsonb_build_array(reason_entry)
         )
     where q.id = queue_case_id;
  end if;

  update public.kapli_chat_reports
     set queue_id = queue_case_id
   where id = new_report_id;

  return 'reported';
end;
$$;

revoke all on function public.kapli_chat_report(bigint, text, text) from public, anon, authenticated;
grant execute on function public.kapli_chat_report(bigint, text, text) to authenticated;

comment on function public.kapli_chat_report(bigint, text, text) is
  'Creates or updates an active public-chat report case and stores each reporter reason. Returns reported, already, or none. Never applies sanctions.';

commit;
