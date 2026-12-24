-- Карточка SQL
-- Название: Предел мута модератора
-- Тема: Модерация: сотрудники
-- Что делает: Ограничивает срок мута, который даёт модератор.
-- Где используется: Выдача наказания в панели.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- Kapli-3D TEST: a moderator may mute for one day at most; an administrator for up to 30 days, as before.
-- A trigger, so the order of 038 and 041 does not matter. Automatic mutes and bans are not touched.
begin;

create or replace function public.kapli_mod_mute_limit_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'mute' and new.source = 'admin' and auth.uid() is not null
     and not public.kapli_mod_is_admin()
     and (new.ends_at is null or new.ends_at > now() + interval '1440 minutes') then
    raise exception 'moderator_mute_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists kapli_mod_mute_limit_guard on public.kapli_sanctions;
create trigger kapli_mod_mute_limit_guard
  before insert on public.kapli_sanctions
  for each row execute function public.kapli_mod_mute_limit_guard();

revoke all on function public.kapli_mod_mute_limit_guard() from public, anon, authenticated;

commit;
