-- 037: administrator-only banned players register and audited early unban
-- TEST ONLY. Apply manually in Supabase TEST project kccwtpveezsrgwfnflhf.
-- Lists only account bans (temporary/permanent), preserving expired and revoked history.

begin;

create or replace function public.kapli_mod_admin_banned_players()
returns table (
  id bigint,
  user_id uuid,
  nickname text,
  kind text,
  reason text,
  source text,
  created_at timestamptz,
  ends_at timestamptz,
  revoked_at timestamptz,
  issuer_nickname text,
  issuer_role text,
  revoke_reason text,
  revoked_by_nickname text,
  revoked_by_role text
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
    select
      s.id,
      s.user_id,
      p.nickname,
      s.kind,
      s.reason,
      s.source,
      s.created_at,
      s.ends_at,
      s.revoked_at,
      issuer.nickname,
      case
        when issuer_admin.user_id is not null then 'admin'
        when issuer_mod.user_id is not null then 'moderator'
        when s.source = 'automatic' then 'arbiter'
        when s.created_by is null then 'system'
        else 'staff'
      end,
      s.revoke_reason,
      revoker.nickname,
      case
        when revoker_admin.user_id is not null then 'admin'
        when revoker_mod.user_id is not null then 'moderator'
        when s.revoked_by is null then null
        else 'staff'
      end
    from public.kapli_sanctions s
    left join public.player_profiles p on p.user_id = s.user_id
    left join public.player_profiles issuer on issuer.user_id = s.created_by
    left join public.kapli_admins issuer_admin on issuer_admin.user_id = s.created_by
    left join public.kapli_moderators issuer_mod on issuer_mod.user_id = s.created_by
    left join public.player_profiles revoker on revoker.user_id = s.revoked_by
    left join public.kapli_admins revoker_admin on revoker_admin.user_id = s.revoked_by
    left join public.kapli_moderators revoker_mod on revoker_mod.user_id = s.revoked_by
    where s.kind in ('temp_ban','ban')
    order by s.created_at desc, s.id desc;
end;
$$;

create or replace function public.kapli_mod_admin_revoke_ban(
  p_sanction_id bigint,
  p_reason text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  sanction_kind text;
  clean_reason text := btrim(coalesce(p_reason, ''));
begin
  if not public.kapli_mod_is_admin() then
    raise exception 'admin_only' using errcode = 'P0001';
  end if;

  if p_sanction_id is null
     or char_length(clean_reason) < 3
     or char_length(clean_reason) > 500 then
    raise exception 'unban_reason_required' using errcode = 'P0001';
  end if;

  select s.kind
    into sanction_kind
    from public.kapli_sanctions s
   where s.id = p_sanction_id
     and s.revoked_at is null
   for update;

  if not found then
    return false;
  end if;

  if sanction_kind not in ('temp_ban','ban') then
    raise exception 'not_an_account_ban' using errcode = 'P0001';
  end if;

  return public.kapli_mod_admin_revoke_sanction(p_sanction_id, clean_reason);
end;
$$;

revoke all on function public.kapli_mod_admin_banned_players() from public, anon, authenticated;
revoke all on function public.kapli_mod_admin_revoke_ban(bigint,text) from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_banned_players() to authenticated;
grant execute on function public.kapli_mod_admin_revoke_ban(bigint,text) to authenticated;

commit;
