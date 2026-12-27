-- Карточка SQL
-- Название: Общение с 14 лет
-- Тема: Игроки и общение
-- Что делает: Запоминает, открыто ли игроку общение. Младше 14 чат, личные сообщения и заявки в друзья закрыты.
-- Где используется: Вопрос «Тебе уже есть 14 лет?» в игре и кнопка «Открыть общение» в обращении в панели.
-- Повтор: безопасен
-- Обратим: частично, ответы игроков останутся
-- Важно: Сначала файл 052. Кто ещё не ответил, пишет как раньше: игра спросит при первом открытии чата.
-- По записи: тестовая да, основная нет

-- Kapli-3D, one file for both bases. Only «is talking open» is kept: no age and no date of birth.
-- The first answer stays. Only the administrator changes it, from a request to the support. Nothing of the older functions is replaced: the check stands on the tables. Can be run again.
begin;

create table if not exists public.kapli_age (
  user_id uuid primary key references auth.users(id) on delete cascade,
  open boolean not null,
  set_at timestamptz not null default now()
);
alter table public.kapli_age enable row level security;
revoke all on table public.kapli_age from public, anon, authenticated;

create or replace function public.kapli_age_closed(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.kapli_age a where a.user_id = p_user and not a.open); $$;

-- null: not asked yet
create or replace function public.kapli_age_mine() returns boolean
language sql stable security definer set search_path = '' as $$
  select a.open from public.kapli_age a where a.user_id = auth.uid(); $$;

create or replace function public.kapli_age_answer(p_open boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if p_open is null then raise exception 'Bad request'; end if;
  insert into public.kapli_age (user_id, open) values (auth.uid(), p_open) on conflict (user_id) do nothing;
  return (select a.open from public.kapli_age a where a.user_id = auth.uid());
end; $$;

create or replace function public.kapli_age_chat_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if public.kapli_age_closed(auth.uid()) then raise exception 'age_closed' using errcode = 'P0001'; end if;
  return new;
end; $$;
drop trigger if exists kapli_age_chat on public.kapli_chat;
create trigger kapli_age_chat before insert on public.kapli_chat for each row execute function public.kapli_age_chat_guard();

-- the other side hears only «peer_closed»: nobody is told the age of a player
create or replace function public.kapli_age_dm_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if public.kapli_age_closed(new.sender) then raise exception 'age_closed' using errcode = 'P0001'; end if;
  if public.kapli_age_closed(new.recipient) then raise exception 'peer_closed' using errcode = 'P0001'; end if;
  return new;
end; $$;
drop trigger if exists kapli_age_dm on public.kapli_dm;
create trigger kapli_age_dm before insert on public.kapli_dm for each row execute function public.kapli_age_dm_guard();

create or replace function public.kapli_age_friend_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); other uuid := case when new.user_a = auth.uid() then new.user_b else new.user_a end;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then return new; end if;
  if public.kapli_age_closed(me) then raise exception 'age_closed' using errcode = 'P0001'; end if;
  if public.kapli_age_closed(other) then raise exception 'peer_closed' using errcode = 'P0001'; end if;
  return new;
end; $$;
drop trigger if exists kapli_age_friend on public.kapli_friends;
create trigger kapli_age_friend before insert or update on public.kapli_friends for each row execute function public.kapli_age_friend_guard();

-- for the administrator, from a request to the support: {signed, open (null: not asked)}
create or replace function public.kapli_age_admin_state(p_id bigint) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_to uuid;
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  select r.user_id into v_to from public.kapli_support_requests r where r.id = p_id;
  return jsonb_build_object('signed', v_to is not null, 'open', (select a.open from public.kapli_age a where a.user_id = v_to));
end; $$;

create or replace function public.kapli_age_admin_set(p_id bigint, p_open boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_to uuid;
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  select r.user_id into v_to from public.kapli_support_requests r where r.id = p_id;
  if v_to is null or p_open is null then return false; end if;
  insert into public.kapli_age as t (user_id, open) values (v_to, p_open) on conflict (user_id) do update set open = excluded.open, set_at = now();
  insert into public.kapli_moderation_actions (action, actor_user_id, actor_role, target_user_id, reason)
    values (case when p_open then 'talk_opened' else 'talk_closed' end, auth.uid(), 'admin', v_to, 'обращение №' || p_id);
  return true;
end; $$;

revoke all on function public.kapli_age_closed(uuid), public.kapli_age_chat_guard(), public.kapli_age_dm_guard(), public.kapli_age_friend_guard() from public, anon, authenticated;
revoke all on function public.kapli_age_mine(), public.kapli_age_answer(boolean), public.kapli_age_admin_state(bigint), public.kapli_age_admin_set(bigint, boolean) from public, anon;
grant execute on function public.kapli_age_mine(), public.kapli_age_answer(boolean), public.kapli_age_admin_state(bigint), public.kapli_age_admin_set(bigint, boolean) to authenticated;

commit;

-- must be: true
select to_regprocedure('public.kapli_age_mine()') is not null as "общение с 14 лет";
