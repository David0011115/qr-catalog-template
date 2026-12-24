-- Карточка SQL
-- Название: Предметы игроков на сервере
-- Тема: Кошелёк и предметы
-- Что делает: Переносит купленные предметы на сервер, покупки проверяет он.
-- Где используется: Нужен разделу «Предметы на сервере», игра им ещё не пользуется.
-- Повтор: безопасен
-- Обратим: частично, предметы игроков будут храниться в нём
-- Важно: Сначала нужны файлы 12 и 21.
-- По записи: тестовая нет, основная нет

-- Капли 3D · economy V2, stage 1: the inventory lives on the server, coin purchases are checked by the server.
-- Plan: PLAN-INVENTORY.md. Needs the coin wallet (kapli-3d/sql/12-WALLET-MIGRATION.sql + 21-WALLET-LIMIT-MIGRATION.sql).
-- Run once in SQL Editor, then 040-inventory-catalog.sql (the item list). Running both again is safe.
--
-- How it works
--   * kapli_catalog: every item of the game with its price, level, rarity — made from the game code by
--     tools/catalog/build-catalog.js (040), never typed by hand.
--   * kapli_inventory: what a signed-in player owns. Upgrades (kind 'up') and ability levels ('abup') keep a level.
--   * The game sends a queue of operations with kapli_inventory_sync, each with its own id (counted once, like the wallet):
--       buy — a purchase for coins: the server checks the price in the catalog, that the item is not owned yet,
--             takes the coins from the wallet and gives the item, all in one transaction. Not enough coins: the coins
--             earned may still be on their way, so the answer is «wait» and nothing is written.
--       got — an item the game gave (chest, league, challenge…). Until stages 2–4 the server takes it on trust,
--             but never a shop item (that one can only be bought) and never an unknown id; refusals stay in the journal.
--   * The first sync of an account brings what the phone already has («принять с проверкой»): known items are taken,
--     unknown ids and impossible levels are refused; the report is kept in kapli_inventory_meta.
--   * Guests are not touched. The cloud save (player_saves) is not changed.
--   * Not checked yet (later stages): the player level of a purchase (stage 4), archive tokens (stage 4), the weekly
--     showcase content (the server checks that the item can be on the showcase and its price, not which four were shown).
-- For the owner (SQL Editor):
--   select * from public.kapli_inventory_of('ник');                 -- what the player owns
--   select * from public.kapli_inventory_ops_of('ник');             -- the last 100 operations, refusals with the reason
--   select * from public.kapli_inventory_imports();                 -- first syncs: how much was taken / refused
--   select public.kapli_inventory_fix('ник', 'skin', 'neon');       -- give an item by hand (… , 'skin', 'neon', p_take => true) takes it

begin;

create table if not exists public.kapli_catalog (
  kind        text not null check (kind in ('skin', 'fx', 'pet', 'deco', 'pbg', 'hat', 'abil', 'arena', 'up')),
  id          text not null,
  rar         text,                                  -- chest / workshop rarity
  price       integer not null default 0,           -- > 0: sold in the shop for coins (and only bought, never given)
  lvl         integer not null default 0,           -- player level needed (checked from stage 4)
  wsh         boolean not null default false,       -- can be on «Витрина недели»
  costs       integer[],                             -- 'up': price of level 1, 2…; 'abil': price of ability level 1, 2…
  arch_rar    text,                                  -- sold in the season archive with this rarity …
  arch_season integer,                               -- … once this season is over
  gone        boolean not null default false,       -- removed from the game: kept for owners, not sold
  primary key (kind, id)
);
create table if not exists public.kapli_catalog_meta (key text primary key, val jsonb not null);
create table if not exists public.kapli_inventory (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind    text not null check (kind in ('skin', 'fx', 'pet', 'deco', 'pbg', 'hat', 'abil', 'arena', 'up', 'abup')),
  id      text not null,
  lv      integer not null default 0,                -- 'up' / 'abup': the level
  src     text,                                      -- import / shop / wsh / arch / the game's source of a «got» / owner
  at      timestamptz not null default now(),
  primary key (user_id, kind, id)
);
create table if not exists public.kapli_inventory_ops (
  user_id uuid not null references auth.users(id) on delete cascade,
  op      text not null,                             -- the id from the game, or import / fix:<time>
  act     text not null check (act in ('buy', 'got', 'import', 'fix')),
  kind    text,
  id      text,
  lv      integer,
  price   integer,
  src     text,
  ok      boolean not null default true,
  why     text,
  at      timestamptz not null default now(),
  primary key (user_id, op)
);
create index if not exists kapli_inventory_ops_at on public.kapli_inventory_ops (user_id, at desc);
create table if not exists public.kapli_inventory_meta (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  imported_at timestamptz not null default now(),
  report      jsonb
);
alter table public.kapli_catalog enable row level security;
alter table public.kapli_catalog_meta enable row level security;
alter table public.kapli_inventory enable row level security;
alter table public.kapli_inventory_ops enable row level security;
alter table public.kapli_inventory_meta enable row level security;
revoke all on table public.kapli_catalog, public.kapli_catalog_meta, public.kapli_inventory, public.kapli_inventory_ops, public.kapli_inventory_meta from anon, authenticated;

