-- Карточка SQL
-- Название: Жалобы на личные сообщения
-- Тема: Модерация: жалобы
-- Что делает: Превращает жалобу из переписки в дело.
-- Где используется: Очередь дел. Видно только само сообщение, не вся переписка.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- Kapli-3D TEST: a report on a private message becomes a case of the moderation panel (until now it only stayed in kapli_dm_reports).
-- The staff get the reported message itself, not the conversation. Several messages of one sender reported by one player are one case.
-- A trigger: kapli_dm_report is not replaced. Can be run again.
begin;

create or replace function public.kapli_mod_queue_dm_report(p_message bigint, p_reporter uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare m record; c record; item jsonb;
begin
  select d.id, d.sender, d.recipient, d.body, d.created_at into m from public.kapli_dm d where d.id = p_message;
  if not found or m.recipient is distinct from p_reporter then return; end if;
  perform pg_advisory_xact_lock(hashtextextended('dm_report:' || p_reporter::text || ':' || m.sender::text, 0));
  item := jsonb_build_object('message_id', m.id, 'body', m.body, 'created_at', m.created_at);

  select q.id, q.source_id, q.evidence into c from public.kapli_moderation_queue q
   where q.category = 'dm_report' and q.source = 'dm' and q.status in ('pending','in_review')
     and q.reporter_user_id = p_reporter and q.reported_user_id = m.sender
   order by q.id desc limit 1 for update;
  if found then
    if c.source_id is distinct from m.id and jsonb_array_length(coalesce(c.evidence->'more', '[]'::jsonb)) < 9
       and not coalesce(c.evidence->'more', '[]'::jsonb) @> jsonb_build_array(jsonb_build_object('message_id', m.id)) then
      update public.kapli_moderation_queue set evidence = jsonb_set(evidence, '{more}', coalesce(evidence->'more', '[]'::jsonb) || item) where id = c.id;
    end if;
    return;
  end if;

  insert into public.kapli_moderation_queue(category, priority, status, reported_user_id, reporter_user_id, source, source_id, evidence)
  values ('dm_report', 'normal', 'pending', m.sender, p_reporter, 'dm', m.id, jsonb_build_object(
    'case_type', 'dm_report', 'message_id', m.id, 'message_body', m.body, 'message_created_at', m.created_at,
    'message_nickname', (select p.nickname from public.player_profiles p where p.user_id = m.sender),
    'recipient_nickname', (select p.nickname from public.player_profiles p where p.user_id = m.recipient)));
end;
$$;

create or replace function public.kapli_mod_dm_report_to_queue()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.kapli_mod_queue_dm_report(new.message_id, new.reporter);
  return null;
end;
$$;
drop trigger if exists kapli_mod_dm_report_to_queue on public.kapli_dm_reports;
create trigger kapli_mod_dm_report_to_queue after insert on public.kapli_dm_reports
  for each row execute function public.kapli_mod_dm_report_to_queue();

revoke all on function public.kapli_mod_queue_dm_report(bigint,uuid), public.kapli_mod_dm_report_to_queue() from public, anon, authenticated;

-- reports of the last week that nobody has seen
do $$
declare r record;
begin
  for r in select x.message_id, x.reporter from public.kapli_dm_reports x
            where x.created_at > now() - interval '7 days'
              and not exists (select 1 from public.kapli_moderation_queue q where q.category = 'dm_report' and q.source = 'dm' and q.reporter_user_id = x.reporter
                              and (q.source_id = x.message_id or q.evidence->'more' @> jsonb_build_array(jsonb_build_object('message_id', x.message_id))))
            order by x.created_at loop
    perform public.kapli_mod_queue_dm_report(r.message_id, r.reporter);
  end loop;
end;
$$;

commit;
