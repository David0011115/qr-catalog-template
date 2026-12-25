-- Карточка SQL
-- Название: Порядок сообщений в чате
-- Тема: Игроки и общение
-- Что делает: Номер и время сообщения общего чата всегда ставит сама база.
-- Где используется: Общий чат: новые сообщения встают в конец, старые уходят вовремя.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Нужен файл 006.
-- По записи: тестовая нет, основная нет

-- Kapli-3D TEST. The number and the time of a message in the common chat come from the base. Messages which are already there are not touched. Can be run again.
begin;

create or replace function public.kapli_chat_order() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.id := nextval(pg_get_serial_sequence('public.kapli_chat', 'id'));
  new.created_at := now();
  return new;
end; $$;
revoke all on function public.kapli_chat_order() from public, anon, authenticated;

drop trigger if exists kapli_chat_order on public.kapli_chat;
create trigger kapli_chat_order before insert on public.kapli_chat for each row execute function public.kapli_chat_order();

commit;

-- the check: must be true
select to_regprocedure('public.kapli_chat_order()') is not null as ok;
