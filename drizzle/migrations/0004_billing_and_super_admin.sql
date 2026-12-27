create table public.razorpay_plans (
  id uuid primary key default gen_random_uuid(),
  plan_code text not null references public.plans(code),
  mode text not null check (mode in ('test','live')),
  price_monthly integer not null check (price_monthly > 0),
  razorpay_plan_id text not null unique,
  created_at timestamptz not null default now(),
  unique (plan_code, mode, price_monthly)
);
grant all on public.razorpay_plans to service_role;
alter table public.razorpay_plans enable row level security;

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  plan_code text not null references public.plans(code),
  mode text not null check (mode in ('test','live')),
  razorpay_subscription_id text not null unique,
  razorpay_plan_id text not null,
  status text not null default 'created',
  current_end timestamptz,
  cancel_at_cycle_end boolean not null default false,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index subscriptions_one_open on public.subscriptions (contractor_id, plan_code, mode) where status = 'created';
create index subscriptions_contractor on public.subscriptions (contractor_id, created_at desc);
grant select on public.subscriptions to authenticated;
grant all on public.subscriptions to service_role;
alter table public.subscriptions enable row level security;
create policy subscriptions_select on public.subscriptions for select to authenticated
using (
  exists (select 1 from public.contractors c where c.id = contractor_id and c.owner_user_id = (select auth.uid()))
  or (select public.has_role((select auth.uid()), 'super_admin'::public.app_role))
);

create table public.admin_emails (email text primary key check (email = lower(email)));
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;
insert into public.admin_emails (email) values ('sahidaktar947@gmail.com');

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  if coalesce(new.raw_app_meta_data->>'account_type','') = 'worker' then
    return new;
  end if;
  if exists (select 1 from public.admin_emails a where a.email = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'super_admin') on conflict do nothing;
    return new;
  end if;
  insert into public.contractors (owner_user_id, business_name, owner_name, phone, email)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'business_name'),''), 'My Business'),
    coalesce(new.raw_user_meta_data->>'full_name',''),
    new.raw_user_meta_data->>'phone',
    new.email
  ) on conflict (owner_user_id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'contractor') on conflict do nothing;
  return new;
end $function$;

insert into public.user_roles (user_id, role)
select u.id, 'super_admin'::public.app_role from auth.users u
join public.admin_emails a on a.email = lower(u.email)
on conflict do nothing;