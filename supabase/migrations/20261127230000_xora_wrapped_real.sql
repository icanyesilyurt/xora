-- Wrapped joins the existing REAL ledger and credit catalog.
alter table public.real_requests drop constraint real_requests_mode_check, drop constraint real_requests_cost_check;
alter table public.real_requests
  add constraint real_requests_mode_check check (mode in ('mirror','stalk','match','wrapped')),
  add constraint real_requests_cost_check check (cost in (5,10,30));
alter table public.credit_transactions drop constraint credit_transactions_type_check;
alter table public.credit_transactions add constraint credit_transactions_type_check
  check (type in ('signup_bonus','purchase','mirror','stalk','match','wrapped','refund','adjustment'));

create or replace function public.xora_begin_real(p_user_id uuid,p_reference text,p_mode text,p_locale text,p_handles jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v real_requests%rowtype; v_cost integer; v_balance integer;
begin
  if p_reference is null or p_reference !~ '^[a-zA-Z0-9_-]{8,80}$' or p_mode not in ('mirror','stalk','match','wrapped')
     or p_locale not in ('tr','en','es','pt','it','fr','de','ru','ja','ko','zh','ar','id','th') then raise exception 'bad_request'; end if;
  if p_handles is null or jsonb_typeof(p_handles)<>'array' or jsonb_array_length(p_handles)<>(case when p_mode='match' then 2 else 1 end) then raise exception 'bad_request'; end if;
  if exists(select 1 from jsonb_array_elements_text(p_handles) h where h !~ '^[a-z0-9_]{1,15}$') then raise exception 'bad_request'; end if;
  if p_mode='match' and p_handles->>0=p_handles->>1 then raise exception 'bad_request'; end if;
  select credit_balance into v_balance from public.users where id=p_user_id for update;
  if not found then raise exception 'user_not_found'; end if;
  select * into v from public.real_requests where user_id=p_user_id and reference=p_reference for update;
  if found then
    if v.mode<>p_mode or v.locale<>p_locale or v.handles<>p_handles then raise exception 'request_conflict'; end if;
    return jsonb_build_object('status',v.status,'result',v.result,'balance',v_balance);
  end if;
  v_cost=case when p_mode='wrapped' then 30 when p_mode='match' then 10 else 5 end;
  v_balance=public.xora_reconcile_credit_change(p_user_id,p_mode,-v_cost,'real:'||p_reference,'real:'||p_reference,jsonb_build_object('tier','real'));
  insert into public.real_requests(user_id,reference,mode,locale,handles,cost,status)
    values(p_user_id,p_reference,p_mode,p_locale,p_handles,v_cost,'pending');
  return jsonb_build_object('status','claimed','balance',v_balance);
end $$;


create or replace function public.xora_credit_package(p_package_id text)
returns table(package_id text, credits integer, amount numeric(10,2), currency text)
language sql immutable set search_path=public as $$
  select c.package_id, c.credits, c.amount, c.currency from (values
    ('starter', 10, 149.00::numeric(10,2), 'TRY'),
    ('popular', 20, 279.00::numeric(10,2), 'TRY'),
    ('value', 50, 599.00::numeric(10,2), 'TRY'),
    ('professional', 300, 2999.00::numeric(10,2), 'TRY'),
    ('starter_usd', 10, 3.99::numeric(10,2), 'USD'),
    ('popular_usd', 20, 7.49::numeric(10,2), 'USD'),
    ('value_usd', 50, 14.99::numeric(10,2), 'USD'),
    ('professional_usd', 300, 79.99::numeric(10,2), 'USD'),
    ('wrapped_credit_usd', 30, 10.00::numeric(10,2), 'USD')
  ) as c(package_id, credits, amount, currency)
  where c.package_id = p_package_id
$$;

revoke all on function public.xora_credit_package(text) from public, anon, authenticated;
grant execute on function public.xora_credit_package(text) to service_role;

-- Keep prior records intact while retiring the old order/checkout entry points.
revoke execute on function public.xora_wrapped_create_order(uuid,text,text) from service_role;
revoke execute on function public.xora_wrapped_begin_checkout(uuid,text,integer) from service_role;
revoke execute on function public.xora_wrapped_settle_checkout(uuid,text,text,numeric,text) from service_role;
revoke execute on function public.xora_wrapped_reserve(uuid,text,integer,text) from service_role;

create or replace function public.xora_wrapped_admin(p_settings jsonb default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare cfg public.xora_wrapped_settings; counts jsonb;
begin
  perform public.xora_require_admin();
  if p_settings is not null then
    update public.xora_wrapped_settings set
      agency_price_cents = (p_settings->>'agency_price_cents')::int,
      x_limit = (p_settings->>'x_limit')::int,
      other_limit = (p_settings->>'other_limit')::int,
      total_limit = (p_settings->>'total_limit')::int
    where singleton;
  end if;
  select * into strict cfg from public.xora_wrapped_settings where singleton;
  select jsonb_object_agg(status,n) into counts from (
    select status,count(*) n from public.real_requests where mode='wrapped' group by status
  ) by_status;
  return jsonb_build_object('settings',to_jsonb(cfg),'jobs',coalesce(counts,'{}'::jsonb),
    'agency_quotes',(select count(*) from public.xora_wrapped_agency_quotes));
end;
$$;
