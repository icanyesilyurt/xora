-- Wrapped uses the existing Supabase project. Values are integer microdollars.
create table public.xora_wrapped_settings (
  singleton boolean primary key default true check (singleton),
  individual_price_cents integer not null default 1000 check (individual_price_cents > 0),
  agency_price_cents integer not null default 800 check (agency_price_cents > 0),
  x_limit integer not null default 1500000 check (x_limit between 1 and 1500000),
  other_limit integer not null default 500000 check (other_limit between 1 and 500000),
  total_limit integer not null default 2000000 check (total_limit between 1 and 2000000),
  post_read_cost integer check (post_read_cost > 0),
  user_read_cost integer check (user_read_cost > 0),
  ai_call_ceiling integer check (ai_call_ceiling > 0),
  live_enabled boolean not null default false
);
insert into public.xora_wrapped_settings default values;

create table public.xora_wrapped_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  handle text not null check (handle ~ '^[a-z0-9_]{1,15}$'),
  season smallint not null default 2026 check (season = 2026),
  state text not null default 'awaiting_payment' check (state in ('awaiting_payment','ready','running','done','failed')),
  consent_at timestamptz not null,
  profile_id text check (profile_id is null or profile_id ~ '^[0-9]+$'),
  analysis_locale text,
  result jsonb,
  error_code text,
  created_at timestamptz not null default now(),
  unique (handle, season)
);

create table public.xora_wrapped_charges (
  id bigint generated always as identity primary key,
  job_id uuid references public.xora_wrapped_jobs(id) on delete set null,
  budget_key text not null,
  category text not null check (category in ('x','other')),
  amount integer not null check (amount >= 0),
  ceiling integer not null check (ceiling > 0 and amount <= ceiling),
  created_at timestamptz not null default now()
);
create index on public.xora_wrapped_charges (budget_key);
alter table public.xora_wrapped_settings enable row level security;
alter table public.xora_wrapped_jobs enable row level security;
alter table public.xora_wrapped_charges enable row level security;
revoke all on public.xora_wrapped_settings, public.xora_wrapped_jobs, public.xora_wrapped_charges from anon, authenticated;
grant select, update on public.xora_wrapped_settings to service_role;
grant select, insert, update, delete on public.xora_wrapped_jobs to service_role;
grant select, insert, update on public.xora_wrapped_charges to service_role;
grant usage on sequence public.xora_wrapped_charges_id_seq to service_role;

create function public.xora_wrapped_reserve(p_job uuid, p_category text, p_units integer, p_operation text)
returns table (reservation_id bigint, unit_cost integer)
language plpgsql security invoker set search_path = public as $$
declare
  job public.xora_wrapped_jobs;
  cfg public.xora_wrapped_settings;
  budget text;
  unit_price integer;
  cost bigint;
  used_x bigint;
  used_other bigint;
begin
  select * into strict job from public.xora_wrapped_jobs where id = p_job for update;
  select * into strict cfg from public.xora_wrapped_settings where singleton for share;
  if job.state <> 'running' or not cfg.live_enabled then raise exception 'wrapped_unavailable'; end if;
  if p_units is null or p_units < 1 or p_units > 500 then raise exception 'bad_request'; end if;
  case p_operation
    when 'user' then
      if p_category <> 'x' or p_units <> 1 then raise exception 'bad_request'; end if;
      unit_price := cfg.user_read_cost;
    when 'posts' then
      if p_category <> 'x' or job.profile_id is null then raise exception 'bad_request'; end if;
      unit_price := cfg.post_read_cost;
    when 'analysis' then
      if p_category <> 'other' or p_units <> 1 or job.profile_id is null then raise exception 'bad_request'; end if;
      unit_price := cfg.ai_call_ceiling;
    else raise exception 'bad_request';
  end case;
  if unit_price is null then raise exception 'wrapped_pricing_unverified'; end if;
  if job.profile_id is null then raise exception 'wrapped_profile_unavailable'; end if;
  budget := job.season || '/id/' || job.profile_id;
  perform pg_advisory_xact_lock(hashtextextended(budget, 0));
  select coalesce(sum(amount) filter (where category = 'x'),0),
         coalesce(sum(amount) filter (where category = 'other'),0)
    into used_x, used_other from public.xora_wrapped_charges
    where budget_key = budget;
  cost := p_units::bigint * unit_price;
  if used_x + used_other + cost > cfg.total_limit
    or (p_category = 'x' and used_x + cost > cfg.x_limit)
    or (p_category = 'other' and used_other + cost > cfg.other_limit) then raise exception 'wrapped_budget_exceeded'; end if;
  return query insert into public.xora_wrapped_charges as charge(job_id,budget_key,category,amount,ceiling)
    values(p_job,budget,p_category,cost,cost) returning charge.id, unit_price;
