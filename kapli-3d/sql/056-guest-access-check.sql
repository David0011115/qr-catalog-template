-- Карточка SQL
-- Название: Что доступно без аккаунта
-- Тема: Проверки и черновики
-- Что делает: Показывает таблицу: что можно без аккаунта сейчас и как должно быть.
-- Где используется: Проверка перед выходом на площадки.
-- Повтор: безопасен
-- Обратим: да, данных не меняет
-- Вид: проверка
-- По записи: тестовая нет, основная нет

-- ОСНОВНАЯ БАЗА. Только читает, ничего не меняет.
with t as (select 'public.kapli_chat'::regclass as c),
pol as (
  select p.polcmd, p.polpermissive from pg_policy p, t
  where p.polrelid = t.c and (0 = any(p.polroles) or (select oid from pg_roles where rolname = 'anon') = any(p.polroles))
),
q(n, what, fact, want) as (
  select 1, 'Читать общий чат', has_any_column_privilege('anon', c, 'select') and (not (select relrowsecurity from pg_class where oid = c) or exists (select 1 from pol where polpermissive and polcmd in ('r', '*'))), true from t
  union all
  select 2, 'Писать в общий чат', (has_table_privilege('anon', c, 'insert') or has_any_column_privilege('anon', c, 'insert')) and (not (select relrowsecurity from pg_class where oid = c) or exists (select 1 from pol where polpermissive and polcmd in ('a', '*'))), false from t
  union all
  select 3 + f.i, f.w, coalesce((select bool_or(has_function_privilege('anon', p.oid, 'execute')) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = f.p), false), f.want
  from (values (0, 'Смотреть рекорды', 'kapli_leaderboard', true), (1, 'Смотреть профили игроков', 'kapli_showcases', true),
    (2, 'Смотреть рейтинг монет (откроет файл 055)', 'kapli_coins_top', true), (3, 'Добавлять в друзья', 'kapli_friend_request', false),
    (4, 'Писать личные сообщения', 'kapli_dm_send', false), (5, 'Дарить подарки', 'kapli_gift_send', false)) f(i, w, p, want)
)
select what as "Без аккаунта", case when fact then 'можно' else 'нельзя' end as "Сейчас", case when want then 'можно' else 'нельзя' end as "Должно быть",
  case when fact = want then 'верно' else 'ПРОВЕРИТЬ' end as "Итог" from q order by n;
