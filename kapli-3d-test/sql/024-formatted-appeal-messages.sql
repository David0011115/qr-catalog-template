-- Карточка SQL
-- Название: Вид письма Арбитра
-- Тема: Модерация: жалобы
-- Что делает: Делает текст решения аккуратным и понятным.
-- Где используется: Переписка «Арбитр».
-- Повтор: безопасен
-- Обратим: да
-- По записи: тестовая да, основная нет

-- KAPLI-3D TEST ONLY · formatted official appeal decisions
-- Apply manually in Supabase SQL Editor for TEST project kccwtpveezsrgwfnflhf.
-- Replaces only the appeal-review RPC body; does not change tables, RLS, or grants.

begin;

create or replace function public.kapli_mod_admin_review_appeal(
  p_appeal_id bigint,
  p_decision text,
  p_note text default ''
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  sid bigint;
  skind text;
  target uuid;
  actor_role text;
  clean_note text;
  reviewer_nickname text;
  message_body text;
begin
  if not public.kapli_mod_is_moderator() then
    raise exception 'staff_only' using errcode = 'P0001';
  end if;

  if p_decision not in ('accepted', 'rejected') then
    raise exception 'invalid_decision' using errcode = 'P0001';
  end if;

  select a.sanction_id, s.kind, a.user_id
    into sid, skind, target
    from public.kapli_moderation_appeals a
    join public.kapli_sanctions s on s.id = a.sanction_id
   where a.id = p_appeal_id
     and a.status = 'pending'
   for update of a;

  if sid is null then
    return false;
  end if;

  if p_decision = 'accepted'
     and skind in ('ban', 'temp_ban')
     and not public.kapli_mod_is_admin() then
    raise exception 'admin_ban_only' using errcode = 'P0001';
  end if;

  clean_note := left(coalesce(p_note, ''), 1000);

  update public.kapli_moderation_appeals
     set status = p_decision,
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         review_note = clean_note
   where id = p_appeal_id
     and status = 'pending';

  if p_decision = 'accepted' then
    update public.kapli_sanctions
       set revoked_at = now(),
           revoked_by = auth.uid(),
           revoke_reason = 'Апелляция удовлетворена'
     where id = sid
       and revoked_at is null;

    actor_role := case
      when public.kapli_mod_is_admin() then 'admin'
      else 'moderator'
    end;

    insert into public.kapli_moderation_actions(
      action, actor_user_id, actor_role, target_user_id,
      sanction_id, sanction_kind, reason
    )
    values (
      'appeal_sanction_revoked', auth.uid(), actor_role, target,
      sid, skind, left(coalesce(clean_note, 'Апелляция удовлетворена'), 500)
    );
  end if;

  select nullif(btrim(pp.nickname), '')
    into reviewer_nickname
    from public.player_profiles pp
   where pp.user_id = auth.uid();

  message_body :=
    '⚖️ АРБИТР СУДА' || E'\n' ||
    'ОФИЦИАЛЬНОЕ ПОСТАНОВЛЕНИЕ' || E'\n' ||
    '━━━━━━━━━━━━━━━━━━━━' || E'\n\n' ||
    'Апелляция №' || p_appeal_id || E'\n' ||
    'Наказание №' || sid || E'\n\n' ||
    'РЕШЕНИЕ' || E'\n' ||
    case
      when p_decision = 'accepted' then 'Апелляция удовлетворена.'
      else 'Апелляция отклонена.'
    end ||
    case
      when clean_note <> '' then
        E'\n\nКОММЕНТАРИЙ АДМИНИСТРАЦИИ' || E'\n«' ||
        left(clean_note, 650) || '»'
      else ''
    end ||
    E'\n\nРАССМОТРЕЛ' || E'\n' ||
    coalesce(reviewer_nickname, 'Администрация');

  insert into public.kapli_system_messages(
    recipient, appeal_id, sanction_id, decision, body
  )
  values (
    target, p_appeal_id, sid, p_decision, left(message_body, 1000)
  )
  on conflict (appeal_id) do nothing;

  return true;
end;
$$;

revoke all on function public.kapli_mod_admin_review_appeal(bigint, text, text)
  from public, anon, authenticated;
grant execute on function public.kapli_mod_admin_review_appeal(bigint, text, text)
  to authenticated;

commit;
