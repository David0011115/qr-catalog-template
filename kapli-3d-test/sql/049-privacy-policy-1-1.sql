-- Карточка SQL
-- Название: Новая политика 1.1
-- Тема: Защита и уборка
-- Что делает: Просит каждого игрока один раз принять новую политику.
-- Где используется: Пока не примет, облако и онлайн ждут.
-- Повтор: безопасен
-- Обратим: частично, согласия игроков останутся
-- Важно: Политика 1.1 уже в игре. Адрес политики теперь основной игры, в тестовой файл уже запущен.
-- По записи: тестовая да, основная нет

-- Kapli-3D: the privacy policy 1.1. After this every signed-in player is asked to accept it once; until then cloud saving and online play wait.
-- Run only when the game with the policy 1.1 is on the site. Earlier acceptances of 1.0 stay in the table. Can be run again.
begin;

create or replace function public.kapli_has_privacy_consent()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.kapli_privacy_consents c where c.user_id = auth.uid() and c.policy_version = '1.1');
$$;

create or replace function public.kapli_accept_privacy_policy()
returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare v_at timestamptz;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  insert into public.kapli_privacy_consents(user_id, policy_version, policy_url, consent_text)
  values (auth.uid(), '1.1', 'https://david0011115.github.io/qr-catalog-template/kapli-3d/privacy.html',
          'Я ознакомился(ась) и согласен(на) с Политикой конфиденциальности игры «Капли 3D» (версия 1.1).')
  on conflict (user_id, policy_version) do nothing;
  select c.accepted_at into v_at from public.kapli_privacy_consents c where c.user_id = auth.uid() and c.policy_version = '1.1';
  return v_at;
end;
$$;

revoke all on function public.kapli_has_privacy_consent(), public.kapli_accept_privacy_policy() from public, anon;
grant execute on function public.kapli_has_privacy_consent(), public.kapli_accept_privacy_policy() to authenticated;

commit;

-- must be: true, true
select pg_get_functiondef('public.kapli_accept_privacy_policy()'::regprocedure) like '%template/kapli-3d/privacy.html%' as "адрес основной игры",
  pg_get_functiondef('public.kapli_has_privacy_consent()'::regprocedure) like '%1.1%' as "политика 1.1";
