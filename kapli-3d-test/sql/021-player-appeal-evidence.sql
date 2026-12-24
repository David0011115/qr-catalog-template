-- Карточка SQL
-- Название: За что наказали
-- Тема: Модерация: жалобы
-- Что делает: Показывает игроку сообщение, из-за которого он наказан.
-- Где используется: Окно апелляции в игре.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · migration 021 · player nickname and sanction evidence on appeals
-- Apply manually in Supabase SQL Editor for TEST project kccwtpveezsrgwfnflhf.
-- Shows the player's game nickname and saved evidence for each own sanction.
-- Does not touch production, player_saves, or game data.

begin;

-- The player-facing page must never use an email address or auth UUID as a nickname.
create or replace function public.kapli_mod_my_nickname()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare n text;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select nullif(btrim(p.nickname), '')
    into n
    from public.player_profiles p
   where p.user_id = auth.uid();

  return n;
end;
$$;

-- The result shape is extended, so drop the old table-returning function first.
drop function if exists public.kapli_mod_my_appeals();

create function public.kapli_mod_my_appeals()
returns table (
  sanction_id bigint,
  kind text,
  reason text,
  source text,
  sanction_created_at timestamptz,
  ends_at timestamptz,
  revoked_at timestamptz,
  appeal_id bigint,
  appeal_status text,
  appeal_created_at timestamptz,
  review_note text,
  nickname text,
  evidence jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  return query
    select s.id, s.kind, s.reason, s.source, s.created_at, s.ends_at, s.revoked_at,
           a.id, a.status, a.created_at, a.review_note, p.nickname,
           coalesce((
             select jsonb_agg(jsonb_build_object(
               'source', ev.source,
               'source_id', ev.source_id,
               'violation_type', ev.violation_type,
               'body_snapshot', ev.body_snapshot,
               'created_at', ev.created_at
             ) order by ev.created_at desc)
               from public.kapli_sanction_evidence ev
              where ev.sanction_id = s.id
           ), '[]'::jsonb)
      from public.kapli_sanctions s
      left join public.kapli_moderation_appeals a
        on a.sanction_id = s.id and a.user_id = auth.uid()
      left join public.player_profiles p
        on p.user_id = s.user_id
     where s.user_id = auth.uid()
     order by s.created_at desc
     limit 100;
end;
$$;

revoke all on function public.kapli_mod_my_nickname() from public, anon, authenticated;
revoke all on function public.kapli_mod_my_appeals() from public, anon, authenticated;
grant execute on function public.kapli_mod_my_nickname() to authenticated;
grant execute on function public.kapli_mod_my_appeals() to authenticated;

commit;
