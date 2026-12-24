
-- ============ ROLES & PROFILES ============
create type public.app_role as enum ('super_admin','contractor','team_member','worker');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  language text not null default 'en',
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "user_roles_select_own" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- ============ PLANS ============
create table public.plans (
  code text primary key,
  name text not null,
  price_monthly integer not null default 0,
  max_workers integer,
  max_projects integer,
  max_team_members integer,
  storage_mb integer,
  advanced_reports boolean not null default false,
  sort_order integer not null default 0
);
grant select on public.plans to anon, authenticated;
grant update on public.plans to authenticated;
grant all on public.plans to service_role;
alter table public.plans enable row level security;
create policy "plans_read_all" on public.plans for select to anon, authenticated using (true);
create policy "plans_update_admin" on public.plans for update to authenticated
  using ((select public.has_role((select auth.uid()), 'super_admin')))
  with check ((select public.has_role((select auth.uid()), 'super_admin')));
insert into public.plans (code, name, price_monthly, max_workers, max_projects, max_team_members, storage_mb, advanced_reports, sort_order) values
  ('free','Free',0,10,2,0,100,false,1),
  ('basic','Basic',299,50,10,2,1024,false,2),
  ('pro','Pro',699,200,50,10,5120,true,3),
  ('business','Business',1499,null,null,null,20480,true,4);

-- ============ CONTRACTORS & TEAM ============
create table public.contractors (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique,
  business_name text not null,
  owner_name text not null default '',
  phone text,
  email text,
  address text,
  status text not null default 'active' check (status in ('active','suspended')),
  plan_code text not null default 'free' references public.plans(code),
  plan_expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index contractors_plan_idx on public.contractors (plan_code);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  user_id uuid,
  name text not null,
  email text not null,
  role text not null default 'supervisor' check (role in ('supervisor','accountant')),
  permissions jsonb not null default '{}'::jsonb,
  status text not null default 'invited' check (status in ('invited','active','disabled')),
  created_at timestamptz not null default now(),
  unique (contractor_id, email)
);
create index team_members_user_idx on public.team_members (user_id, contractor_id);

create or replace function public.current_contractor_id()
returns uuid language sql stable security definer set search_path = public as $$
  select x.id from (
    select c.id from public.contractors c where c.owner_user_id = auth.uid() and c.status = 'active'
    union all
    select tm.contractor_id from public.team_members tm
      join public.contractors c on c.id = tm.contractor_id
      where tm.user_id = auth.uid() and tm.status = 'active' and c.status = 'active'
  ) x limit 1
$$;
revoke execute on function public.current_contractor_id() from public, anon;
grant execute on function public.current_contractor_id() to authenticated, service_role;

create or replace function public.owned_contractor_id()
returns uuid language sql stable security definer set search_path = public as $$
  select c.id from public.contractors c where c.owner_user_id = auth.uid() and c.status = 'active' limit 1
$$;
revoke execute on function public.owned_contractor_id() from public, anon;
grant execute on function public.owned_contractor_id() to authenticated, service_role;

grant select on public.contractors to authenticated;
grant update (business_name, owner_name, phone, address) on public.contractors to authenticated;
grant all on public.contractors to service_role;
alter table public.contractors enable row level security;
create policy "contractors_select" on public.contractors for select to authenticated using (
  owner_user_id = (select auth.uid())
  or id = (select public.current_contractor_id())
  or (select public.has_role((select auth.uid()), 'super_admin'))
);
create policy "contractors_update_owner" on public.contractors for update to authenticated
  using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));

grant select, insert, update, delete on public.team_members to authenticated;
grant all on public.team_members to service_role;
alter table public.team_members enable row level security;
create policy "team_select" on public.team_members for select to authenticated using (
  contractor_id = (select public.current_contractor_id()) or user_id = (select auth.uid())
);
create policy "team_insert_owner" on public.team_members for insert to authenticated with check (contractor_id = (select public.owned_contractor_id()));
create policy "team_update_owner" on public.team_members for update to authenticated using (contractor_id = (select public.owned_contractor_id())) with check (contractor_id = (select public.owned_contractor_id()));
create policy "team_delete_owner" on public.team_members for delete to authenticated using (contractor_id = (select public.owned_contractor_id()));

