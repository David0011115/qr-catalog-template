-- Карточка SQL
-- Название: Статистика
-- Тема: Модерация: сотрудники
-- Что делает: Считает по дням игроков и работу сотрудников.
-- Где используется: Экран «Статистика» в панели.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- Kapli-3D TEST: the «Статистика» screen of the moderation panel.
-- Who played on which day is written from now on: until today only the last visit of a player was kept.
-- An administrator gets everything, a moderator only their own row. A day is a day in Almaty.
-- Can be run again: nothing already collected is lost.
begin;

create table if not exists public.kapli_stats_activity (
  day date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (day, user_id)
);
create table if not exists public.kapli_stats_daily (
  day date primary key,
  active integer not null check (active >= 0)
);
alter table public.kapli_stats_activity enable row level security;
alter table public.kapli_stats_daily enable row level security;
revoke all on public.kapli_stats_activity, public.kapli_stats_daily from public, anon, authenticated;

create or replace function public.kapli_stats_day(p_at timestamptz)
returns date language sql stable set search_path = ''
as $$ select (p_at at time zone 'Asia/Almaty')::date $$;

-- one row per player per day; the game marks a player as present once a minute, the other marks of the day do nothing
create or replace function public.kapli_stats_mark_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and public.kapli_stats_day(old.last_seen) = public.kapli_stats_day(new.last_seen)
     and old.last_seen > now() - interval '1 day' then
    return null;
  end if;
  insert into public.kapli_stats_activity(day, user_id)
  values (public.kapli_stats_day(new.last_seen), new.user_id)
  on conflict do nothing;
  return null;
end;
$$;

drop trigger if exists kapli_stats_mark_activity on public.kapli_presence;
create trigger kapli_stats_mark_activity
  after insert or update of last_seen on public.kapli_presence
  for each row execute function public.kapli_stats_mark_activity();

-- whoever has already played today
insert into public.kapli_stats_activity(day, user_id)
select public.kapli_stats_day(now()), p.user_id from public.kapli_presence p
 where public.kapli_stats_day(p.last_seen) = public.kapli_stats_day(now())
on conflict do nothing;

