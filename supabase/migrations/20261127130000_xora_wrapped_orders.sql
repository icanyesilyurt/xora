create unique index xora_wrapped_one_profile_per_season
  on public.xora_wrapped_jobs(profile_id, season) where profile_id is not null;

create function public.xora_wrapped_create_order(p_owner uuid, p_handle text, p_locale text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  verified_profile text;
  order_id uuid;
begin
  if p_handle is null or p_handle !~ '^[a-z0-9_]{1,15}$' then
    raise exception 'wrapped_handle_invalid';
  end if;
  if not exists (select 1 from public.xora_wrapped_settings where singleton and live_enabled) then
    raise exception 'wrapped_unavailable';
  end if;
  select provider_id into verified_profile from auth.identities
   where user_id=p_owner and provider='x' and provider_id ~ '^[0-9]+$'
     and lower(coalesce(identity_data->>'preferred_username',identity_data->>'user_name'))=p_handle
   order by last_sign_in_at desc nulls last limit 1;
  if not found then raise exception 'wrapped_x_identity_required'; end if;
  insert into public.xora_wrapped_jobs(owner_id,handle,profile_id,consent_at,analysis_locale)
    values(p_owner,p_handle,verified_profile,now(),p_locale)
    on conflict do nothing returning id into order_id;
  if order_id is null then
    select id into order_id from public.xora_wrapped_jobs
      where owner_id=p_owner and handle=p_handle and season=2026 and profile_id=verified_profile;
  end if;
  if order_id is null then raise exception 'wrapped_order_conflict'; end if;
  return order_id;
end;
$$;
revoke all on function public.xora_wrapped_create_order(uuid,text,text) from public,anon,authenticated;
grant execute on function public.xora_wrapped_create_order(uuid,text,text) to service_role;

alter table public.xora_wrapped_payments add column refund_state text
  check (refund_state in ('processing','review','refunded')),
  add column checkout_url text;

alter table public.xora_wrapped_jobs add column started_at timestamptz;

alter table public.xora_wrapped_settings add constraint xora_wrapped_viable_production_budget
  check (not live_enabled or (
    user_read_cost is not null and post_read_cost is not null and ai_call_ceiling is not null
    and ai_call_ceiling <= other_limit
    and user_read_cost::bigint + 10::bigint * post_read_cost <= least(x_limit, total_limit - ai_call_ceiling)
  ));