-- ============ CLIENTS, PROJECTS, WORKERS ============
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  name text not null,
  phone text,
  address text,
  created_at timestamptz not null default now(),
  unique (id, contractor_id)
);
create index clients_contractor_idx on public.clients (contractor_id);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  client_id uuid,
  name text not null,
  location text,
  start_date date,
  end_date date,
  status text not null default 'active' check (status in ('active','completed','archived')),
  notes text,
  created_at timestamptz not null default now(),
  unique (id, contractor_id),
  foreign key (client_id, contractor_id) references public.clients(id, contractor_id)
);
create index projects_contractor_idx on public.projects (contractor_id, status);
create index projects_client_idx on public.projects (client_id);

create table public.workers (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  worker_code text not null default '',
  name text not null,
  phone text,
  address text,
  photo_url text,
  daily_rate numeric(12,2) not null default 0 check (daily_rate >= 0),
  joining_date date not null default current_date,
  status text not null default 'active' check (status in ('active','inactive')),
  user_id uuid unique,
  login_id text unique,
  created_at timestamptz not null default now(),
  unique (id, contractor_id),
  unique (contractor_id, worker_code)
);
create index workers_contractor_idx on public.workers (contractor_id, status);

create or replace function public.current_worker_id()
returns uuid language sql stable security definer set search_path = public as $$
  select w.id from public.workers w where w.user_id = auth.uid() limit 1
$$;
revoke execute on function public.current_worker_id() from public, anon;
grant execute on function public.current_worker_id() to authenticated, service_role;

create table public.worker_project_assignments (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  worker_id uuid not null,
  project_id uuid not null,
  assigned_at timestamptz not null default now(),
  unique (worker_id, project_id),
  foreign key (worker_id, contractor_id) references public.workers(id, contractor_id),
  foreign key (project_id, contractor_id) references public.projects(id, contractor_id) on delete cascade
);
create index wpa_contractor_idx on public.worker_project_assignments (contractor_id);
create index wpa_project_idx on public.worker_project_assignments (project_id);

create table public.worker_rate_history (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  worker_id uuid not null,
  rate numeric(12,2) not null check (rate >= 0),
  effective_from date not null,
  created_at timestamptz not null default now(),
  unique (worker_id, effective_from),
  foreign key (worker_id, contractor_id) references public.workers(id, contractor_id)
);
create index wrh_contractor_idx on public.worker_rate_history (contractor_id);

-- ============ ATTENDANCE ============
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  worker_id uuid not null,
  project_id uuid,
  work_date date not null,
  status text not null check (status in ('present','absent','half_day','overtime')),
  day_value numeric(4,2) not null default 0,
  overtime_hours numeric(5,2) not null default 0 check (overtime_hours >= 0 and overtime_hours <= 24),
  rate_applied numeric(12,2) not null default 0,
  amount numeric(14,2) not null default 0,
  check_in_at timestamptz,
  check_out_at timestamptz,
  source text not null default 'manual' check (source in ('manual','qr')),
  verified_by uuid,
  note text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (worker_id, work_date),
  foreign key (worker_id, contractor_id) references public.workers(id, contractor_id),
  foreign key (project_id, contractor_id) references public.projects(id, contractor_id)
);
create index attendance_contractor_date_idx on public.attendance (contractor_id, work_date desc);
create index attendance_project_idx on public.attendance (project_id);

