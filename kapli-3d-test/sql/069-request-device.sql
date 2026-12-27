-- Карточка SQL
-- Название: Заявка о пароле: телефон или компьютер
-- Тема: Защита и уборка
-- Что делает: Добавляет к заявке «Забыл пароль» вид устройства, с которого её отправили: телефон, планшет или компьютер.
-- Где используется: Строка «Устройство» в заявке, в панели. Видна только администратору.
-- Повтор: безопасен
-- Обратим: да
-- Важно: Сначала 051. Заменяет список заявок для панели из 051, поэтому 051 после него не запускать. У старых заявок вид устройства останется неизвестным.
-- По записи: тестовая нет, основная нет

-- For both bases. The game says the kind of the device by a separate call after the request is sent: without this file the request works as before.
begin;
alter table public.kapli_account_requests add column if not exists device text;
alter table public.kapli_account_requests drop constraint if exists kapli_account_requests_device_check;
alter table public.kapli_account_requests add constraint kapli_account_requests_device_check check (device in ('phone','tablet','pc'));

-- only with the key of the request, only once and only while it is open
create or replace function public.kapli_recover_from(p_key text, p_device text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_device is null or p_device not in ('phone','tablet','pc') then return false; end if;
  update public.kapli_account_requests set device = p_device where key_print = public.kapli_recover_print(p_key) and closed_at is null and device is null;
  return found;
end; $$;

create or replace function public.kapli_recover_admin_list(p_closed boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  perform public.kapli_recover_clean();
  return coalesce((select jsonb_agg(x.j order by x.id desc) from (
    select r.id, jsonb_build_object('id', r.id, 'nick', r.nick, 'mail', r.mail, 'telegram', r.telegram, 'status', r.status, 'until', r.approved_until,
      'mail_ok', r.user_id is not null, 'nick_ok', r.nick_ok, 'device_ok', r.device_ok, 'device', r.device, 'word_ok', r.word_ok, 'word_tries', r.word_tries,
      'word_set_at', (select w.set_at from public.kapli_account_words w where w.user_id = r.user_id),
      'devices', (select count(*) from public.kapli_devices d where d.user_id = r.user_id),
      'owner_says', r.owner_says, 'assigned_to', r.assigned_to, 'assigned_nick', (select p.nickname from public.player_profiles p where p.user_id = r.assigned_to), 'created_at', r.created_at, 'updated_at', r.updated_at, 'closed_at', r.closed_at,
      'asked_before', (select count(*) from public.kapli_account_requests b where b.id < r.id and b.mail = r.mail),
      'messages', (select jsonb_agg(jsonb_build_object('by', m.author, 'code', m.code, 'text', m.body, 'who', m.who, 'at', m.created_at) order by m.id)
        from public.kapli_account_messages m where m.request_id = r.id)) j
    from public.kapli_account_requests r where (r.closed_at is not null) = coalesce(p_closed, false) order by r.id desc limit 100) x), '[]'::jsonb);
end; $$;

revoke all on function public.kapli_recover_from(text, text) from public;
grant execute on function public.kapli_recover_from(text, text) to anon, authenticated;
revoke all on function public.kapli_recover_admin_list(boolean) from public, anon;
grant execute on function public.kapli_recover_admin_list(boolean) to authenticated;
commit;

-- must be: true
select to_regprocedure('public.kapli_recover_from(text,text)') is not null and position('r.device,' in pg_get_functiondef('public.kapli_recover_admin_list(boolean)'::regprocedure)) > 0 as "вид устройства в заявке";
