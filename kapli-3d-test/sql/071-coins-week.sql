-- Карточка SQL
-- Название: Рейтинг монет за неделю
-- Тема: Рейтинг и рекорды
-- Что делает: Считает, кто больше всех заработал монет с понедельника. Рейтинг «За всё время» не меняет.
-- Где используется: Вкладка «Монеты» в рейтинге, кнопка «За неделю».
-- Повтор: безопасен
-- Обратим: да
-- Важно: Сначала 12, 13 и 14. Уже работающих функций не заменяет и ничего не удаляет, только читает журнал начислений.
-- По записи: тестовая нет, основная нет

-- For both bases. The week begins on Monday at 00:00 Moscow time, as the daily places do (22-RANK-MOVES).
-- The same rules as 13-COINS-RATING: only accepted earnings count, promo codes and gifts do not. The journal is kept for 90 days (14), so a week is always whole.
-- Undo: drop function public.kapli_coins_week_top(integer), public.kapli_coins_week_me();
begin;

create or replace function public.kapli_coins_week_top(p_limit integer default 20)
returns table(place bigint, nickname text, total bigint, is_me boolean)
language sql stable security definer set search_path = '' as $$
  with s as (
    select o.user_id, sum(o.amount)::bigint as total from public.kapli_wallet_ops o
    where o.kind = 'earn' and o.ok and o.at >= date_trunc('week', now() at time zone 'Europe/Moscow') at time zone 'Europe/Moscow' group by o.user_id
  ), r as (
    select rank() over (order by s.total desc) as place, p.nickname::text as nickname, s.total, coalesce(s.user_id = auth.uid(), false) as is_me
    from s join public.player_profiles p on p.user_id = s.user_id where s.total > 0
  )
  select place, nickname, total, is_me from r order by place, nickname limit least(greatest(coalesce(p_limit, 20), 1), 50)
$$;

create or replace function public.kapli_coins_week_me()
returns table(place bigint, total bigint, players bigint)
language sql stable security definer set search_path = '' as $$
  with s as (
    select o.user_id, sum(o.amount)::bigint as total from public.kapli_wallet_ops o join public.player_profiles p on p.user_id = o.user_id
    where o.kind = 'earn' and o.ok and o.at >= date_trunc('week', now() at time zone 'Europe/Moscow') at time zone 'Europe/Moscow' group by o.user_id
  ), r as (select s.user_id, s.total, rank() over (order by s.total desc) as place from s where s.total > 0)
  select place, total, (select count(*) from r) from r where user_id = auth.uid()
$$;

revoke all on function public.kapli_coins_week_top(integer), public.kapli_coins_week_me() from public, anon;
grant execute on function public.kapli_coins_week_top(integer) to anon, authenticated;
grant execute on function public.kapli_coins_week_me() to authenticated;
commit;

-- must be: true, false
select has_function_privilege('anon', 'public.kapli_coins_week_top(integer)', 'execute') as "список виден гостю",
       has_function_privilege('anon', 'public.kapli_coins_week_me()', 'execute') as "своё место гостю";