-- ============ MONEY ============
create table public.work_adjustments (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  worker_id uuid not null,
  project_id uuid,
  adj_date date not null default current_date,
  kind text not null check (kind in ('bonus','deduction','other')),
  amount numeric(14,2) not null check (amount <> 0),
  status text not null default 'approved' check (status in ('approved','pending','rejected')),
  note text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (worker_id, contractor_id) references public.workers(id, contractor_id),
  foreign key (project_id, contractor_id) references public.projects(id, contractor_id)
);
create index adj_contractor_idx on public.work_adjustments (contractor_id, adj_date desc);
create index adj_worker_idx on public.work_adjustments (worker_id);
create index adj_project_idx on public.work_adjustments (project_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  txn_code text not null unique,
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  worker_id uuid not null,
  project_id uuid,
  payment_date date not null default current_date,
  amount numeric(14,2) not null check (amount <> 0),
  method text not null default 'cash' check (method in ('cash','bank','upi','other')),
  category text not null check (category in ('advance','installment','home_payment','home_next','home_final','travel','final_settlement','other')),
  notes text,
  reference text,
  previous_balance numeric(14,2) not null default 0,
  remaining_balance numeric(14,2) not null default 0,
  reversal_of uuid references public.payments(id),
  request_id uuid not null default gen_random_uuid(),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (contractor_id, request_id),
  foreign key (worker_id, contractor_id) references public.workers(id, contractor_id),
  foreign key (project_id, contractor_id) references public.projects(id, contractor_id)
);
create unique index payments_one_reversal_idx on public.payments (reversal_of) where reversal_of is not null;
create index payments_contractor_date_idx on public.payments (contractor_id, payment_date desc, created_at desc);
create index payments_worker_idx on public.payments (worker_id, payment_date desc);
create index payments_project_idx on public.payments (project_id);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  project_id uuid,
  expense_date date not null default current_date,
  category text not null default 'other',
  amount numeric(14,2) not null check (amount <> 0),
  method text not null default 'cash' check (method in ('cash','bank','upi','other')),
  notes text,
  reversal_of uuid references public.expenses(id),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (project_id, contractor_id) references public.projects(id, contractor_id)
);
create unique index expenses_one_reversal_idx on public.expenses (reversal_of) where reversal_of is not null;
create index expenses_contractor_idx on public.expenses (contractor_id, expense_date desc);
create index expenses_project_idx on public.expenses (project_id);

-- ============ NOTIFICATIONS, CORRECTIONS, AUDIT, CONTACT ============
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  contractor_id uuid references public.contractors(id) on delete cascade,
  kind text not null default 'info',
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_contractor_idx on public.notifications (contractor_id);
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "notifications_select_own" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications_update_own" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.attendance_corrections (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  worker_id uuid not null,
  work_date date not null,
  requested_status text not null check (requested_status in ('present','absent','half_day','overtime')),
  note text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (worker_id, contractor_id) references public.workers(id, contractor_id)
);
create index corrections_contractor_idx on public.attendance_corrections (contractor_id, status, created_at desc);
create index corrections_worker_idx on public.attendance_corrections (worker_id);
grant select, insert on public.attendance_corrections to authenticated;
grant update (status, reviewed_by, reviewed_at) on public.attendance_corrections to authenticated;
grant all on public.attendance_corrections to service_role;
alter table public.attendance_corrections enable row level security;
create policy "corrections_select" on public.attendance_corrections for select to authenticated using (
  contractor_id = (select public.current_contractor_id()) or worker_id = (select public.current_worker_id())
);
create policy "corrections_insert_worker" on public.attendance_corrections for insert to authenticated with check (
  worker_id = (select public.current_worker_id()) and status = 'pending' and reviewed_by is null
);
create policy "corrections_update_contractor" on public.attendance_corrections for update to authenticated
  using (contractor_id = (select public.current_contractor_id()))
  with check (contractor_id = (select public.current_contractor_id()));

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid references public.contractors(id) on delete cascade,
  actor_user_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
