-- Карточка SQL
-- Название: Подробности апелляции
-- Тема: Модерация: жалобы
-- Что делает: Показывает сотруднику, кто наказал и за какое сообщение.
-- Где используется: Апелляции в панели.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · migration 022 · complete context in staff appeals
-- Apply manually in Supabase SQL Editor for TEST project kccwtpveezsrgwfnflhf.
-- Extends the staff appeals RPC with sanction issuer and original message evidence.
-- Does not touch production, player_saves, or game data.

begin;

drop function if exists public.kapli_mod_staff_appeals(text);

create function public.kapli_mod_staff_appeals(p_status text default 'pending')
returns table (
  id bigint,
  sanction_id bigint,
  user_id uuid,
  nickname text,
  body text,
  status text,
  created_at timestamptz,
  review_note text,
  sanction_kind text,
  sanction_reason text,
  ends_at timestamptz,
  sanction_source text,
  issuer_nickname text,
  issuer_role text,
  evidence jsonb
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
    select a.id, a.sanction_id, a.user_id, p.nickname, a.body, a.status,
           a.created_at, a.review_note, s.kind, s.reason, s.ends_at,
           s.source, issuer.nickname,
           case
             when ia.user_id is not null then 'admin'
             when im.user_id is not null then 'moderator'
             when s.source = 'automatic' then 'arbiter'
             when s.source = 'system' then 'system'
             when s.created_by is not null then 'staff'
             else 'unknown'
           end,
           coalesce((
             select jsonb_agg(jsonb_build_object(
               'source', ev.source,
               'source_id', ev.source_id,
               'violation_type', ev.violation_type,
               'body_snapshot', ev.body_snapshot,
               'created_at', ev.created_at
             ) order by ev.created_at desc)
             from (
               select e.violation_id, e.source, e.source_id, e.violation_type,
                      e.body_snapshot, e.created_at
                 from public.kapli_sanction_evidence e
                where e.sanction_id = s.id
               union all
               select v.id, v.source, v.source_id, v.violation_type,
                      v.body_snapshot, v.created_at
                 from public.kapli_moderation_violations v
                where v.user_id = s.user_id
                  and v.created_at >= s.created_at - interval '1 minute'
                  and v.created_at <= coalesce(s.ends_at, s.created_at + interval '1 day')
                  and not exists (
                    select 1 from public.kapli_sanction_evidence e
                     where e.violation_id = v.id
                  )
             ) ev
           ), '[]'::jsonb)
      from public.kapli_moderation_appeals a
      join public.kapli_sanctions s on s.id = a.sanction_id
      left join public.player_profiles p on p.user_id = a.user_id
      left join public.player_profiles issuer on issuer.user_id = s.created_by
      left join public.kapli_admins ia on ia.user_id = s.created_by
      left join public.kapli_moderators im on im.user_id = s.created_by
     where p_status = 'all' or a.status = p_status
     order by a.created_at desc
     limit 200;
end;
$$;

revoke all on function public.kapli_mod_staff_appeals(text) from public, anon, authenticated;
grant execute on function public.kapli_mod_staff_appeals(text) to authenticated;

commit;
