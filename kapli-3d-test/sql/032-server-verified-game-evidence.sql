-- Карточка SQL
-- Название: Сведения о матче от сервера
-- Тема: Матчи онлайн
-- Что делает: Хранит сведения о матче, которые прислал сервер.
-- Где используется: Разбор игры в панели модерации.
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- 032-server-verified-game-evidence.sql
-- TEST ONLY: adds a trusted server-evidence path for Kapli-3D P4.
-- The existing browser RPC remains untrusted and is explicitly marked client_reported.
-- A server-side Worker must call kapli_mod_submit_server_evidence with its
-- existing SUPABASE_SERVICE_ROLE_KEY. Never expose that key to the browser.

begin;

alter table public.kapli_suspicious_events
  add column if not exists evidence_source text not null default 'client_reported',
  add column if not exists server_verified boolean not null default false,
  add column if not exists match_mode text,
  add column if not exists evidence_key text;

alter table public.kapli_suspicious_events
  drop constraint if exists kapli_suspicious_events_evidence_source_check;

alter table public.kapli_suspicious_events
  add constraint kapli_suspicious_events_evidence_source_check
  check (
    (evidence_source = 'client_reported' and server_verified = false)
    or
    (evidence_source = 'server_verified' and server_verified = true)
  );

alter table public.kapli_suspicious_events
  drop constraint if exists kapli_suspicious_events_match_mode_check;

alter table public.kapli_suspicious_events
  add constraint kapli_suspicious_events_match_mode_check
  check (match_mode is null or match_mode in ('territory','duoback'));

create unique index if not exists kapli_suspicious_events_evidence_key_uidx
  on public.kapli_suspicious_events(evidence_key)
  where evidence_key is not null;

create index if not exists kapli_suspicious_events_source_time_idx
  on public.kapli_suspicious_events(evidence_source, created_at desc);

-- Explicitly keep all browser-submitted telemetry untrusted, even if a client
-- includes forged source/server_verified fields inside its JSON payload.
create or replace function public.kapli_mod_submit_suspicious_event(
  p_event_type text,
  p_evidence jsonb,
  p_match_id uuid default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare new_id bigint;
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  if p_event_type not in ('impossible_move','cooldown_abuse','resource_anomaly','result_anomaly','request_tampering','repeated_anomaly','other') then
    raise exception 'invalid_event_type' using errcode = 'P0001';
  end if;
  if octet_length(coalesce(p_evidence, '{}'::jsonb)::text) > 12000 then
    raise exception 'evidence_too_large' using errcode = 'P0001';
  end if;
  if (select count(*) from public.kapli_suspicious_events e
      where e.user_id = auth.uid() and e.evidence_source = 'client_reported'
        and e.created_at > now() - interval '1 minute') >= 30 then
    raise exception 'event_rate_limited' using errcode = 'P0001';
  end if;
  insert into public.kapli_suspicious_events(
    user_id, match_id, event_type, evidence, evidence_source, server_verified
  )
  values (
    auth.uid(), p_match_id, p_event_type,
    coalesce(p_evidence, '{}'::jsonb), 'client_reported', false
  )
  returning id into new_id;
  return new_id;
end;
$$;

-- This endpoint is executable only with the Supabase service-role JWT.
-- It deliberately does not rely on a browser-supplied user identity or trust flag.
create or replace function public.kapli_mod_submit_server_evidence(
  p_user_id uuid,
  p_match_id uuid,
  p_event_type text,
  p_evidence jsonb,
  p_evidence_key text,
  p_match_mode text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id bigint;
  clean_key text := trim(coalesce(p_evidence_key, ''));
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service_role_only' using errcode = 'P0001';
  end if;
  if p_user_id is null or p_match_id is null then
    raise exception 'user_and_match_required' using errcode = 'P0001';
  end if;
  if p_event_type is null or p_event_type not in ('impossible_move','cooldown_abuse','resource_anomaly','result_anomaly','request_tampering','repeated_anomaly','other') then
    raise exception 'invalid_event_type' using errcode = 'P0001';
  end if;
  if p_match_mode is not null and p_match_mode not in ('territory','duoback') then
    raise exception 'invalid_match_mode' using errcode = 'P0001';
  end if;
  if clean_key = '' or char_length(clean_key) > 180 then
    raise exception 'invalid_evidence_key' using errcode = 'P0001';
  end if;
  if jsonb_typeof(coalesce(p_evidence, '{}'::jsonb)) <> 'object'
     or octet_length(coalesce(p_evidence, '{}'::jsonb)::text) > 48000 then
    raise exception 'invalid_or_oversized_evidence' using errcode = 'P0001';
  end if;

  insert into public.kapli_suspicious_events(
    user_id, match_id, event_type, evidence,
    evidence_source, server_verified, match_mode, evidence_key
  )
  values (
    p_user_id, p_match_id, p_event_type, coalesce(p_evidence, '{}'::jsonb),
    'server_verified', true, p_match_mode, clean_key
  )
  on conflict (evidence_key) where evidence_key is not null do nothing
  returning id into new_id;

  if new_id is null then
    select e.id into new_id
      from public.kapli_suspicious_events e
     where e.evidence_key = clean_key;
  end if;
  return new_id;
end;
$$;

-- Recreate the admin-only listing RPC with provenance fields for the case card.
drop function if exists public.kapli_mod_admin_events(text);

create function public.kapli_mod_admin_events(p_status text default 'new')
returns table (
  id bigint,
  user_id uuid,
  nickname text,
  match_id uuid,
  event_type text,
  evidence jsonb,
  review_status text,
  created_at timestamptz,
  review_note text,
  evidence_source text,
  server_verified boolean,
  match_mode text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.kapli_mod_is_admin() then
    raise exception 'admin_only' using errcode = 'P0001';
  end if;
  return query
  select e.id, e.user_id, p.nickname, e.match_id, e.event_type, e.evidence,
         e.review_status, e.created_at, e.review_note,
         e.evidence_source, e.server_verified, e.match_mode
    from public.kapli_suspicious_events e
    left join public.player_profiles p on p.user_id = e.user_id
   where p_status = 'all' or e.review_status = p_status
   order by e.created_at desc
   limit 200;
end;
$$;

revoke all on function public.kapli_mod_submit_server_evidence(uuid,uuid,text,jsonb,text,text)
  from public, anon, authenticated;
grant execute on function public.kapli_mod_submit_server_evidence(uuid,uuid,text,jsonb,text,text)
  to service_role;

revoke all on function public.kapli_mod_admin_events(text) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_events(text) to authenticated;

commit;
