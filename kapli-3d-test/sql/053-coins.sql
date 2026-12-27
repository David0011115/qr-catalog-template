-- Карточка SQL
-- Название: Компенсация монетами
-- Тема: Кошелёк и предметы
-- Что делает: Администратор выдаёт монеты за ошибку игры или ошибочное наказание, игрок забирает их один раз.
-- Где используется: Кнопка «Выдать монеты» в панели и окно «Компенсация» в тестовой игре.
-- Повтор: безопасен
-- Обратим: да, но невыданное игрокам пропадёт
-- Важно: Сначала файл 052. Без доказательства на сервере выдать нельзя. Каждая выдача пишется в журнал панели.
-- По записи: тестовая да, основная нет

-- Kapli-3D TEST. The proof comes first: at the end of a round the game writes «a reward is due», after the reward is saved «paid».
-- A record that was never paid and came before the request is the proof; for a sanction it is the accepted appeal and the lifted sanction.
-- Coins for a technical error or for a sanction lifted as a mistake. Only the administrator gives, by hand,
-- once for a request or an appeal, normally not more often than once in 7 days to a player. Can be run again.
begin;

create table if not exists public.kapli_round_rewards (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{4,40}$'),
  mode text not null default '' check (mode ~ '^[a-z0-9_]{0,24}$'),
  at timestamptz not null,               -- the end of the round by the phone's clock
  coins integer,                         -- null: the coins did not come
  paid boolean not null default false,   -- everything of the round is saved
  received_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists kapli_round_rewards_time_idx on public.kapli_round_rewards (user_id, received_at);
alter table public.kapli_round_rewards enable row level security;
revoke all on table public.kapli_round_rewards from public, anon, authenticated;

create table if not exists public.kapli_coin_grants (
  id bigint generated always as identity primary key,
  recipient uuid not null references auth.users(id) on delete cascade,
  amount integer not null check (amount in (300, 500, 1000)),
  cause text not null check (cause in ('error','sanction')),
  support_id bigint unique references public.kapli_support_requests(id) on delete set null,
  appeal_id bigint unique,
  reward_id text,                         -- the unpaid round this grant is for, used once
  again boolean not null default false,   -- given on purpose within the 7 days
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  claim_token text,
  unique (recipient, reward_id)
);
create index if not exists kapli_coin_grants_recipient_idx on public.kapli_coin_grants (recipient, created_at);
alter table public.kapli_coin_grants enable row level security;
revoke all on table public.kapli_coin_grants from public, anon, authenticated;

-- whom the coins would go to: a signed-in author of a request, or the author of an accepted appeal
create or replace function public.kapli_coins_target(p_kind text, p_id bigint) returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_kind = 'support' then return (select r.user_id from public.kapli_support_requests r where r.id = p_id); end if;
  if p_kind = 'appeal' then return (select a.user_id from public.kapli_moderation_appeals a join public.kapli_sanctions s on s.id = a.sanction_id
    where a.id = p_id and a.status = 'accepted' and s.user_id = a.user_id and s.revoked_at is not null); end if;
  raise exception 'invalid_kind' using errcode = 'P0001';
end; $$;

-- the oldest unpaid round the server knew about before the request (14 days), not used for another grant.
-- With the wallet (file 12): if the coins of a round came at that very time, it is not a proof
create or replace function public.kapli_coins_proof(p_id bigint) returns public.kapli_round_rewards
language plpgsql stable security definer set search_path = '' as $$
declare r public.kapli_support_requests; w public.kapli_round_rewards; v_came boolean;
begin
  select * into r from public.kapli_support_requests x where x.id = p_id;
  if r.user_id is null then return null; end if;
  for w in select x.* from public.kapli_round_rewards x where x.user_id = r.user_id and not x.paid and x.received_at <= r.created_at
      and x.received_at > r.created_at - interval '14 days'
      and not exists (select 1 from public.kapli_coin_grants g where g.recipient = x.user_id and g.reward_id = x.id) order by x.at loop
    v_came := false;
    if w.coins is null and to_regclass('public.kapli_wallet_ops') is not null then
      execute 'select exists (select 1 from public.kapli_wallet_ops o where o.user_id = $1 and o.kind = ''earn'' and o.src = ''round'' and o.ok and o.at between $2 - interval ''1 minute'' and $2 + interval ''3 minutes''
          and not exists (select 1 from public.kapli_round_rewards b where b.user_id = $1 and b.id <> $3 and b.coins = o.amount and o.at between b.at - interval ''1 minute'' and b.at + interval ''3 minutes''))'
        into v_came using w.user_id, w.at, w.id;   -- the coins of another round played right after are not taken for these
    end if;
    if not v_came then return w; end if;
  end loop;
  return null;
