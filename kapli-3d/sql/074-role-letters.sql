-- Карточка SQL
-- Название: Письма о роли в игре
-- Тема: Модерация: сотрудники
-- Что делает: Игра сама пишет человеку от имени «Куратора команды»: «Ты назначен», когда он принял обязанности, «Ты снят с роли» с пунктом и причиной, «Ты ушёл с роли», если он ушёл сам.
-- Где используется: Игра: окно при входе и вкладка «Системные» в чате. Письмо видит только тот, кому оно написано.
-- Повтор: безопасен
-- Обратим: да
-- Нужны до: 072, 073
-- Важно: Только добавляет новое, старых функций не меняет. Письма хранятся 90 дней. Тем, кто получил роль до запуска файла, письмо задним числом не приходит.
-- По записи: тестовая нет, основная нет

-- One file for both bases: first the test one, then the main one. Can be run again.
begin;

create table if not exists public.kapli_role_letters (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('appoint','off','left')),
  role text not null default 'tester' check (role in ('tester')),
  point text not null default '' check (char_length(point) <= 20),
  why text not null default '' check (char_length(why) <= 500),
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
create index if not exists kapli_role_letters_user_idx on public.kapli_role_letters (user_id, id desc);
create index if not exists kapli_role_letters_time_idx on public.kapli_role_letters (created_at);
alter table public.kapli_role_letters enable row level security;
revoke all on table public.kapli_role_letters from public, anon, authenticated;

-- the letter is written by the change of the role itself, so it cannot be forgotten and cannot be sent by hand.
-- who was called but has never accepted the duties had no role: neither «назначен» nor «снят» is written to him
create or replace function public.kapli_role_letter_write() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.accepted_at is null and new.accepted_at is not null and new.ended_at is null then
    insert into public.kapli_role_letters (user_id, kind) values (new.user_id, 'appoint');
  elsif old.ended_at is null and new.ended_at is not null and old.accepted_at is not null and new.ended_how in ('off','left') then
    insert into public.kapli_role_letters (user_id, kind, point, why) values (new.user_id, new.ended_how, new.ended_point, new.ended_why);
  end if;
  return null;
end; $$;
drop trigger if exists kapli_role_letter_write on public.kapli_testers;
create trigger kapli_role_letter_write after update of accepted_at, ended_at on public.kapli_testers for each row execute function public.kapli_role_letter_write();

-- the player: only the own letters, the newest first
create or replace function public.kapli_role_letters() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'kind', l.kind, 'role', l.role, 'point', l.point, 'why', l.why, 'at', l.created_at, 'fresh', l.seen_at is null) order by l.id desc), '[]'::jsonb)
  from (select * from public.kapli_role_letters x where x.user_id = auth.uid() and x.created_at > now() - interval '90 days' order by x.id desc limit 10) l;
$$;
-- read up to this letter: an older one does not open by itself after a newer one
create or replace function public.kapli_role_letter_seen(p_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.kapli_role_letters set seen_at = now() where user_id = auth.uid() and id <= p_id and seen_at is null;
  return found;
end; $$;

create or replace function public.kapli_role_letters_clean() returns void
language sql security definer set search_path = '' as $$
  delete from public.kapli_role_letters where created_at < now() - interval '90 days';
$$;
revoke all on function public.kapli_role_letter_write(), public.kapli_role_letters_clean() from public, anon, authenticated;
revoke all on function public.kapli_role_letters(), public.kapli_role_letter_seen(bigint) from public, anon;
grant execute on function public.kapli_role_letters(), public.kapli_role_letter_seen(bigint) to authenticated;
do $cron$ begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('kapli-role-letters', '50 22 * * *', 'select public.kapli_role_letters_clean()');
  end if;
end $cron$;

commit;

-- must be: true
select to_regprocedure('public.kapli_role_letters()') is not null and exists (select 1 from pg_trigger where tgname = 'kapli_role_letter_write') as "письма о роли";