create index audit_contractor_idx on public.audit_logs (contractor_id, created_at desc);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "audit_select" on public.audit_logs for select to authenticated using (
  contractor_id = (select public.current_contractor_id())
  or (select public.has_role((select auth.uid()), 'super_admin'))
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  message text not null,
  status text not null default 'new' check (status in ('new','in_progress','closed')),
  created_at timestamptz not null default now()
);
grant insert on public.contact_messages to anon, authenticated;
grant select on public.contact_messages to authenticated;
grant update (status) on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
alter table public.contact_messages enable row level security;
create policy "contact_insert_anyone" on public.contact_messages for insert to anon, authenticated with check (
  char_length(name) between 1 and 120 and char_length(email) between 3 and 200
  and char_length(message) between 1 and 4000 and status = 'new'
);
create policy "contact_select_admin" on public.contact_messages for select to authenticated using ((select public.has_role((select auth.uid()), 'super_admin')));
create policy "contact_update_admin" on public.contact_messages for update to authenticated
  using ((select public.has_role((select auth.uid()), 'super_admin')))
  with check ((select public.has_role((select auth.uid()), 'super_admin')));

-- ============ GRANTS + RLS FOR BUSINESS TABLES ============
grant select, insert, update, delete on public.clients to authenticated;
grant select, insert, update on public.projects to authenticated;
grant select on public.workers to authenticated;
grant insert (contractor_id, worker_code, name, phone, address, photo_url, daily_rate, joining_date, status) on public.workers to authenticated;
grant update (name, phone, address, photo_url, daily_rate, joining_date, status) on public.workers to authenticated;
grant select, insert, delete on public.worker_project_assignments to authenticated;
grant select on public.worker_rate_history to authenticated;
grant select, insert, update on public.attendance to authenticated;
grant select, insert on public.work_adjustments to authenticated;
grant select, insert on public.payments to authenticated;
grant select, insert on public.expenses to authenticated;
grant all on public.clients, public.projects, public.workers, public.worker_project_assignments, public.worker_rate_history,
  public.attendance, public.work_adjustments, public.payments, public.expenses to service_role;

alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.workers enable row level security;
alter table public.worker_project_assignments enable row level security;
alter table public.worker_rate_history enable row level security;
alter table public.attendance enable row level security;
alter table public.work_adjustments enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;

-- contractor-only tables
create policy "clients_select" on public.clients for select to authenticated using (contractor_id = (select public.current_contractor_id()));
create policy "clients_insert" on public.clients for insert to authenticated with check (contractor_id = (select public.current_contractor_id()));
create policy "clients_update" on public.clients for update to authenticated using (contractor_id = (select public.current_contractor_id())) with check (contractor_id = (select public.current_contractor_id()));
create policy "clients_delete" on public.clients for delete to authenticated using (contractor_id = (select public.current_contractor_id()));

create policy "expenses_select" on public.expenses for select to authenticated using (contractor_id = (select public.current_contractor_id()));
create policy "expenses_insert" on public.expenses for insert to authenticated with check (contractor_id = (select public.current_contractor_id()));

create policy "workers_select" on public.workers for select to authenticated using (
  contractor_id = (select public.current_contractor_id()) or user_id = (select auth.uid())
);
create policy "workers_insert" on public.workers for insert to authenticated with check (contractor_id = (select public.current_contractor_id()));
create policy "workers_update" on public.workers for update to authenticated using (contractor_id = (select public.current_contractor_id())) with check (contractor_id = (select public.current_contractor_id()));

create policy "wpa_select" on public.worker_project_assignments for select to authenticated using (
  contractor_id = (select public.current_contractor_id()) or worker_id = (select public.current_worker_id())
);
create policy "wpa_insert" on public.worker_project_assignments for insert to authenticated with check (contractor_id = (select public.current_contractor_id()));
create policy "wpa_delete" on public.worker_project_assignments for delete to authenticated using (contractor_id = (select public.current_contractor_id()));

create policy "projects_select" on public.projects for select to authenticated using (
  contractor_id = (select public.current_contractor_id())
  or id in (select a.project_id from public.worker_project_assignments a where a.worker_id = (select public.current_worker_id()))
);
create policy "projects_insert" on public.projects for insert to authenticated with check (contractor_id = (select public.current_contractor_id()));
create policy "projects_update" on public.projects for update to authenticated using (contractor_id = (select public.current_contractor_id())) with check (contractor_id = (select public.current_contractor_id()));

create policy "wrh_select" on public.worker_rate_history for select to authenticated using (
  contractor_id = (select public.current_contractor_id()) or worker_id = (select public.current_worker_id())
);