create or replace function public.kapli_mod_admin_stats(p_days integer default 7)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  n integer := greatest(1, least(coalesce(p_days, 7), 90));
  is_adm boolean := public.kapli_mod_is_admin();
  today date := public.kapli_stats_day(now());
  t0 timestamptz;
  tp timestamptz;
  since date;
  out_players jsonb; out_daily jsonb; out_cases jsonb; out_sanctions jsonb; out_appeals jsonb; out_staff jsonb;
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;
  t0 := (today - (n - 1))::timestamp at time zone 'Asia/Almaty';
  tp := (today - (2 * n - 1))::timestamp at time zone 'Asia/Almaty';

  -- what each member of staff did; a moderator sees only themselves
  select coalesce(jsonb_agg(to_jsonb(s) order by s.cases + s.appeals desc, s.nickname), '[]'::jsonb) into out_staff
  from (
    select ids.user_id,
      coalesce(pp.nickname, 'Без профиля') as nickname,
      case when exists (select 1 from public.kapli_admins a where a.user_id = ids.user_id) then 'admin'
           when exists (select 1 from public.kapli_moderators m where m.user_id = ids.user_id) then 'moderator' else 'former' end as role,
      (select count(*) from public.kapli_moderation_queue q where q.assigned_to = ids.user_id and q.status in ('resolved','dismissed') and q.resolved_at >= t0) as cases,
      (select count(*) from public.kapli_moderation_appeals a where a.reviewed_by = ids.user_id and a.status in ('accepted','rejected') and a.reviewed_at >= t0) as appeals,
      (select count(*) from public.kapli_moderation_queue q where q.assigned_to = ids.user_id and q.status = 'in_review')
        + (select count(*) from public.kapli_moderation_appeals a where a.assigned_to = ids.user_id and a.status = 'in_review') as in_work,
      (select count(*) from public.kapli_sanctions x where x.created_by = ids.user_id and x.source = 'admin' and x.kind = 'mute' and x.created_at >= t0) as mutes,
      (select count(*) from public.kapli_sanctions x where x.created_by = ids.user_id and x.source = 'admin' and x.kind <> 'mute' and x.created_at >= t0) as bans,
      (select count(*) from public.kapli_sanctions x where x.created_by = ids.user_id and x.source = 'admin' and x.created_at >= t0
          and exists (select 1 from public.kapli_moderation_appeals a where a.sanction_id = x.id and a.status = 'accepted')) as overturned,
      (select round((percentile_cont(0.5) within group (order by extract(epoch from q.resolved_at - q.assigned_at)) / 60)::numeric)
         from public.kapli_moderation_queue q where q.assigned_to = ids.user_id and q.status in ('resolved','dismissed') and q.resolved_at >= t0 and q.assigned_at is not null) as minutes
    from (
      select auth.uid() as user_id
      union select a.user_id from public.kapli_admins a where is_adm
      union select m.user_id from public.kapli_moderators m where is_adm
      union select q.assigned_to from public.kapli_moderation_queue q where is_adm and q.assigned_to is not null and q.resolved_at >= t0
      union select a.reviewed_by from public.kapli_moderation_appeals a where is_adm and a.reviewed_by is not null and a.reviewed_at >= t0
      union select x.created_by from public.kapli_sanctions x where is_adm and x.source = 'admin' and x.created_by is not null and x.created_at >= t0
    ) ids
    left join public.player_profiles pp on pp.user_id = ids.user_id
  ) s;

  if not is_adm then
    return jsonb_build_object('days', n, 'admin', false, 'at', now(), 'staff', out_staff);
  end if;

  -- finished days become one number each; the list of who played is kept for 35 days
  insert into public.kapli_stats_daily(day, active)
  select a.day, count(*) from public.kapli_stats_activity a where a.day < today group by a.day
  on conflict (day) do update set active = greatest(public.kapli_stats_daily.active, excluded.active);
  delete from public.kapli_stats_activity a where a.day < today - 35;
  select least((select min(d.day) from public.kapli_stats_daily d), (select min(a.day) from public.kapli_stats_activity a)) into since;

  select jsonb_build_object(
    'online', count(*) filter (where p.last_seen > now() - interval '2 minutes'),
    'day', count(*) filter (where p.last_seen > now() - interval '1 day'),
    'week', count(*) filter (where p.last_seen > now() - interval '7 days'),
    'month', count(*) filter (where p.last_seen > now() - interval '30 days'),
    'total', (select count(*) from public.player_profiles),
    'new', (select count(*) from public.player_profiles f where f.created_at >= t0),
    'new_before', (select count(*) from public.player_profiles f where f.created_at >= tp and f.created_at < t0),
    'since', since) into out_players
  from public.kapli_presence p;

  select jsonb_agg(jsonb_build_object('day', g.day,
      'active', case when g.day < coalesce(since, today) then null
                     when g.day = today then (select count(*) from public.kapli_stats_activity a where a.day = today)
                     else coalesce((select d.active from public.kapli_stats_daily d where d.day = g.day), 0) end,
      'new', coalesce(f.n, 0)) order by g.day) into out_daily
  from (select today - i as day from generate_series(0, n - 1) i) g
  left join (select public.kapli_stats_day(pr.created_at) as day, count(*) as n
               from public.player_profiles pr where pr.created_at >= t0 group by 1) f on f.day = g.day;

  select jsonb_build_object(
    'received', count(*) filter (where q.created_at >= t0),
    'received_before', count(*) filter (where q.created_at >= tp and q.created_at < t0),
    'waiting', count(*) filter (where q.status = 'pending'),
    'in_work', count(*) filter (where q.status = 'in_review'),
    'oldest', min(q.created_at) filter (where q.status = 'pending'),
    'confirmed', count(*) filter (where q.status = 'resolved' and q.resolved_at >= t0),
    'dismissed', count(*) filter (where q.status = 'dismissed' and q.resolved_at >= t0),
    'minutes', round((percentile_cont(0.5) within group (order by extract(epoch from q.resolved_at - q.created_at))
                 filter (where q.status in ('resolved','dismissed') and q.resolved_at >= t0) / 60)::numeric),
    'reasons', coalesce((select jsonb_agg(jsonb_build_object('key', r.key, 'count', r.n) order by r.n desc, r.key) from (
        select coalesce(z.evidence->>'reason_category', z.evidence->'report_reasons'->0->>'reason_category',
                 case when z.evidence->>'case_type' = 'ambiguous_message_review' then 'auto' else 'other' end) as key, count(*) as n
          from public.kapli_moderation_queue z where z.created_at >= t0 group by 1) r), '[]'::jsonb)
  ) into out_cases from public.kapli_moderation_queue q;

  select jsonb_build_object(
    'auto_mutes', count(*) filter (where x.kind = 'mute' and x.source <> 'admin'),
    'mutes', count(*) filter (where x.kind = 'mute' and x.source = 'admin'),
    'temp_bans', count(*) filter (where x.kind = 'temp_ban'),
    'bans', count(*) filter (where x.kind = 'ban'),
    'before', (select count(*) from public.kapli_sanctions b where b.created_at >= tp and b.created_at < t0),
    'reasons', coalesce((select jsonb_agg(jsonb_build_object('key', r.key, 'count', r.n) order by r.n desc, r.key) from (
        select left(btrim(split_part(y.reason, ':', 1)), 60) as key, count(*) as n
          from public.kapli_sanctions y where y.created_at >= t0 group by 1 order by 2 desc, 1 limit 6) r), '[]'::jsonb)
  ) into out_sanctions from public.kapli_sanctions x where x.created_at >= t0;

  select jsonb_build_object(
    'received', count(*) filter (where a.created_at >= t0),
    'waiting', count(*) filter (where a.status in ('pending','in_review')),
    'accepted', count(*) filter (where a.status = 'accepted' and a.reviewed_at >= t0),
    'rejected', count(*) filter (where a.status = 'rejected' and a.reviewed_at >= t0)
  ) into out_appeals from public.kapli_moderation_appeals a;

  return jsonb_build_object('days', n, 'admin', true, 'at', now(), 'players', out_players, 'daily', out_daily,
    'cases', out_cases, 'sanctions', out_sanctions, 'appeals', out_appeals, 'staff', out_staff);
end;
$$;

revoke all on function public.kapli_stats_day(timestamptz), public.kapli_stats_mark_activity(), public.kapli_mod_admin_stats(integer) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_stats(integer) to authenticated;

commit;
