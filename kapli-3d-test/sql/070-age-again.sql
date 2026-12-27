-- Карточка SQL
-- Название: Общение с 14 лет: ответить ещё раз
-- Тема: Игроки и общение
-- Что делает: Игрок, у которого до 2027 года записался ответ «Ещё нет», может один раз исправить его сам. Если общение закрыл администратор, исправить нельзя.
-- Где используется: Окно «Тебе уже есть 14 лет?» у тех, кому общение закрылось по ошибке.
-- Повтор: безопасен
-- Обратим: частично, исправленные ответы останутся
-- Важно: Сначала 057. Уже работающих функций не заменяет. Без этого файла игра, как раньше, предлагает написать в поддержку.
-- По записи: тестовая нет, основная нет

-- For both bases. Before 2.10.6 a stray Enter answered «not yet» for the player. Such answers (given before 2027) can be put right once by the player; a talk closed by the administrator cannot.
begin;
alter table public.kapli_age add column if not exists again_at timestamptz;

create or replace function public.kapli_age_can_again() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.kapli_age a where a.user_id = auth.uid() and not a.open and a.again_at is null and a.set_at < '2027-01-01 00:00:00+05'
    and not exists (select 1 from public.kapli_moderation_actions m where m.target_user_id = a.user_id and m.action = 'talk_closed')); $$;

-- the player says «yes, 14 already»; the answer: is talking open now
create or replace function public.kapli_age_again() returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if public.kapli_age_can_again() then
    update public.kapli_age set open = true, again_at = now(), set_at = now() where user_id = auth.uid() and not open and again_at is null;
  end if;
  return coalesce((select a.open from public.kapli_age a where a.user_id = auth.uid()), false);
end; $$;

revoke all on function public.kapli_age_can_again(), public.kapli_age_again() from public, anon;
grant execute on function public.kapli_age_can_again(), public.kapli_age_again() to authenticated;
commit;

-- must be: true
select to_regprocedure('public.kapli_age_again()') is not null and to_regprocedure('public.kapli_age_can_again()') is not null as "ответить ещё раз";
