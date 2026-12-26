-- Карточка SQL
-- Название: Копия очков лиг
-- Тема: Рейтинг и рекорды
-- Что делает: Сохраняет очки Лиги и Хаос-лиги всех игроков в отдельную таблицу. Сами очки не меняет.
-- Где используется: Запас перед сбросом очков, когда скажешь «сезоны начались».
-- Повтор: безопасен
-- Обратим: да, данных игры не меняет
-- Важно: Каждый запуск добавляет новую копию с датой, старые остаются. Внизу покажет, сколько игроков скопировано.
-- По записи: тестовая нет, основная нет

-- ОСНОВНАЯ БАЗА. Copies the league numbers of every cloud save; the saves themselves are only read. Nobody but the owner in SQL Editor sees the copy.
begin;

create table if not exists public.kapli_league_copy (
  copied_at timestamptz not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  season jsonb,        -- {id, pts, …} of the league
  chaos jsonb,         -- the same of the Chaos league
  season_log jsonb,    -- finished seasons: badges
  chaos_log jsonb,
  primary key (copied_at, user_id)
);
alter table public.kapli_league_copy enable row level security;
revoke all on table public.kapli_league_copy from public, anon, authenticated;

insert into public.kapli_league_copy (copied_at, user_id, season, chaos, season_log, chaos_log)
  select now(), s.user_id, s.save_data -> 'season', s.save_data -> 'chaos', s.save_data -> 'seasonLog', s.save_data -> 'chaosLog'
  from public.player_saves s where s.save_data ? 'season' or s.save_data ? 'chaos';

commit;

select c.copied_at as "Копия", count(*) as "Игроков", count(*) filter (where coalesce(c.season ->> 'pts', '0') <> '0') as "С очками лиги",
  count(*) filter (where coalesce(c.chaos ->> 'pts', '0') <> '0') as "С очками Хаос-лиги"
from public.kapli_league_copy c group by c.copied_at order by c.copied_at desc;