create policy "attendance_select" on public.attendance for select to authenticated using (
  contractor_id = (select public.current_contractor_id()) or worker_id = (select public.current_worker_id())
);
create policy "attendance_insert" on public.attendance for insert to authenticated with check (contractor_id = (select public.current_contractor_id()));
create policy "attendance_update" on public.attendance for update to authenticated using (contractor_id = (select public.current_contractor_id())) with check (contractor_id = (select public.current_contractor_id()));

create policy "adj_select" on public.work_adjustments for select to authenticated using (
  contractor_id = (select public.current_contractor_id()) or worker_id = (select public.current_worker_id())
);
create policy "adj_insert" on public.work_adjustments for insert to authenticated with check (contractor_id = (select public.current_contractor_id()));

create policy "payments_select" on public.payments for select to authenticated using (
  contractor_id = (select public.current_contractor_id()) or worker_id = (select public.current_worker_id())
);
create policy "payments_insert" on public.payments for insert to authenticated with check (contractor_id = (select public.current_contractor_id()));

-- ============ TRIGGERS ============
-- New account: profile always; contractor business unless the account was created as a worker by the server.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  if coalesce(new.raw_app_meta_data->>'account_type','') = 'worker' then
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
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Worker ID + plan limit
create or replace function public.workers_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare lim integer; n integer;
begin
  perform pg_advisory_xact_lock(hashtext(new.contractor_id::text));
  select p.max_workers into lim from public.contractors c join public.plans p on p.code = c.plan_code where c.id = new.contractor_id;
  if lim is not null and (select count(*) from public.workers w where w.contractor_id = new.contractor_id and w.status = 'active') >= lim then
    raise exception 'PLAN_LIMIT_WORKERS';
  end if;
  if coalesce(trim(new.worker_code),'') = '' then
    select coalesce(max(substring(w.worker_code from 2)::integer), 0) + 1 into n
      from public.workers w where w.contractor_id = new.contractor_id and w.worker_code ~ '^W[0-9]{1,8}$';
    new.worker_code := 'W' || lpad(n::text, 4, '0');
  end if;
  return new;
end $$;
revoke execute on function public.workers_before_insert() from public, anon, authenticated;
create trigger workers_bi before insert on public.workers for each row execute function public.workers_before_insert();

-- Wage rate history: a new rate applies from today; earlier days keep their old rate.
create or replace function public.workers_rate_history()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.worker_rate_history (contractor_id, worker_id, rate, effective_from)
    values (new.contractor_id, new.id, new.daily_rate, new.joining_date)
    on conflict (worker_id, effective_from) do update set rate = excluded.rate;
  elsif new.daily_rate is distinct from old.daily_rate then
    insert into public.worker_rate_history (contractor_id, worker_id, rate, effective_from)
    values (new.contractor_id, new.id, new.daily_rate, current_date)
    on conflict (worker_id, effective_from) do update set rate = excluded.rate;
  end if;
  return new;
end $$;
revoke execute on function public.workers_rate_history() from public, anon, authenticated;
create trigger workers_rate_ai after insert or update of daily_rate on public.workers for each row execute function public.workers_rate_history();

create or replace function public.projects_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare lim integer;
begin
  select p.max_projects into lim from public.contractors c join public.plans p on p.code = c.plan_code where c.id = new.contractor_id;
  if lim is not null and (select count(*) from public.projects x where x.contractor_id = new.contractor_id and x.status <> 'archived') >= lim then
    raise exception 'PLAN_LIMIT_PROJECTS';
  end if;
  return new;
end $$;
revoke execute on function public.projects_before_insert() from public, anon, authenticated;
create trigger projects_bi before insert on public.projects for each row execute function public.projects_before_insert();

