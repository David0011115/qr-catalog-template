-- Карточка SQL
-- Название: Модерация: чат вокруг жалобы
-- Тема: Модерация: сотрудники
-- Что делает: Даёт сотруднику увидеть сообщения общего чата рядом с жалобой и последние сообщения игрока.
-- Где используется: Открытое дело и карточка игрока в панели основной игры.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Данные игроков не меняет. Игрокам этот запрос закрыт. Личных сообщений не показывает. Сначала 063.
-- По записи: тестовая нет, основная нет

-- ОСНОВНАЯ БАЗА, адрес начинается на kprk. В тестовой не нужен: там панель читает чат сама.
-- In the main game a player cannot ask who wrote a message (no right on the column), and it stays so. Only the staff gets it, through this function.
begin;
do $$ begin
  if to_regprocedure('public.kapli_mod_is_moderator()') is null then raise exception 'Сначала файлы 062 и 063. Ничего не изменено.'; end if;
end $$;

-- p_user_id: the last messages of one player. Without it: around a message (p_id) or a moment (p_at), p_up — it and the later ones, else the earlier ones
create or replace function public.kapli_mod_staff_chat(p_user_id uuid default null, p_id bigint default null, p_at timestamptz default null, p_up boolean default false, p_limit integer default 5)
returns table (id bigint, user_id uuid, nickname text, body text, created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare n integer := least(greatest(coalesce(p_limit, 5), 1), 60);
begin
  if not public.kapli_mod_is_moderator() then raise exception 'staff_only' using errcode = 'P0001'; end if;
  if p_user_id is not null then
    return query select c.id, c.user_id, c.nickname, c.body, c.created_at from public.kapli_chat c where c.user_id = p_user_id order by c.id desc limit n;
  elsif p_id is null and p_at is null then return;
  elsif p_up then
    return query select c.id, c.user_id, c.nickname, c.body, c.created_at from public.kapli_chat c
      where case when p_id is not null then c.id >= p_id else c.created_at >= p_at end order by c.id limit n;
  else
    return query select c.id, c.user_id, c.nickname, c.body, c.created_at from public.kapli_chat c
      where case when p_id is not null then c.id < p_id else c.created_at < p_at end order by c.id desc limit n;
  end if;
end;
$$;
revoke all on function public.kapli_mod_staff_chat(uuid, bigint, timestamptz, boolean, integer) from public, anon, authenticated;
grant execute on function public.kapli_mod_staff_chat(uuid, bigint, timestamptz, boolean, integer) to authenticated;
commit;

-- must be: true, true, true
select has_function_privilege('authenticated', 'public.kapli_mod_staff_chat(uuid,bigint,timestamptz,boolean,integer)', 'execute') as "сотрудник видит",
  not has_function_privilege('anon', 'public.kapli_mod_staff_chat(uuid,bigint,timestamptz,boolean,integer)', 'execute') as "без аккаунта закрыто",
  not has_column_privilege('authenticated', 'public.kapli_chat', 'user_id', 'select') and not has_column_privilege('anon', 'public.kapli_chat', 'user_id', 'select') as "автор скрыт от игроков";
