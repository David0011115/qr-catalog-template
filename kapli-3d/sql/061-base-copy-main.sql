-- Карточка SQL
-- Название: Копия основной базы
-- Тема: Проверки и черновики
-- Что делает: Кладёт рядом копию всех таблиц игры и записывает, какими были функции, правила и триггеры. Сами таблицы не трогает.
-- Где используется: Перед набором модерации: если что-то пойдёт не так, есть откуда вернуть.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Повтор ничего не перезаписывает: первая копия остаётся. Игра и игроки её не видят. Через месяц после выпуска копию удалить.
-- По записи: тестовая нет, основная нет

-- ОСНОВНАЯ БАЗА. Только складывает копию, игру не меняет.
-- The copy lives in its own schema, which the API does not serve and nobody but the owner of the base can read.
-- Not here: auth.users (e-mails and passwords stay where they are, the set does not change them).
-- To delete it later: drop schema kapli_copy_20261226 cascade;
begin;
do $$
declare t record;
begin
  if to_regnamespace('kapli_copy_20261226') is not null then
    raise notice 'Копия уже есть, вторую не делаю'; return;
  end if;
  create schema kapli_copy_20261226;
  revoke all on schema kapli_copy_20261226 from public;
  for t in select c.relname from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') order by 1 loop
    execute format('create table kapli_copy_20261226.%I as table public.%I', t.relname, t.relname);
    execute format('alter table kapli_copy_20261226.%I enable row level security', t.relname);
  end loop;
  create table kapli_copy_20261226._code as
    select 'function'::text as kind, p.oid::regprocedure::text as name, pg_get_functiondef(p.oid) as sql, p.proacl::text as rights
      from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
    union all
    select 'trigger', g.tgrelid::regclass || '.' || g.tgname, pg_get_triggerdef(g.oid), null
      from pg_trigger g join pg_class c on c.oid = g.tgrelid where not g.tgisinternal and (c.relnamespace = 'public'::regnamespace or c.oid = 'auth.users'::regclass)
    union all
    select 'policy', p.polrelid::regclass || '.' || p.polname,
      json_build_object('cmd', p.polcmd, 'roles', p.polroles::regrole[]::text, 'using', pg_get_expr(p.polqual, p.polrelid), 'check', pg_get_expr(p.polwithcheck, p.polrelid))::text, null
      from pg_policy p join pg_class c on c.oid = p.polrelid where c.relnamespace = 'public'::regnamespace
    union all
    select 'constraint', k.conrelid::regclass || '.' || k.conname, pg_get_constraintdef(k.oid), null from pg_constraint k where k.connamespace = 'public'::regnamespace and k.conrelid <> 0
    union all
    select 'table', c.relname, null, c.relacl::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p');
  alter table kapli_copy_20261226._code enable row level security;
end $$;
commit;

-- must be: copied = tables, functions > 0, closed = true
select (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')) as "таблиц в игре",
  (select count(*) - 1 from pg_class where relnamespace = 'kapli_copy_20261226'::regnamespace and relkind = 'r') as "таблиц в копии",
  (select count(*) from kapli_copy_20261226._code where kind = 'function') as "функций записано",
  (select count(*) from public.player_saves) = (select count(*) from kapli_copy_20261226.player_saves)
    and (select count(*) from public.kapli_wallet) = (select count(*) from kapli_copy_20261226.kapli_wallet) as "сохранения и кошельки целы",
  not has_schema_privilege('anon', 'kapli_copy_20261226', 'usage') and not has_schema_privilege('authenticated', 'kapli_copy_20261226', 'usage') as "закрыта от игроков";