-- Attendance: lock in the wage rate that applied on the work date.
create or replace function public.attendance_compute()
returns trigger language plpgsql security definer set search_path = public as $$
declare r numeric;
begin
  if tg_op = 'INSERT' or new.work_date is distinct from old.work_date or new.worker_id is distinct from old.worker_id then
    select h.rate into r from public.worker_rate_history h
      where h.worker_id = new.worker_id and h.effective_from <= new.work_date
      order by h.effective_from desc limit 1;
    if r is null then
      select h.rate into r from public.worker_rate_history h where h.worker_id = new.worker_id order by h.effective_from asc limit 1;
    end if;
    if r is null then
      select w.daily_rate into r from public.workers w where w.id = new.worker_id;
    end if;
    new.rate_applied := coalesce(r, 0);
  else
    new.rate_applied := old.rate_applied;
  end if;
  new.day_value := case new.status when 'present' then 1 when 'overtime' then 1 when 'half_day' then 0.5 else 0 end;
  if new.status <> 'overtime' then new.overtime_hours := 0; end if;
  new.amount := round(new.day_value * new.rate_applied + new.overtime_hours * new.rate_applied / 8, 2);
  return new;
end $$;
revoke execute on function public.attendance_compute() from public, anon, authenticated;
create trigger attendance_biu before insert or update on public.attendance for each row execute function public.attendance_compute();

-- Labour due = labour amount + approved adjustments - payments
create or replace function public.worker_due(p_worker uuid)
returns numeric language sql stable security invoker set search_path = public as $$
  select coalesce((select sum(a.amount) from public.attendance a where a.worker_id = p_worker), 0)
       + coalesce((select sum(j.amount) from public.work_adjustments j where j.worker_id = p_worker and j.status = 'approved'), 0)
       - coalesce((select sum(p.amount) from public.payments p where p.worker_id = p_worker), 0)
$$;
revoke execute on function public.worker_due(uuid) from public, anon;
grant execute on function public.worker_due(uuid) to authenticated, service_role;

create or replace function public.payments_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare o public.payments; due numeric;
begin
  perform pg_advisory_xact_lock(hashtext(new.worker_id::text));
  if new.reversal_of is not null then
    select * into o from public.payments p where p.id = new.reversal_of;
    if o.id is null or o.contractor_id <> new.contractor_id then raise exception 'PAYMENT_NOT_FOUND'; end if;
    if o.reversal_of is not null then raise exception 'CANNOT_REVERSE_A_REVERSAL'; end if;
    new.worker_id := o.worker_id;
    new.project_id := o.project_id;
    new.category := o.category;
    new.method := o.method;
    new.amount := -o.amount;
  elsif new.amount <= 0 then
    raise exception 'AMOUNT_MUST_BE_POSITIVE';
  end if;
  new.txn_code := 'TXN-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  new.created_by := auth.uid();
  select coalesce((select sum(a.amount) from public.attendance a where a.worker_id = new.worker_id), 0)
       + coalesce((select sum(j.amount) from public.work_adjustments j where j.worker_id = new.worker_id and j.status = 'approved'), 0)
       - coalesce((select sum(p.amount) from public.payments p where p.worker_id = new.worker_id), 0)
    into due;
  new.previous_balance := due;
  new.remaining_balance := due - new.amount;
  return new;
end $$;
revoke execute on function public.payments_before_insert() from public, anon, authenticated;
create trigger payments_bi before insert on public.payments for each row execute function public.payments_before_insert();

create or replace function public.payments_notify()
returns trigger language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  select w.user_id into u from public.workers w where w.id = new.worker_id;
  if u is not null then
    insert into public.notifications (user_id, contractor_id, kind, title, body)
    values (u, new.contractor_id, case when new.reversal_of is null then 'payment' else 'payment_reversed' end,
      case when new.reversal_of is null then 'Payment received' else 'Payment reversed' end,
      new.txn_code || ' | ' || abs(new.amount)::text || ' | balance ' || new.remaining_balance::text);
  end if;
  return new;
end $$;
revoke execute on function public.payments_notify() from public, anon, authenticated;
create trigger payments_ai after insert on public.payments for each row execute function public.payments_notify();