-- what a player owns, the way the game reads it: { "skin": [...], …, "up": { "big": 3 }, "abup": { "eject": 2 } }
create or replace function public.kapli_inventory_json(p_uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(kind, v), '{}'::jsonb) from (
    select kind, case when kind in ('up', 'abup') then jsonb_object_agg(id, lv) else jsonb_agg(id order by id) end as v
    from public.kapli_inventory where user_id = p_uid group by kind) t
$$;
revoke all on function public.kapli_inventory_json(uuid) from public, anon, authenticated;

-- p_have: what the phone has (used only at the first sync of this account), in the same shape as the answer's «inv»
-- p_ops:  [{ "id": "…", "a": "buy" | "got", "k": "skin", "i": "neon", "lv": 2, "n": 3600, "s": "shop" | "wsh" | "arch" | <source> }] — up to 100
create or replace function public.kapli_inventory_sync(p_have jsonb, p_ops jsonb)
returns json language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column   -- a bare name that is also a column (op, lv, price, why) means the column inside a query
declare
  uid uuid := auth.uid(); w public.kapli_wallet; c public.kapli_catalog; rules jsonb; o jsonb;
  op text; a text; k text; i text; lv integer; n integer; s text; cur integer; price integer; why text;
  done text[] := '{}'; bad text[] := '{}'; waits text[] := '{}'; whys jsonb := '{}'; rep jsonb := null;
  took integer := 0; refused jsonb := '[]'; x text; xl integer; week integer; base timestamptz; len interval;
  kinds text[] := array['skin', 'fx', 'pet', 'deco', 'pbg', 'hat', 'abil', 'arena'];
