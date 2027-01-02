-- Карточка SQL
-- Название: Оформление роли «Тестировщик»
-- Тема: Модерация: сотрудники
-- Что делает: Выдаёт тестировщику рамку, титул, значок и фон, пока его роль действует, и ставит метку роли рядом с ником. Роль снята или заморожена: метка и оформление убираются сами.
-- Где используется: Игра: профиль, чат и рейтинг. Отдельно ничего нажимать не нужно, всё идёт за ролью из HUGIN ID.
-- Повтор: безопасен
-- Обратим: да
-- Нужны до: 09, 072
-- Важно: Запускать только после 072 и после того, как вышла версия игры с этим оформлением: прежняя покажет на карточке пустую метку. Заменяет две функции: список особых значков игрока и список ролей. Ответы для остальных игроков прежние.
-- По записи: тестовая нет, основная нет

-- One file for both bases: first the test one, then the main one. Can be run again.
begin;

-- the role works now: duties accepted and not frozen
create or replace function public.kapli_tester_on(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.kapli_testers t where t.user_id = p_user and t.ended_at is null) and (public.kapli_tester_state(p_user)).state in ('ok','old');
$$;
revoke all on function public.kapli_tester_on(uuid) from public, anon, authenticated;

-- the player's own exclusive badges: as in 09, plus «tester» while the role works
create or replace function public.kapli_my_badges()
returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(b.badge order by b.badge), '{}') from (
    select g.badge from public.kapli_badge_grants g where g.user_id = auth.uid()
    union select 'tester' where public.kapli_tester_on(auth.uid())) b;
$$;
revoke all on function public.kapli_my_badges() from public, anon;
grant execute on function public.kapli_my_badges() to authenticated;

-- the marks by the nicknames: as in 063, plus the tester; who has two roles shows the higher one
create or replace function public.kapli_public_roles(p_nicks text[])
returns table(nickname text, role text)
language sql stable security definer set search_path = '' as $$
  select p.nickname,
    case when exists (select 1 from public.kapli_admins a where a.user_id = p.user_id) then 'admin'
         when exists (select 1 from public.kapli_moderators m where m.user_id = p.user_id) then 'moderator' else 'tester' end
  from public.player_profiles p
  where p.nickname = any(coalesce(p_nicks, array[]::text[]))
    and (
      exists (select 1 from public.kapli_admins a where a.user_id = p.user_id)
      or exists (select 1 from public.kapli_moderators m where m.user_id = p.user_id)
      or public.kapli_tester_on(p.user_id)
    );
$$;

-- the card other players see: the look of the role stays on it only while the role works
create or replace function public.kapli_tester_strip(p_data jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce((select jsonb_object_agg(j.key, j.value) from jsonb_each(p_data) j
    where not (j.key = 'badge' and j.value = '"tester"' or j.key in ('frame','title','bg') and j.value #>> '{}' in ('fr_tester','tt_tester','bg_tester'))), '{}'::jsonb);
$$;
revoke all on function public.kapli_tester_strip(jsonb) from public, anon, authenticated;
create or replace function public.kapli_tester_card() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(new.data) = 'object' and new.data::text like '%tester%' and not public.kapli_tester_on(new.user_id) then new.data := public.kapli_tester_strip(new.data); end if;
  return new;
end; $$;
revoke all on function public.kapli_tester_card() from public, anon, authenticated;
drop trigger if exists kapli_tester_card on public.kapli_showcase;
create trigger kapli_tester_card before insert or update of data on public.kapli_showcase for each row execute function public.kapli_tester_card();

-- a removal cleans the card at once; a frozen role is cleaned every night
create or replace function public.kapli_tester_undress() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.kapli_showcase s set data = public.kapli_tester_strip(s.data) where s.user_id = old.user_id and s.data::text like '%tester%';
  return null;
end; $$;
revoke all on function public.kapli_tester_undress() from public, anon, authenticated;
drop trigger if exists kapli_tester_undress on public.kapli_testers;
create trigger kapli_tester_undress after update of ended_at on public.kapli_testers for each row when (new.ended_at is not null and old.ended_at is null) execute function public.kapli_tester_undress();
drop trigger if exists kapli_tester_undress_gone on public.kapli_testers;
create trigger kapli_tester_undress_gone after delete on public.kapli_testers for each row execute function public.kapli_tester_undress();
create or replace function public.kapli_tester_night() returns void
language sql security definer set search_path = '' as $$
  update public.kapli_showcase s set data = public.kapli_tester_strip(s.data)
    where s.user_id in (select t.user_id from public.kapli_testers t) and s.data::text like '%tester%' and not public.kapli_tester_on(s.user_id);
$$;
revoke all on function public.kapli_tester_night() from public, anon, authenticated;
do $cron$ begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('kapli-tester-look', '45 22 * * *', 'select public.kapli_tester_night()');
  end if;
end $cron$;

commit;

-- must be: true
select to_regprocedure('public.kapli_tester_on(uuid)') is not null and (select count(*) from pg_trigger where tgname in ('kapli_tester_card','kapli_tester_undress','kapli_tester_undress_gone')) = 3 as "оформление тестировщика";