end; $$;

-- ===== the administrator =====
create or replace function public.kapli_coins_admin_state(p_kind text, p_id bigint) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_to uuid; w public.kapli_round_rewards;
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  v_to := public.kapli_coins_target(p_kind, p_id);
  if p_kind = 'support' then w := public.kapli_coins_proof(p_id); end if;
  return jsonb_build_object('can', v_to is not null and (p_kind = 'appeal' or w.id is not null), 'signed', v_to is not null,
    'proof', case when w.id is not null then jsonb_build_object('at', w.at, 'mode', w.mode, 'coins', w.coins) end,
    'rounds', case when p_kind = 'support' then (select coalesce(jsonb_agg(jsonb_build_object('at', x.at, 'mode', x.mode, 'coins', x.coins, 'paid', x.paid) order by x.at desc), '[]'::jsonb)
      from (select * from public.kapli_round_rewards q where q.user_id = v_to order by q.at desc limit 5) x) end,
    'given', (select jsonb_build_object('amount', g.amount, 'at', g.created_at, 'claimed_at', g.claimed_at) from public.kapli_coin_grants g
      where case when p_kind = 'support' then g.support_id = p_id else g.appeal_id = p_id end),
    'last', (select max(g.created_at) from public.kapli_coin_grants g where g.recipient = v_to and g.created_at > now() - interval '7 days'));
end; $$;

-- ok, already (this case has its coins), soon (this player got coins within 7 days and p_again is not set), nobody, noproof (the server has no record of a lost reward)
create or replace function public.kapli_coins_admin_give(p_kind text, p_id bigint, p_amount integer, p_again boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare v_to uuid; v_soon boolean; w public.kapli_round_rewards;
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  if p_amount is null or p_amount not in (300, 500, 1000) then raise exception 'invalid_amount' using errcode = 'P0001'; end if;
  v_to := public.kapli_coins_target(p_kind, p_id);
  if v_to is null then return 'nobody'; end if;
  perform pg_advisory_xact_lock(hashtext('kapli_coins:' || v_to::text));
  if exists (select 1 from public.kapli_coin_grants g where case when p_kind = 'support' then g.support_id = p_id else g.appeal_id = p_id end) then return 'already'; end if;
  if p_kind = 'support' then w := public.kapli_coins_proof(p_id); if w.id is null then return 'noproof'; end if; end if;
  v_soon := exists (select 1 from public.kapli_coin_grants g where g.recipient = v_to and g.created_at > now() - interval '7 days');
  if v_soon and not coalesce(p_again, false) then return 'soon'; end if;
  insert into public.kapli_coin_grants (recipient, amount, cause, support_id, appeal_id, reward_id, again, created_by)
    values (v_to, p_amount, case when p_kind = 'support' then 'error' else 'sanction' end,
      case when p_kind = 'support' then p_id end, case when p_kind = 'appeal' then p_id end, w.id, v_soon, auth.uid());
  insert into public.kapli_moderation_actions (action, actor_user_id, actor_role, target_user_id, reason)
    values ('coins_given', auth.uid(), 'admin', v_to, p_amount || ' ◆, ' || case when p_kind = 'support' then 'ошибка игры, обращение №' else 'ошибочное наказание, апелляция №' end || p_id
      || case when v_soon then ', повторно за 7 дней' else '' end);
  if p_kind = 'support' then
    insert into public.kapli_support_messages (request_id, author, code, who) values (p_id, 'helper', 'coins', public.kapli_staff_name());
    update public.kapli_support_requests set status = case when status = 'closed' then 'closed' else 'replied' end, updated_at = now() where id = p_id;
  end if;
  return 'ok';
end; $$;

create or replace function public.kapli_coins_admin_stats(p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare t0 timestamptz := ((now() at time zone 'Asia/Almaty')::date - (greatest(1, least(coalesce(p_days, 7), 90)) - 1))::timestamp at time zone 'Asia/Almaty';
begin
  if not public.kapli_mod_is_admin() then raise exception 'admin_only' using errcode = 'P0001'; end if;
  return (select jsonb_build_object('count', count(*) filter (where g.created_at >= t0), 'sum', coalesce(sum(g.amount) filter (where g.created_at >= t0), 0),
    'waiting', count(*) filter (where g.claimed_at is null)) from public.kapli_coin_grants g);
end; $$;

-- ===== the player =====
-- rows: [{ id, m: the mode, at: ms, c: coins or null, ok }], up to 60 at a time, 600 a day. A paid row is never changed back
create or replace function public.kapli_round_rewards_log(p_rows jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); o jsonb; n integer := 0; v_day integer; v_at timestamptz;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then return 0; end if;
  perform pg_advisory_xact_lock(hashtext('kapli_rounds:' || me::text));
  select count(*) into v_day from public.kapli_round_rewards x where x.user_id = me and x.received_at > now() - interval '1 day';
  for o in select x from jsonb_array_elements(p_rows) t(x) limit 60 loop
    continue when coalesce(o ->> 'id', '') !~ '^[A-Za-z0-9_-]{4,40}$' or coalesce(o ->> 'm', '') !~ '^[a-z0-9_]{0,24}$' or coalesce(o ->> 'at', '') !~ '^[0-9]{12,14}$'
      or coalesce(o ->> 'c', '0') !~ '^[0-9]{1,8}$';
    v_at := least(greatest(to_timestamp((o ->> 'at')::bigint / 1000.0), now() - interval '14 days'), now());
    if not exists (select 1 from public.kapli_round_rewards x where x.user_id = me and x.id = o ->> 'id') then
      continue when v_day >= 600; v_day := v_day + 1;
    end if;
    insert into public.kapli_round_rewards as t (user_id, id, mode, at, coins, paid) values (me, o ->> 'id', coalesce(o ->> 'm', ''), v_at, (o ->> 'c')::integer, coalesce(o ->> 'ok', '') = 'true')
      on conflict (user_id, id) do update set coins = coalesce(t.coins, excluded.coins), paid = t.paid or excluded.paid;
    n := n + 1;
  end loop;
  return n;
end; $$;

-- the periods of the policy: a paid round 30 days, an unpaid one 90
create or replace function public.kapli_round_rewards_clean() returns void
language sql security definer set search_path = '' as $$
  delete from public.kapli_round_rewards x where x.received_at < now() - case when x.paid then interval '30 days' else interval '90 days' end; $$;

create or replace function public.kapli_coins_mine() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'amount', g.amount, 'cause', g.cause, 'at', g.created_at) order by g.id), '[]'::jsonb)
    from public.kapli_coin_grants g where g.recipient = auth.uid() and g.claimed_at is null; $$;