create or replace function public.expenses_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare o public.expenses;
begin
  if new.reversal_of is not null then
    select * into o from public.expenses e where e.id = new.reversal_of;
    if o.id is null or o.contractor_id <> new.contractor_id then raise exception 'EXPENSE_NOT_FOUND'; end if;
    if o.reversal_of is not null then raise exception 'CANNOT_REVERSE_A_REVERSAL'; end if;
    new.project_id := o.project_id; new.category := o.category; new.method := o.method; new.amount := -o.amount;
  elsif new.amount <= 0 then
    raise exception 'AMOUNT_MUST_BE_POSITIVE';
  end if;
  new.created_by := auth.uid();
  return new;
end $$;
revoke execute on function public.expenses_before_insert() from public, anon, authenticated;
create trigger expenses_bi before insert on public.expenses for each row execute function public.expenses_before_insert();

-- Activity log
create or replace function public.audit_row()
returns trigger language plpgsql security definer set search_path = public as $$
declare n jsonb; o jsonb;
begin
  if tg_op <> 'DELETE' then n := to_jsonb(new); end if;
  if tg_op <> 'INSERT' then o := to_jsonb(old); end if;
  insert into public.audit_logs (contractor_id, actor_user_id, action, entity, entity_id, old_data, new_data)
  values (coalesce(n->>'contractor_id', o->>'contractor_id')::uuid, auth.uid(), lower(tg_op), tg_table_name,
          coalesce(n->>'id', o->>'id')::uuid, o, n);
  return coalesce(new, old);
end $$;
revoke execute on function public.audit_row() from public, anon, authenticated;
create trigger audit_workers after insert or update on public.workers for each row execute function public.audit_row();
create trigger audit_attendance after insert or update on public.attendance for each row execute function public.audit_row();
create trigger audit_adjustments after insert on public.work_adjustments for each row execute function public.audit_row();
create trigger audit_payments after insert on public.payments for each row execute function public.audit_row();
create trigger audit_expenses after insert on public.expenses for each row execute function public.audit_row();

-- ============ REPORTING FUNCTIONS ============
create or replace function public.worker_summaries(p_from date default null, p_to date default null, p_project uuid default null)
returns table (
  worker_id uuid, worker_code text, worker_name text, worker_status text, daily_rate numeric,
  total_days numeric, labour_amount numeric, adjustments numeric,
  advance numeric, travel numeric, home_paid numeric, home_next numeric, home_final numeric, other_paid numeric,
  total_paid numeric, due numeric
) language sql stable security invoker set search_path = public as $$
  select w.id, w.worker_code, w.name, w.status, w.daily_rate,
    coalesce(a.days, 0), coalesce(a.amt, 0), coalesce(j.amt, 0),
    coalesce(p.advance, 0), coalesce(p.travel, 0), coalesce(p.home_paid, 0), coalesce(p.home_next, 0), coalesce(p.home_final, 0), coalesce(p.other_paid, 0),
    coalesce(p.total, 0),
    coalesce(a.amt, 0) + coalesce(j.amt, 0) - coalesce(p.total, 0)
  from public.workers w
  left join lateral (
    select sum(x.day_value) as days, sum(x.amount) as amt from public.attendance x
    where x.worker_id = w.id and (p_from is null or x.work_date >= p_from) and (p_to is null or x.work_date <= p_to)
      and (p_project is null or x.project_id = p_project)
  ) a on true
  left join lateral (
    select sum(x.amount) as amt from public.work_adjustments x
    where x.worker_id = w.id and x.status = 'approved' and (p_from is null or x.adj_date >= p_from) and (p_to is null or x.adj_date <= p_to)
      and (p_project is null or x.project_id = p_project)
  ) j on true
  left join lateral (
    select
      sum(x.amount) filter (where x.category = 'advance') as advance,
      sum(x.amount) filter (where x.category = 'travel') as travel,
      sum(x.amount) filter (where x.category = 'home_payment') as home_paid,
      sum(x.amount) filter (where x.category = 'home_next') as home_next,
      sum(x.amount) filter (where x.category = 'home_final') as home_final,
      sum(x.amount) filter (where x.category in ('installment','final_settlement','other')) as other_paid,
      sum(x.amount) as total
    from public.payments x
    where x.worker_id = w.id and (p_from is null or x.payment_date >= p_from) and (p_to is null or x.payment_date <= p_to)
      and (p_project is null or x.project_id = p_project)
  ) p on true
  where p_project is null
     or exists (select 1 from public.worker_project_assignments s where s.worker_id = w.id and s.project_id = p_project)
     or a.days is not null or p.total is not null
  order by w.worker_code