end;
$$;
revoke all on function public.xora_wrapped_reserve(uuid,text,integer,text) from public, anon, authenticated;
grant execute on function public.xora_wrapped_reserve(uuid,text,integer,text) to service_role;

create table public.xora_wrapped_agency_quotes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  handles text[] not null,
  price_cents integer not null,
  state text not null default 'consent_pending' check (state in ('consent_pending','approved','cancelled')),
  created_at timestamptz not null default now()
);
create index on public.xora_wrapped_agency_quotes (owner_id, created_at);
alter table public.xora_wrapped_agency_quotes enable row level security;
revoke all on public.xora_wrapped_agency_quotes from anon, authenticated;
grant select on public.xora_wrapped_agency_quotes to authenticated;
create policy wrapped_own_quotes on public.xora_wrapped_agency_quotes for select to authenticated using (owner_id = auth.uid());

create function public.xora_wrapped_request_quote(p_handles text[])
returns table (quote_id uuid, count_profiles integer, estimate_cents integer)
language plpgsql security definer set search_path = public as $$
declare
  caller uuid := auth.uid();
  normalized text[];
  quoted public.xora_wrapped_agency_quotes;
  price integer;
begin
  if caller is null then raise exception 'unauthorized'; end if;
  if coalesce(cardinality(p_handles),0) not between 1 and 1000 then raise exception 'bad_request'; end if;
  select array_agg(distinct h order by h) into normalized from unnest(p_handles) h;
  if cardinality(normalized) < 50 or exists (select 1 from unnest(normalized) h where h is null or h !~ '^[a-z0-9_]{1,15}$') then
    raise exception 'bad_request';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(caller::text || '/wrapped/quote',0));
  select * into quoted from public.xora_wrapped_agency_quotes where owner_id = caller and handles = normalized;
  if not found then
    if (select count(*) from public.xora_wrapped_agency_quotes where owner_id = caller and created_at >= now() - interval '24 hours') >= 5 then
      raise exception 'rate_limited';
    end if;
    select agency_price_cents into strict price from public.xora_wrapped_settings where singleton;
    insert into public.xora_wrapped_agency_quotes(owner_id,handles,price_cents)
      values(caller,normalized,price) returning * into quoted;
  end if;
  return query select quoted.id,cardinality(quoted.handles),cardinality(quoted.handles)*quoted.price_cents;
end;
$$;
revoke all on function public.xora_wrapped_request_quote(text[]) from public, anon;
grant execute on function public.xora_wrapped_request_quote(text[]) to authenticated;

