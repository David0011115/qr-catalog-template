-- Карточка SQL
-- Название: Модерация: владелец
-- Тема: Модерация: сотрудники
-- Что делает: Делает администратором модерации тот игровой аккаунт, у которого значок создателя.
-- Где используется: Вход в панель основной игры.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Почта и номер аккаунта в файле не нужны. Если значок не у одного, а у нескольких или ни у кого, файл остановится. Сначала 063. Повтор безопасен.
-- По записи: тестовая нет, основная нет

-- ОСНОВНАЯ БАЗА, адрес начинается на kprk. В тестовой не запускать: там всё это уже есть.
begin;
do $$ declare n integer; begin
  if to_regclass('public.kapli_admins') is null then raise exception 'Сначала файлы 062 и 063. Ничего не изменено.'; end if;
  select count(*) into n from public.kapli_badge_grants g where g.badge = 'creator';
  if n <> 1 then raise exception 'Значок создателя у % аккаунтов, а нужен ровно один. Ничего не изменено, пришли этот текст Claude.', n; end if;
end $$;
insert into public.kapli_admins(user_id, note)
select g.user_id, 'Владелец' from public.kapli_badge_grants g where g.badge = 'creator' on conflict (user_id) do nothing;
commit;

-- must be: one line with the owner's own nickname
select p.nickname as "администратор", p.public_id as "номер игрока" from public.kapli_admins a join public.player_profiles p on p.user_id = a.user_id;
