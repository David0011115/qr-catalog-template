-- Карточка SQL
-- Название: Метка телефона
-- Тема: Защита и уборка
-- Что делает: Запоминает случайную метку телефона, с которого входили в аккаунт.
-- Где используется: Поможет узнать хозяина, если он забыл пароль.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Начнёт запоминать только после принятия политики 1.1, поэтому сначала файл 049.
-- По записи: тестовая да, основная нет

-- Kapli-3D TEST: a random mark of the device, see the privacy policy 1.1.
-- Only a fingerprint is kept, different for every account. Nothing is kept until the player accepts the policy 1.1.
-- Goes away with the account, or half a year after the last visit. Can be run again.
begin;

create table if not exists public.kapli_devices (
  user_id uuid not null references auth.users(id) on delete cascade,
  mark text not null,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  primary key (user_id, mark)
);
create index if not exists kapli_devices_last_idx on public.kapli_devices (last_at);
alter table public.kapli_devices enable row level security;
revoke all on table public.kapli_devices from public, anon, authenticated;

create or replace function public.kapli_device_seen(p_mark text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_mark text;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if p_mark is null or p_mark !~ '^[0-9a-f]{64}$' then raise exception 'Bad mark'; end if;
  if not exists (select 1 from public.kapli_privacy_consents c where c.user_id = v_uid and c.policy_version = '1.1') then return false; end if;
  v_mark := encode(sha256(convert_to(v_uid::text || ':' || p_mark, 'UTF8')), 'hex');
  insert into public.kapli_devices as d (user_id, mark) values (v_uid, v_mark)
    on conflict (user_id, mark) do update set last_at = now();
  -- the five latest devices of a player, nothing older than half a year. A browser keeps the mark for every address apart, so one phone on two sites counts as two
  delete from public.kapli_devices d where d.user_id = v_uid and d.mark not in
    (select x.mark from public.kapli_devices x where x.user_id = v_uid order by x.last_at desc, (x.mark = v_mark) desc limit 5);
  delete from public.kapli_devices d where d.last_at < now() - interval '180 days';
  return true;
end;
$$;

revoke all on function public.kapli_device_seen(text) from public, anon;
grant execute on function public.kapli_device_seen(text) to authenticated;

commit;

-- must be: true
select to_regprocedure('public.kapli_device_seen(text)') is not null as "метка телефона";
