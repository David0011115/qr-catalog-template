-- Карточка SQL
-- Название: Рейтинг монет без аккаунта
-- Тема: Рейтинг и рекорды
-- Что делает: Открывает список лучших по монетам тем, кто играет без аккаунта. Только смотреть.
-- Где используется: Вкладка «Монеты» в рейтинге.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Сначала нужен файл 13.
-- По записи: тестовая нет, основная нет

-- ОСНОВНАЯ БАЗА. Одно разрешение на просмотр, функции не меняются.
-- The other ratings are already open to guests. The list has only what the rating shows: place, nickname, coins earned. «Моё место» stays for accounts.
-- Undo: revoke execute on function public.kapli_coins_top(integer) from anon;

begin;
grant execute on function public.kapli_coins_top(integer) to anon;
commit;

-- must be: true, false
select has_function_privilege('anon', 'public.kapli_coins_top(integer)', 'execute') as "список виден гостю",
       has_function_privilege('anon', 'public.kapli_coins_me()', 'execute') as "своё место гостю";
