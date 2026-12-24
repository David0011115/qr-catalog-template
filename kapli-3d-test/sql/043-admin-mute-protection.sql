-- Карточка SQL
-- Название: Мут администратора
-- Тема: Модерация: сотрудники
-- Что делает: Задаёт, кто может снять мут администратора.
-- Где используется: Снятие наказаний и апелляции.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- Kapli-3D TEST: only an administrator lifts a mute that an administrator gave, directly or by accepting an appeal.
-- A moderator still lifts automatic mutes and mutes given by moderators, and may still reject such an appeal.
-- A trigger, so the order of 038, 041 and 043 does not matter. Can be run again.
begin;

create or replace function public.kapli_mod_admin_mute_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.revoked_at is null and new.revoked_at is not null
     and old.source = 'admin' and auth.uid() is not null
     and exists (select 1 from public.kapli_admins a where a.user_id = old.created_by)
     and not public.kapli_mod_is_admin() then
    raise exception 'admin_mute_protected' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists kapli_mod_admin_mute_guard on public.kapli_sanctions;
create trigger kapli_mod_admin_mute_guard
  before update of revoked_at on public.kapli_sanctions
  for each row execute function public.kapli_mod_admin_mute_guard();

revoke all on function public.kapli_mod_admin_mute_guard() from public, anon, authenticated;

commit;