create function public.xora_wrapped_admin(p_settings jsonb default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  cfg public.xora_wrapped_settings;
  counts jsonb;
  spend jsonb;
begin
  perform public.xora_require_admin();
  if p_settings is not null then
    update public.xora_wrapped_settings set
      individual_price_cents = (p_settings->>'individual_price_cents')::int,
      agency_price_cents = (p_settings->>'agency_price_cents')::int,
      x_limit = (p_settings->>'x_limit')::int,
      other_limit = (p_settings->>'other_limit')::int,
      total_limit = (p_settings->>'total_limit')::int where singleton;
  end if;
  select * into strict cfg from public.xora_wrapped_settings where singleton;
  select jsonb_object_agg(state,n) into counts from (
    select state,count(*) n from public.xora_wrapped_jobs group by state
  ) counts_by_state;
  select jsonb_build_object(
    'x',coalesce(sum(amount) filter(where category='x'),0),
    'other',coalesce(sum(amount) filter(where category='other'),0),
    'profiles',count(distinct job_id)) into spend from public.xora_wrapped_charges;
  return jsonb_build_object('settings',to_jsonb(cfg),'jobs',coalesce(counts,'{}'::jsonb),'spend',spend,
    'agency_quotes',(select count(*) from public.xora_wrapped_agency_quotes));
end;
$$;
revoke all on function public.xora_wrapped_admin(jsonb) from public, anon;
grant execute on function public.xora_wrapped_admin(jsonb) to authenticated;

create table public.xora_wrapped_payments (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.xora_wrapped_jobs(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  package_id text not null default 'wrapped_2026' check (package_id = 'wrapped_2026'),
  credits integer not null default 0 check (credits = 0),
  amount numeric(10,2) not null check (amount > 0),
  currency text not null default 'USD' check (currency = 'USD'),
  provider_token text unique,
  provider_payment_id text unique,
  status text not null default 'pending' check (status in ('pending','completed','failed')),
  created_at timestamptz not null default now()
);
create unique index xora_wrapped_one_active_checkout on public.xora_wrapped_payments(job_id) where status <> 'failed';
alter table public.xora_wrapped_payments enable row level security;
revoke all on public.xora_wrapped_payments from anon,authenticated;
grant select,update on public.xora_wrapped_payments to service_role;

create function public.xora_wrapped_begin_checkout(p_owner uuid,p_handle text,p_expected_cents integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  job public.xora_wrapped_jobs;
  purchase public.xora_wrapped_payments;
  price integer;
begin
  select * into job from public.xora_wrapped_jobs
    where owner_id=p_owner and handle=p_handle and season=2026 for update;
  if not found or job.state <> 'awaiting_payment' or job.profile_id is null or job.consent_at > now() then
    raise exception 'wrapped_payment_unavailable';
  end if;
  select individual_price_cents into price from public.xora_wrapped_settings
    where singleton and live_enabled and post_read_cost is not null and user_read_cost is not null and ai_call_ceiling is not null;
  if not found then raise exception 'wrapped_payment_unavailable'; end if;
  if price is distinct from p_expected_cents then raise exception 'wrapped_price_changed'; end if;
  insert into public.xora_wrapped_payments(job_id,user_id,amount) values(job.id,p_owner,price::numeric/100)
    returning * into purchase;
  return to_jsonb(purchase);
end;
$$;
revoke all on function public.xora_wrapped_begin_checkout(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.xora_wrapped_begin_checkout(uuid,text,integer) to service_role;

create function public.xora_wrapped_settle_checkout(p_id uuid,p_token text,p_payment_id text,p_amount numeric,p_currency text)
returns text language plpgsql security definer set search_path = public as $$
declare
  purchase public.xora_wrapped_payments;
begin
  select * into strict purchase from public.xora_wrapped_payments where id=p_id for update;
  if purchase.provider_token is null or purchase.provider_token is distinct from p_token
    or purchase.amount is distinct from p_amount or purchase.currency is distinct from p_currency
    or coalesce(p_payment_id,'')='' then raise exception 'payment_mismatch'; end if;
  if purchase.status = 'completed' and purchase.provider_payment_id = p_payment_id then return 'completed'; end if;
  if purchase.status <> 'pending' then raise exception 'purchase_not_pending'; end if;
  update public.xora_wrapped_jobs set state='ready'
    where id=purchase.job_id and owner_id=purchase.user_id and state='awaiting_payment';
  if not found then raise exception 'wrapped_payment_unavailable'; end if;
  update public.xora_wrapped_payments set status='completed',provider_payment_id=p_payment_id where id=p_id;
  return 'completed';
end;
$$;
revoke all on function public.xora_wrapped_settle_checkout(uuid,text,text,numeric,text) from public,anon,authenticated;
grant execute on function public.xora_wrapped_settle_checkout(uuid,text,text,numeric,text) to service_role;
