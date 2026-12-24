-- Карточка SQL
-- Название: Передача дел
-- Тема: Модерация: сотрудники
-- Что делает: Дело можно отдать администратору или вернуть в новые.
-- Где используется: Кнопки в карточке дела.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- Kapli-3D TEST: give a case to an administrator or put it back among the new ones.
-- Needs 036. Does not replace any function of 036 or 038, so their order does not matter. Can be run again.
begin;

alter table public.kapli_moderation_queue
  add column if not exists for_admin boolean not null default false,
  add column if not exists handed_by uuid references auth.users(id) on delete set null,
  add column if not exists handed_at timestamptz,
  add column if not exists handed_note text not null default '';
alter table public.kapli_moderation_appeals
  add column if not exists for_admin boolean not null default false,
  add column if not exists handed_by uuid references auth.users(id) on delete set null,
  add column if not exists handed_at timestamptz,
  add column if not exists handed_note text not null default '';

-- a case given to an administrator is closed to moderators whatever function they call
create or replace function public.kapli_mod_admin_case_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.for_admin and auth.uid() is not null and not public.kapli_mod_is_admin()
     and (new.status is distinct from old.status or new.assigned_to is distinct from old.assigned_to
          or new.for_admin is distinct from old.for_admin) then
    raise exception 'admin_case' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists kapli_mod_admin_case_guard on public.kapli_moderation_queue;
create trigger kapli_mod_admin_case_guard before update of status, assigned_to, for_admin on public.kapli_moderation_queue
  for each row execute function public.kapli_mod_admin_case_guard();
drop trigger if exists kapli_mod_admin_case_guard on public.kapli_moderation_appeals;
create trigger kapli_mod_admin_case_guard before update of status, assigned_to, for_admin on public.kapli_moderation_appeals
  for each row execute function public.kapli_mod_admin_case_guard();

-- the owner of a case lets it go; an administrator may also free a case a colleague has left
create or replace function public.kapli_mod_admin_release_case(p_kind text, p_id bigint, p_to_admin boolean default false, p_note text default '')
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean text := left(btrim(coalesce(p_note, '')), 500);
  to_admin boolean := coalesce(p_to_admin, false);
  adm boolean := public.kapli_mod_is_admin();
  n integer;
begin
  if not public.kapli_mod_is_moderator() then raise exception 'staff_only' using errcode = 'P0001'; end if;
  if p_kind is null or p_kind not in ('queue','appeal') then raise exception 'invalid_case' using errcode = 'P0001'; end if;
  if to_admin and char_length(clean) < 3 then raise exception 'reason_required' using errcode = 'P0001'; end if;
  if p_kind = 'queue' then
    update public.kapli_moderation_queue
       set status = 'pending', assigned_to = null, assigned_at = null, for_admin = to_admin,
           handed_by = auth.uid(), handed_at = now(), handed_note = clean
     where id = p_id and status = 'in_review' and (assigned_to = auth.uid() or adm);
  else
    update public.kapli_moderation_appeals
       set status = 'pending', assigned_to = null, assigned_at = null, for_admin = to_admin,
           handed_by = auth.uid(), handed_at = now(), handed_note = clean
     where id = p_id and status = 'in_review' and (assigned_to = auth.uid() or adm);
  end if;
  get diagnostics n = row_count;
  return n = 1;
end;
$$;

-- marks of the open cases; the panel adds them to its lists
create or replace function public.kapli_mod_admin_handovers()
returns table (kind text, id bigint, for_admin boolean, note text, by_nickname text, at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.kapli_mod_is_moderator() then raise exception 'staff_only' using errcode = 'P0001'; end if;
  return query
    select x.kind, x.id, x.for_admin, x.handed_note, p.nickname, x.handed_at from (
      select 'queue'::text as kind, q.id, q.for_admin, q.handed_note, q.handed_by, q.handed_at
        from public.kapli_moderation_queue q where q.handed_at is not null and q.status in ('pending','in_review')
      union all
      select 'appeal', a.id, a.for_admin, a.handed_note, a.handed_by, a.handed_at
        from public.kapli_moderation_appeals a where a.handed_at is not null and a.status in ('pending','in_review')
    ) x left join public.player_profiles p on p.user_id = x.handed_by;
end;
$$;

revoke all on function public.kapli_mod_admin_case_guard(), public.kapli_mod_admin_release_case(text,bigint,boolean,text), public.kapli_mod_admin_handovers() from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_release_case(text,bigint,boolean,text), public.kapli_mod_admin_handovers() to authenticated;

commit;
