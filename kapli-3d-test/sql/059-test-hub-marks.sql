-- Карточка SQL
-- Название: Общие отметки HUGIN ID
-- Тема: Модерация: сотрудники
-- Что делает: Хранит отметки владельца из HUGIN ID, чтобы они были одни и те же на телефоне и на компьютере.
-- Где используется: HUGIN ID, «Настройки» → «Общие отметки». Игры и панель этим не пользуются.
-- Повтор: безопасен
-- Обратим: да, отметки останутся на устройствах
-- Важно: Только для тестовой базы. Нужен файл 001. Если базу очистят, запусти файл снова: отметки вернутся с устройств.
-- По записи: тестовая нет, основная нет

-- Kapli-3D TEST. One row for one administrator. The base only carries the marks from one device to another: every device keeps all of them,
-- so an empty base takes nothing away. Can be run again.
begin;

create table if not exists public.kapli_hub_marks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rev bigint not null default 1,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  devices jsonb not null default '{}'::jsonb check (jsonb_typeof(devices) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.kapli_hub_marks enable row level security;
revoke all on table public.kapli_hub_marks from public, anon, authenticated;

-- his own marks and nobody else's; rev 0: there is nothing yet
create or replace function public.kapli_hub_marks_read() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  return coalesce((select jsonb_build_object('rev', m.rev, 'data', m.data, 'devices', m.devices) from public.kapli_hub_marks m where m.user_id = auth.uid()),
    jsonb_build_object('rev', 0, 'data', '{}'::jsonb, 'devices', '{}'::jsonb));
end; $$;

-- p_rev: what the device has read. Someone wrote meanwhile: nothing is saved, ok is false, the device reads again and puts both together
create or replace function public.kapli_hub_marks_save(p_rev bigint, p_data jsonb, p_device text, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid(); v_rev bigint; v_dev jsonb;
begin
  if v_me is null or not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  if p_rev is null or p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 1000000
    or coalesce(p_device, '') !~ '^[a-z0-9]{6,24}$' or char_length(coalesce(p_name, '')) not between 1 and 24 then raise exception 'Bad request'; end if;
  v_dev := jsonb_build_object(p_device, jsonb_build_object('n', p_name, 'at', (extract(epoch from now()) * 1000)::bigint));
  if p_rev = 0 then
    insert into public.kapli_hub_marks as m (user_id, data, devices) values (v_me, p_data, v_dev) on conflict (user_id) do nothing returning m.rev into v_rev;
  else
    update public.kapli_hub_marks m set rev = m.rev + 1, data = p_data, updated_at = now(),
      -- the ten devices seen last: a browser that was cleaned comes as a new one
      devices = (select jsonb_object_agg(d.key, d.value) from (select e.key, e.value from jsonb_each(m.devices || v_dev) e order by (e.value ->> 'at')::bigint desc limit 10) d)
    where m.user_id = v_me and m.rev = p_rev returning m.rev into v_rev;
  end if;
  return jsonb_build_object('ok', v_rev is not null, 'rev', coalesce(v_rev, 0));
end; $$;

-- a question to the base that shows nothing: asked every day, so that a free base does not fall asleep
create or replace function public.kapli_hub_awake() returns boolean
language sql stable security definer set search_path = '' as $$ select count(*) >= 0 from public.kapli_hub_marks; $$;

revoke all on function public.kapli_hub_marks_read(), public.kapli_hub_marks_save(bigint, jsonb, text, text), public.kapli_hub_awake() from public, anon, authenticated;
grant execute on function public.kapli_hub_marks_read(), public.kapli_hub_marks_save(bigint, jsonb, text, text) to authenticated;
grant execute on function public.kapli_hub_awake() to anon, authenticated;

commit;
notify pgrst, 'reload schema';

-- the check: must be true
select to_regclass('public.kapli_hub_marks') is not null and to_regprocedure('public.kapli_hub_marks_read()') is not null
  and to_regprocedure('public.kapli_hub_marks_save(bigint,jsonb,text,text)') is not null and to_regprocedure('public.kapli_hub_awake()') is not null
  and not has_table_privilege('authenticated', 'public.kapli_hub_marks', 'select') and not has_function_privilege('anon', 'public.kapli_hub_marks_read()', 'execute') as ok;