-- the coins of one grant, once. p_token is kept on the phone: if the answer was lost, the same token gets the same answer again
create or replace function public.kapli_coins_claim(p_id bigint, p_token text) returns integer
language plpgsql security definer set search_path = '' as $$
declare g public.kapli_coin_grants; me uuid := auth.uid(); v_wallet boolean := false;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then raise exception 'Bad token'; end if;
  select * into g from public.kapli_coin_grants x where x.id = p_id and x.recipient = me for update;
  if g.id is null then return 0; end if;
  if g.claimed_at is not null then return case when g.claim_token = p_token then g.amount else 0 end; end if;
  update public.kapli_coin_grants set claimed_at = now(), claim_token = p_token where id = g.id;
  -- the wallet (file 12) may be not there yet
  if to_regclass('public.kapli_wallet') is not null then
    execute 'with w as (update public.kapli_wallet set coins = coins + $2, updated_at = now() where user_id = $1 returning user_id)
      insert into public.kapli_wallet_ops (user_id, op, kind, amount, src) select w.user_id, $3, ''gift'', $2, ''compensation'' from w on conflict do nothing' using me, g.amount, 'grant:' || g.id;
  end if;
  return g.amount;
end; $$;

revoke all on function public.kapli_coins_target(text, bigint), public.kapli_coins_proof(bigint), public.kapli_round_rewards_clean() from public, anon, authenticated;
revoke all on function public.kapli_coins_admin_state(text, bigint), public.kapli_coins_admin_give(text, bigint, integer, boolean), public.kapli_coins_admin_stats(integer),
  public.kapli_coins_mine(), public.kapli_coins_claim(bigint, text), public.kapli_round_rewards_log(jsonb) from public, anon;
grant execute on function public.kapli_coins_admin_state(text, bigint), public.kapli_coins_admin_give(text, bigint, integer, boolean), public.kapli_coins_admin_stats(integer),
  public.kapli_coins_mine(), public.kapli_coins_claim(bigint, text), public.kapli_round_rewards_log(jsonb) to authenticated;

do $cron$ begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('kapli-rounds-cleanup', '40 22 * * *', 'select public.kapli_round_rewards_clean()');
  end if;
end $cron$;

commit;

-- must be: true
select to_regprocedure('public.kapli_coins_mine()') is not null as "компенсация";