begin
  if uid is null then return json_build_object('err', 'auth'); end if;
  select val into rules from public.kapli_catalog_meta where key = 'rules';
  if rules is null then return json_build_object('err', 'catalog'); end if;
  -- one sync at a time per player (two phones): the wallet row is the lock
  select * into w from public.kapli_wallet where user_id = uid for update;
  if w.user_id is null then return json_build_object('err', 'wallet'); end if;

  -- the first sync: take what the phone has, with checks
  if not exists (select 1 from public.kapli_inventory_meta where user_id = uid) then
    if jsonb_typeof(p_have) = 'object' then
      foreach k in array kinds loop
        if jsonb_typeof(p_have -> k) = 'array' then
          for x in select v from jsonb_array_elements_text(p_have -> k) t(v) limit 1000 loop
            if exists (select 1 from public.kapli_catalog where kind = k and id = x) then
              insert into public.kapli_inventory (user_id, kind, id, src) values (uid, k, x, 'import') on conflict do nothing; took := took + 1;
            else refused := refused || jsonb_build_object('k', k, 'i', left(x, 40), 'why', 'unknown'); end if;
          end loop;
        end if;
      end loop;
      -- upgrade levels: not above the number of levels the upgrade has
      if jsonb_typeof(p_have -> 'up') = 'object' then
        for x, o in select key, value from jsonb_each(p_have -> 'up') limit 100 loop
          select * into c from public.kapli_catalog where kind = 'up' and id = x;
          if c.id is null or jsonb_typeof(o) <> 'number' then refused := refused || jsonb_build_object('k', 'up', 'i', left(x, 40), 'why', 'unknown'); continue; end if;
          xl := greatest(0, floor((o #>> '{}')::numeric)::integer);
          if xl > coalesce(array_length(c.costs, 1), 0) then
            refused := refused || jsonb_build_object('k', 'up', 'i', x, 'why', 'level ' || xl || ' > ' || coalesce(array_length(c.costs, 1), 0));
            xl := coalesce(array_length(c.costs, 1), 0);
          end if;
          if xl > 0 then insert into public.kapli_inventory (user_id, kind, id, lv, src) values (uid, 'up', x, xl, 'import') on conflict do nothing; took := took + 1; end if;
        end loop;
      end if;
      -- ability levels: only of an owned ability that has levels
      if jsonb_typeof(p_have -> 'abup') = 'object' then
        for x, o in select key, value from jsonb_each(p_have -> 'abup') limit 100 loop
          select * into c from public.kapli_catalog where kind = 'abil' and id = x;
          if c.id is null or c.costs is null or jsonb_typeof(o) <> 'number'
             or not exists (select 1 from public.kapli_inventory where user_id = uid and kind = 'abil' and id = x) then
            refused := refused || jsonb_build_object('k', 'abup', 'i', left(x, 40), 'why', 'no such ability or not owned'); continue;
          end if;
          xl := greatest(0, floor((o #>> '{}')::numeric)::integer);
          if xl > array_length(c.costs, 1) then
            refused := refused || jsonb_build_object('k', 'abup', 'i', x, 'why', 'level ' || xl || ' > ' || array_length(c.costs, 1));
            xl := array_length(c.costs, 1);
          end if;
          if xl > 0 then insert into public.kapli_inventory (user_id, kind, id, lv, src) values (uid, 'abup', x, xl, 'import') on conflict do nothing; took := took + 1; end if;
        end loop;
      end if;
    end if;
    rep := jsonb_build_object('took', took, 'refused', refused);
    insert into public.kapli_inventory_meta (user_id, report) values (uid, rep);
    insert into public.kapli_inventory_ops (user_id, op, act, src, ok, why)
      values (uid, 'import', 'import', 'phone', true, took || ' taken, ' || jsonb_array_length(refused) || ' refused') on conflict do nothing;
  end if;

  week := floor((extract(epoch from now()) / 86400 + 3) / 7)::integer;   -- the game's raidWeek(): weeks start on Monday (UTC)
  base := (rules ->> 'season_base')::timestamptz - interval '1 day';      -- the season calendar is local time on the phone: a day of slack
  len := ((rules ->> 'season_len')::bigint / 1000) * interval '1 second';

  if jsonb_typeof(p_ops) = 'array' then
    for o in select v from jsonb_array_elements(p_ops) t(v) limit 100 loop
      op := o ->> 'id'; a := o ->> 'a'; k := o ->> 'k'; i := o ->> 'i'; s := left(coalesce(o ->> 's', ''), 24);
      if op is null or op !~ '^[A-Za-z0-9_-]{4,40}$' or a not in ('buy', 'got') or k is null or i is null or length(i) > 40 then
        if op is not null then bad := bad || left(op, 40); whys := whys || jsonb_build_object(left(op, 40), 'bad op'); end if;
        continue;
      end if;
      if exists (select 1 from public.kapli_inventory_ops where user_id = uid and op = o ->> 'id') then
        if exists (select 1 from public.kapli_inventory_ops where user_id = uid and op = o ->> 'id' and ok) then done := done || op;
        else bad := bad || op; whys := whys || jsonb_build_object(op, (select why from public.kapli_inventory_ops where user_id = uid and op = o ->> 'id')); end if;
        continue;
      end if;
      lv := case when jsonb_typeof(o -> 'lv') = 'number' then floor((o ->> 'lv')::numeric)::integer end;
      n := case when jsonb_typeof(o -> 'n') = 'number' then floor((o ->> 'n')::numeric)::integer end;
      select * into c from public.kapli_catalog where kind = case when k = 'abup' then 'abil' else k end and id = i;
      why := null; price := null;

      if a = 'got' then
        if k not in (select unnest(kinds)) then why := 'cannot be given';
        elsif c.id is null then why := 'unknown';
        elsif c.price > 0 then why := 'shop item: only bought';
        end if;
        if why is null then
          insert into public.kapli_inventory (user_id, kind, id, src) values (uid, k, i, nullif(s, '')) on conflict do nothing;
          insert into public.kapli_inventory_ops (user_id, op, act, kind, id, src) values (uid, op, 'got', k, i, nullif(s, ''));
          done := done || op;
        else
          insert into public.kapli_inventory_ops (user_id, op, act, kind, id, src, ok, why) values (uid, op, 'got', k, i, nullif(s, ''), false, why);
          bad := bad || op; whys := whys || jsonb_build_object(op, why);
        end if;
        continue;
      end if;

      -- a purchase: what should it cost?
      if c.id is null then why := 'unknown';
      elsif c.gone then why := 'not sold any more';
      elsif k = 'up' then
        cur := coalesce((select x.lv from public.kapli_inventory x where x.user_id = uid and x.kind = 'up' and x.id = i), 0);
        if lv is null or lv <> cur + 1 then why := 'level ' || coalesce(lv, -1) || ', has ' || cur;
        elsif lv > coalesce(array_length(c.costs, 1), 0) then why := 'max level';
        else price := c.costs[lv]; end if;
      elsif k = 'abup' then
        cur := coalesce((select x.lv from public.kapli_inventory x where x.user_id = uid and x.kind = 'abup' and x.id = i), 0);
        if c.costs is null then why := 'no levels';
        elsif not exists (select 1 from public.kapli_inventory where user_id = uid and kind = 'abil' and id = i) then why := 'ability not owned';
        elsif lv is null or lv <> cur + 1 then why := 'level ' || coalesce(lv, -1) || ', has ' || cur;
        elsif lv > array_length(c.costs, 1) then why := 'max level';
        else price := c.costs[lv]; end if;
      elsif exists (select 1 from public.kapli_inventory where user_id = uid and kind = k and id = i) then why := 'owned';
      elsif s = 'wsh' then
        if not c.wsh or k not in ('skin', 'fx', 'pet', 'deco') then why := 'not a showcase item';
        else price := (rules #>> array['wsh_price', c.rar])::integer; end if;
      elsif s = 'arch' then
        if c.arch_season is null or k not in ('skin', 'fx', 'pet') then why := 'not an archive item';
        elsif now() < base + c.arch_season * len then why := 'season not over';
        elsif (select count(*) from public.kapli_inventory_ops where user_id = uid and act = 'buy' and src = 'arch' and ok
                 and floor((extract(epoch from at) / 86400 + 3) / 7)::integer = week) >= (rules ->> 'arch_week_limit')::integer then why := 'archive: week limit';
        else price := (rules #>> array['arch_price', c.arch_rar])::integer; end if;
      elsif k in ('skin', 'fx', 'abil', 'arena') and c.price > 0 then price := c.price;
      else why := 'not sold';
      end if;
      if why is null and (price is null or price <= 0) then why := 'no price'; end if;
      if why is null and n is distinct from price then why := 'price ' || coalesce(n, -1) || ', costs ' || price; end if;
      if why is not null then
        insert into public.kapli_inventory_ops (user_id, op, act, kind, id, lv, price, src, ok, why) values (uid, op, 'buy', k, i, lv, n, s, false, why);
        bad := bad || op; whys := whys || jsonb_build_object(op, why);
        continue;
      end if;
      if w.coins < price then waits := waits || op; continue; end if;   -- coins may still be on their way: not written, asked again later
      -- pay and give, in this one transaction
      w.coins := w.coins - price;
      insert into public.kapli_wallet_ops (user_id, op, kind, amount, src) values (uid, left('inv-' || op, 60), 'spend', price, left('buy:' || k, 24));
      if k in ('up', 'abup') then
        insert into public.kapli_inventory (user_id, kind, id, lv, src) values (uid, k, i, lv, s)
          on conflict (user_id, kind, id) do update set lv = excluded.lv, at = now();
      else
        insert into public.kapli_inventory (user_id, kind, id, src) values (uid, k, i, s);
      end if;
      insert into public.kapli_inventory_ops (user_id, op, act, kind, id, lv, price, src) values (uid, op, 'buy', k, i, lv, price, s);
      done := done || op;
    end loop;
  end if;
  update public.kapli_wallet set coins = w.coins, updated_at = now() where user_id = uid;
  return json_build_object('inv', public.kapli_inventory_json(uid), 'coins', w.coins, 'done', to_json(done), 'bad', to_json(bad),
    'why', whys, 'wait', to_json(waits), 'imported', rep);
end $$;
revoke all on function public.kapli_inventory_sync(jsonb, jsonb) from public, anon;
grant execute on function public.kapli_inventory_sync(jsonb, jsonb) to authenticated;

-- for the owner (SQL Editor only)
create or replace function public.kapli_inventory_of(p_nick text)
returns table (kind text, id text, lv integer, src text, at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.kind, i.id, i.lv, i.src, i.at from public.player_profiles p join public.kapli_inventory i on i.user_id = p.user_id
  where p.nickname = p_nick order by i.kind, i.id
$$;
create or replace function public.kapli_inventory_ops_of(p_nick text)
returns table (op text, act text, kind text, id text, lv integer, price integer, src text, ok boolean, why text, at timestamptz)
language sql stable security definer set search_path = '' as $$
  select o.op, o.act, o.kind, o.id, o.lv, o.price, o.src, o.ok, o.why, o.at from public.player_profiles p join public.kapli_inventory_ops o on o.user_id = p.user_id
  where p.nickname = p_nick order by o.at desc limit 100
$$;
create or replace function public.kapli_inventory_imports()
returns table (nickname text, imported_at timestamptz, took integer, refused integer, refused_items jsonb)
language sql stable security definer set search_path = '' as $$
  select p.nickname::text, m.imported_at, (m.report ->> 'took')::integer, jsonb_array_length(coalesce(m.report -> 'refused', '[]')), m.report -> 'refused'
  from public.kapli_inventory_meta m left join public.player_profiles p on p.user_id = m.user_id order by m.imported_at desc
$$;
create or replace function public.kapli_inventory_fix(p_nick text, p_kind text, p_id text, p_lv integer default 0, p_take boolean default false, p_why text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  select user_id into uid from public.player_profiles where nickname = p_nick; if uid is null then return 'no such player'; end if;
  if not exists (select 1 from public.kapli_catalog where kind = case when p_kind = 'abup' then 'abil' else p_kind end and id = p_id) then return 'no such item in the catalog'; end if;
  if p_take then delete from public.kapli_inventory where user_id = uid and kind = p_kind and id = p_id;
  else insert into public.kapli_inventory (user_id, kind, id, lv, src) values (uid, p_kind, p_id, coalesce(p_lv, 0), 'owner')
         on conflict (user_id, kind, id) do update set lv = excluded.lv, src = 'owner', at = now(); end if;
  insert into public.kapli_inventory_ops (user_id, op, act, kind, id, lv, src, why) values (uid, 'fix:' || clock_timestamp(), 'fix', p_kind, p_id, p_lv, 'owner', coalesce(p_why, case when p_take then 'taken' else 'given' end));
  return case when p_take then 'taken' else 'given' end;
end $$;
revoke all on function public.kapli_inventory_of(text), public.kapli_inventory_ops_of(text), public.kapli_inventory_imports(),
  public.kapli_inventory_fix(text, text, text, integer, boolean, text) from public, anon, authenticated;

commit;
