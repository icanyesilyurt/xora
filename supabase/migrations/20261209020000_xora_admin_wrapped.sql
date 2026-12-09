-- Only existing XORA administrators can claim a zero-credit Wrapped request.
alter table public.real_requests drop constraint real_requests_cost_check;
alter table public.real_requests add constraint real_requests_cost_check
  check (cost in (5,10,30) or (mode = 'wrapped' and cost = 0));

create function public.xora_begin_admin_wrapped(p_user_id uuid,p_reference text,p_locale text,p_handles jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v public.real_requests%rowtype; v_balance integer;
begin
  if not exists(select 1 from public.xora_admins where user_id=p_user_id) then raise exception 'not_admin'; end if;
  if p_reference is null or p_reference !~ '^[a-zA-Z0-9_-]{8,80}$'
     or p_locale is null or p_locale not in ('tr','en')
     or p_handles is null or jsonb_typeof(p_handles)<>'array'
     or jsonb_array_length(p_handles)<>1 or (p_handles->>0) is null
     or (p_handles->>0) !~ '^[a-z0-9_]{1,15}$' then raise exception 'bad_request'; end if;

  select credit_balance into v_balance from public.users where id=p_user_id for update;
  if not found then raise exception 'user_not_found'; end if;
  select * into v from public.real_requests where user_id=p_user_id and reference=p_reference;
  if found then
    if v.mode<>'wrapped' or v.cost<>0 or v.locale<>p_locale or v.handles<>p_handles then
      raise exception 'request_conflict';
    end if;
    return jsonb_build_object('status',v.status,'result',v.result,'balance',v_balance);
  end if;

  select * into v from public.real_requests
    where user_id=p_user_id and mode='wrapped' and cost=0 and locale=p_locale and handles=p_handles
      and ((status='pending' and created_at>now()-interval '10 minutes')
        or (status='succeeded' and updated_at>now()-interval '15 minutes'))
    order by case when status='pending' then 0 else 1 end,updated_at desc limit 1;
  if found then
    return jsonb_build_object('status',v.status,'result',v.result,'balance',v_balance);
  end if;

  insert into public.real_requests(user_id,reference,mode,locale,handles,cost,status)
    values(p_user_id,p_reference,'wrapped',p_locale,p_handles,0,'pending');
  return jsonb_build_object('status','claimed','balance',v_balance);
end $$;

revoke all on function public.xora_begin_admin_wrapped(uuid,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.xora_begin_admin_wrapped(uuid,text,text,jsonb) to service_role;

create or replace function public.xora_fail_real(p_user_id uuid,p_reference text,p_reason text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v real_requests%rowtype; v_balance integer;
begin
  select credit_balance into v_balance from public.users where id=p_user_id for update;
  select * into v from public.real_requests where user_id=p_user_id and reference=p_reference for update;
  if not found then raise exception 'request_not_found'; end if;
  if v.status='pending' then
    if v.cost>0 then
      v_balance=public.xora_reconcile_credit_change(p_user_id,'refund',v.cost,'refund:real:'||p_reference,'refund:real:'||p_reference,jsonb_build_object('reason',p_reason));
    end if;
    update public.real_requests set status='failed',failure_reason=p_reason,updated_at=now() where user_id=p_user_id and reference=p_reference;
    v.status='failed';
  end if;
  return jsonb_build_object('status',v.status,'result',v.result,'balance',v_balance);
end $$;
