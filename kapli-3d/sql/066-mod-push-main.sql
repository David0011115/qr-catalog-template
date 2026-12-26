-- Карточка SQL
-- Название: Модерация: уведомления
-- Тема: Модерация: сотрудники
-- Что делает: Готовит базу сообщать сотрудникам на телефон о новом деле.
-- Где используется: Панель модерации, когда она закрыта.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Отправлять начнёт, когда поставим функцию mod-push на основной сервер. До этого ничего не ломает. Сначала 063. Повтор безопасен.
-- По записи: тестовая нет, основная нет

-- ОСНОВНАЯ БАЗА, адрес начинается на kprk. В тестовой не запускать: там всё это уже есть.
begin;

create extension if not exists pg_net;

create table if not exists public.kapli_push_config (
  id integer primary key check (id = 1),
  url text not null,
  secret text not null,
  public_key text,
  private_key jsonb,
  last_staff_at timestamptz not null default 'epoch'
);
insert into public.kapli_push_config(id, url, secret)
values (1, 'https://kprkslsptcnxajdllwje.supabase.co/functions/v1/mod-push', gen_random_uuid()::text || gen_random_uuid()::text)
on conflict (id) do nothing;

create table if not exists public.kapli_push_devices (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.kapli_push_config enable row level security;
alter table public.kapli_push_devices enable row level security;
revoke all on public.kapli_push_config, public.kapli_push_devices from public, anon, authenticated;
grant select, update on public.kapli_push_config to service_role;
grant select, delete on public.kapli_push_devices to service_role;

-- only the push services of the browsers: the sender must not be pointed at any other address
create or replace function public.kapli_mod_push_subscribe(p_endpoint text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.kapli_mod_is_moderator() then raise exception 'staff_only' using errcode = 'P0001'; end if;
  if p_endpoint is null or char_length(p_endpoint) > 1000 or p_endpoint !~
     '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/[^[:space:]]+$' then
    raise exception 'invalid_endpoint' using errcode = 'P0001';
  end if;
  insert into public.kapli_push_devices(endpoint, user_id) values (p_endpoint, auth.uid())
  on conflict (endpoint) do update set user_id = excluded.user_id;
  delete from public.kapli_push_devices d where d.user_id = auth.uid() and d.endpoint not in
    (select k.endpoint from public.kapli_push_devices k where k.user_id = auth.uid() order by k.created_at desc limit 5);
  return true;
end;
$$;

-- whoever holds the address of a phone may switch it off
create or replace function public.kapli_mod_push_unsubscribe(p_endpoint text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'staff_only' using errcode = 'P0001'; end if;
  delete from public.kapli_push_devices d where d.endpoint = p_endpoint and d.user_id = auth.uid();
  return found;
end;
$$;

-- phones to send to, for the sender only; a person who has left the staff gets nothing
create or replace function public.kapli_push_targets(p_audience text, p_user_id uuid default null)
returns table (endpoint text)
language sql stable security definer set search_path = ''
as $$
  select d.endpoint from public.kapli_push_devices d
   where (exists (select 1 from public.kapli_admins a where a.user_id = d.user_id)
          or (p_audience <> 'admin' and exists (select 1 from public.kapli_moderators m where m.user_id = d.user_id)))
     and (p_user_id is null or d.user_id = p_user_id)
   limit 200;
$$;

-- a failure here must never stop a complaint
create or replace function public.kapli_push_notify()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare c record;
begin
  begin
    if exists (select 1 from public.kapli_push_devices) then
      select url, secret into c from public.kapli_push_config where id = 1;
      perform net.http_post(url := c.url, body := jsonb_build_object('audience', tg_argv[0]),
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-kapli-secret', c.secret));
    end if;
  exception when others then
    raise warning 'kapli_push_notify: %', sqlerrm;
  end;
  return null;
end;
$$;

drop trigger if exists kapli_push_new_case on public.kapli_moderation_queue;
create trigger kapli_push_new_case after insert on public.kapli_moderation_queue
  for each row when (new.status = 'pending') execute function public.kapli_push_notify('staff');
drop trigger if exists kapli_push_new_appeal on public.kapli_moderation_appeals;
create trigger kapli_push_new_appeal after insert on public.kapli_moderation_appeals
  for each row when (new.status = 'pending') execute function public.kapli_push_notify('staff');
drop trigger if exists kapli_push_new_event on public.kapli_suspicious_events;
create trigger kapli_push_new_event after insert on public.kapli_suspicious_events
  for each row when (new.review_status = 'new') execute function public.kapli_push_notify('admin');
drop trigger if exists kapli_push_handed_case on public.kapli_moderation_queue;
create trigger kapli_push_handed_case after update of for_admin on public.kapli_moderation_queue
  for each row when (new.for_admin and not old.for_admin) execute function public.kapli_push_notify('admin');
drop trigger if exists kapli_push_handed_appeal on public.kapli_moderation_appeals;
create trigger kapli_push_handed_appeal after update of for_admin on public.kapli_moderation_appeals
  for each row when (new.for_admin and not old.for_admin) execute function public.kapli_push_notify('admin');

revoke all on function public.kapli_mod_push_subscribe(text), public.kapli_mod_push_unsubscribe(text), public.kapli_push_targets(text,uuid), public.kapli_push_notify() from public, anon, authenticated;
grant execute on function public.kapli_mod_push_subscribe(text), public.kapli_mod_push_unsubscribe(text) to authenticated;
grant execute on function public.kapli_push_targets(text,uuid) to service_role;

commit;

-- must be: 5, true
select (select count(*) from pg_trigger t where not t.tgisinternal and t.tgname like 'kapli_push_%') as "сигналов",
  not has_table_privilege('authenticated', 'public.kapli_push_config', 'select') and not has_table_privilege('anon', 'public.kapli_push_config', 'select') as "настройки скрыты";
