-- Карточка SQL
-- Название: Таблицы промокодов для теста
-- Тема: Кошелёк и предметы
-- Что делает: Создаёт в тестовой базе пустые таблицы промокодов. Самих кодов в файле нет.
-- Где используется: Нужны файлу 12 (кошелёк), иначе он в тестовой базе не запустится.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Только для тестовой базы, запускать перед файлом 12. В основной эти таблицы уже есть.
-- По записи: тестовая нет, основная своё

-- Kapli-3D TEST. The promo tables of the main base (a part of file 09), empty. Can be run again.
begin;

create table if not exists public.kapli_secret (k text primary key, v text not null);
insert into public.kapli_secret (k, v) values ('promo_salt', gen_random_uuid()::text) on conflict do nothing;
alter table public.kapli_secret enable row level security;
revoke all on table public.kapli_secret from anon, authenticated;

create table if not exists public.kapli_promo (
  id         text primary key,                                  -- c_duo26, beta, …
  kind       text not null check (kind in ('coins', 'badge')),
  coins      integer not null default 0 check (coins between 0 and 100000),
  badge      text check (badge in ('creator', 'beta', 'vet')),
  expires_at timestamptz,
  active     boolean not null default true
);
create table if not exists public.kapli_promo_codes (
  code_hash text primary key,                                   -- sha256(salt + the normalized code)
  promo_id  text not null references public.kapli_promo(id) on delete cascade
);
create table if not exists public.kapli_promo_uses (
  user_id  uuid not null references auth.users(id) on delete cascade,
  promo_id text not null references public.kapli_promo(id) on delete cascade,
  used_at  timestamptz not null default now(),
  primary key (user_id, promo_id)
);
alter table public.kapli_promo enable row level security;
alter table public.kapli_promo_codes enable row level security;
alter table public.kapli_promo_uses enable row level security;
revoke all on table public.kapli_promo, public.kapli_promo_codes, public.kapli_promo_uses from anon, authenticated;

-- one way to write a code: upper case, no spaces, Latin look-alikes as Cyrillic (ДУО26 typed in Latin still works)
create or replace function public.kapli_promo_hash(p_code text)
returns text language sql stable security definer set search_path = '' as $$
  select encode(sha256(convert_to((select v from public.kapli_secret where k = 'promo_salt')
    || translate(upper(regexp_replace(coalesce(p_code, ''), '\s+', '', 'g')), 'ABEKMHOPCTXY', 'АВЕКМНОРСТХУ'), 'UTF8')), 'hex');
$$;
revoke all on function public.kapli_promo_hash(text) from public, anon, authenticated;

commit;

-- the check: must be true
select to_regclass('public.kapli_promo') is not null
   and to_regclass('public.kapli_promo_codes') is not null
   and to_regclass('public.kapli_promo_uses') is not null
   and to_regprocedure('public.kapli_promo_hash(text)') is not null as ok;