$$;
revoke execute on function public.worker_summaries(date, date, uuid) from public, anon;
grant execute on function public.worker_summaries(date, date, uuid) to authenticated, service_role;

create or replace function public.worker_update_profile(p_phone text, p_address text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'UNAUTHORIZED'; end if;
  update public.workers set phone = nullif(left(trim(p_phone), 30), ''), address = nullif(left(trim(p_address), 300), '')
  where user_id = auth.uid();
end $$;
revoke execute on function public.worker_update_profile(text, text) from public, anon;
grant execute on function public.worker_update_profile(text, text) to authenticated;

-- ============ SUPER ADMIN ============
create or replace function public.admin_contractors()
returns table (
  id uuid, business_name text, owner_name text, email text, phone text, status text, plan_code text,
  plan_expires_at timestamptz, created_at timestamptz, worker_count bigint, project_count bigint
) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'super_admin') then raise exception 'FORBIDDEN'; end if;
  return query
    select c.id, c.business_name, c.owner_name, c.email, c.phone, c.status, c.plan_code, c.plan_expires_at, c.created_at,
      (select count(*) from public.workers w where w.contractor_id = c.id),
      (select count(*) from public.projects p where p.contractor_id = c.id)
    from public.contractors c order by c.created_at desc;
end $$;
revoke execute on function public.admin_contractors() from public, anon;
grant execute on function public.admin_contractors() to authenticated;

create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'super_admin') then raise exception 'FORBIDDEN'; end if;
  return jsonb_build_object(
    'contractors', (select count(*) from public.contractors),
    'active', (select count(*) from public.contractors where status = 'active'),
    'suspended', (select count(*) from public.contractors where status = 'suspended'),
    'workers', (select count(*) from public.workers),
    'projects', (select count(*) from public.projects),
    'open_messages', (select count(*) from public.contact_messages where status <> 'closed'),
    'plans', (select coalesce(jsonb_agg(jsonb_build_object('plan', x.plan_code, 'count', x.n)), '[]'::jsonb)
              from (select plan_code, count(*) as n from public.contractors group by plan_code) x),
    'signups', (select coalesce(jsonb_agg(jsonb_build_object('month', x.m, 'count', x.n) order by x.m), '[]'::jsonb)
              from (select to_char(date_trunc('month', created_at), 'YYYY-MM') as m, count(*) as n
                    from public.contractors where created_at >= date_trunc('month', now()) - interval '5 months' group by 1) x)
  );
end $$;
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;

create or replace function public.admin_set_contractor(p_id uuid, p_status text, p_plan text, p_expires timestamptz)
returns void language plpgsql security definer set search_path = public as $$
declare o public.contractors;
begin
  if not public.has_role(auth.uid(), 'super_admin') then raise exception 'FORBIDDEN'; end if;
  select * into o from public.contractors where id = p_id;
  if o.id is null then raise exception 'NOT_FOUND'; end if;
  update public.contractors set status = p_status, plan_code = p_plan, plan_expires_at = p_expires where id = p_id;
  insert into public.audit_logs (contractor_id, actor_user_id, action, entity, entity_id, old_data, new_data)
  values (p_id, auth.uid(), 'admin_update', 'contractors', p_id,
    jsonb_build_object('status', o.status, 'plan_code', o.plan_code, 'plan_expires_at', o.plan_expires_at),
    jsonb_build_object('status', p_status, 'plan_code', p_plan, 'plan_expires_at', p_expires));
end $$;
revoke execute on function public.admin_set_contractor(uuid, text, text, timestamptz) from public, anon;
grant execute on function public.admin_set_contractor(uuid, text, text, timestamptz) to authenticated;
