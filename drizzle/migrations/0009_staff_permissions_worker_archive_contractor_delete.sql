-- Workers: archive status, phone rules
alter table public.workers drop constraint workers_status_check;
alter table public.workers add constraint workers_status_check check (status in ('active', 'inactive', 'archived'));

create or replace function public.phone_last10(p text)
returns text language sql immutable set search_path = public as $$
  select nullif(right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 10), '')
$$;

create unique index workers_phone_unique_idx on public.workers (contractor_id, public.phone_last10(phone))
  where phone is not null and status <> 'archived';

create or replace function public.workers_check_phone()
returns trigger language plpgsql set search_path = public as $$
declare d text;
begin
  if new.phone is not null and (tg_op = 'INSERT' or new.phone is distinct from old.phone) then
    d := regexp_replace(new.phone, '\D', '', 'g');
    if length(d) < 10 or length(d) > 15 then raise exception 'INVALID_PHONE'; end if;
  end if;
  return new;
end $$;

create trigger workers_phone_check before insert or update on public.workers
  for each row execute function public.workers_check_phone();

-- Staff: extra fields, one phone per business, server-only writes
alter table public.team_members
  add column designation text,
  add column joining_date date,
  add column must_change_password boolean not null default false;

create unique index team_members_phone_unique_idx on public.team_members (contractor_id, public.phone_last10(phone))
  where phone is not null;

drop policy team_insert_owner on public.team_members;
drop policy team_update_owner on public.team_members;
drop policy team_delete_owner on public.team_members;
revoke insert, update, delete on public.team_members from authenticated;

-- A worker's access needs an active worker record in an active business
create or replace function public.current_worker_id()
returns uuid language sql stable security definer set search_path = public as $$
  select w.id from public.workers w
    join public.contractors c on c.id = w.contractor_id
    where w.user_id = auth.uid() and w.status = 'active' and c.status = 'active' limit 1
$$;

-- Staff permissions: owners may do everything, staff only what their permission allows
create or replace function public.staff_can(p text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.contractors c where c.owner_user_id = auth.uid() and c.status = 'active')
      or exists (
        select 1 from public.team_members tm
          join public.contractors c on c.id = tm.contractor_id
          where tm.user_id = auth.uid() and tm.status = 'active' and c.status = 'active'
            and tm.permissions -> p = 'true'::jsonb)
$$;
revoke execute on function public.staff_can(text) from public, anon;
grant execute on function public.staff_can(text) to authenticated, service_role;

alter policy workers_insert on public.workers
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')));
alter policy workers_update on public.workers
  using (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')))
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')));

alter policy projects_insert on public.projects
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')));
alter policy projects_update on public.projects
  using (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')))
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')));

alter policy clients_insert on public.clients
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')));
alter policy clients_update on public.clients
  using (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')))
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')));
alter policy clients_delete on public.clients
  using (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')));

alter policy wpa_insert on public.worker_project_assignments
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')));
alter policy wpa_delete on public.worker_project_assignments
  using (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('workers')));

alter policy attendance_insert on public.attendance
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('attendance')));
alter policy attendance_update on public.attendance
  using (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('attendance')))
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('attendance')));
alter policy corrections_update_contractor on public.attendance_corrections
  using (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('attendance')))
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('attendance')));

alter policy payments_insert on public.payments
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('payments')));
alter policy expenses_insert on public.expenses
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('payments')));
alter policy adj_insert on public.work_adjustments
  with check (contractor_id = (select public.current_contractor_id()) and (select public.staff_can('payments')));

-- Sign-in by phone: workers only; up to two matches so an ambiguous number can be refused
create or replace function public.find_login_by_phone(p_last10 text)
returns table(kind text, id uuid, user_id uuid, name text, email text)
language sql stable security definer set search_path = public as $$
  select 'worker'::text, w.id, w.user_id, w.name, null::text
    from public.workers w join public.contractors c on c.id = w.contractor_id
    where c.status = 'active' and w.status = 'active'
      and length(p_last10) = 10
      and public.phone_last10(w.phone) = p_last10
    order by w.created_at asc limit 2;
$$;

-- Financial records stay undeletable, except while a Super Admin erases a whole business
create or replace function public.forbid_change()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'DELETE' and current_setting('hisabbook.erase', true) = 'on'
     and current_user not in ('authenticated', 'anon') then
    return old;
  end if;
  raise exception 'FINANCIAL_RECORDS_CANNOT_BE_CHANGED';
end $$;

create or replace function public.contractor_impact(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'workers', (select count(*) from public.workers where contractor_id = p_id),
    'staff', (select count(*) from public.team_members where contractor_id = p_id),
    'projects', (select count(*) from public.projects where contractor_id = p_id),
    'attendance', (select count(*) from public.attendance where contractor_id = p_id),
    'payments', (select count(*) from public.payments where contractor_id = p_id),
    'payments_total', (select coalesce(sum(amount), 0) from public.payments where contractor_id = p_id),
    'expenses', (select count(*) from public.expenses where contractor_id = p_id),
    'open_subscriptions', (select count(*) from public.subscriptions
        where contractor_id = p_id and status in ('created', 'authenticated', 'active', 'pending', 'halted')),
    'logins', 1 + (select count(*) from public.workers where contractor_id = p_id and user_id is not null)
                + (select count(*) from public.team_members where contractor_id = p_id and user_id is not null))
$$;
revoke execute on function public.contractor_impact(uuid) from public, anon, authenticated;
grant execute on function public.contractor_impact(uuid) to service_role;

create or replace function public.admin_contractor_impact(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'super_admin') then raise exception 'FORBIDDEN'; end if;
  return public.contractor_impact(p_id);
end $$;
revoke execute on function public.admin_contractor_impact(uuid) from public, anon;
grant execute on function public.admin_contractor_impact(uuid) to authenticated, service_role;

-- Erases one business. Called only by the server after it has checked the Super Admin; returns the sign-ins to remove.
create or replace function public.admin_delete_contractor(p_id uuid, p_actor uuid)
returns uuid[] language plpgsql security definer set search_path = public as $$
declare c public.contractors; ids uuid[]; summary jsonb;
begin
  if not exists (select 1 from public.user_roles r where r.user_id = p_actor and r.role = 'super_admin') then
    raise exception 'FORBIDDEN';
  end if;
  select * into c from public.contractors where id = p_id for update;
  if c.id is null then raise exception 'NOT_FOUND'; end if;
  summary := public.contractor_impact(p_id)
    || jsonb_build_object('business_name', c.business_name, 'email', c.email);
  select coalesce(array_agg(distinct x.u), '{}') into ids from (
    select c.owner_user_id as u
    union all select w.user_id from public.workers w where w.contractor_id = p_id and w.user_id is not null
    union all select t.user_id from public.team_members t where t.contractor_id = p_id and t.user_id is not null
  ) x where not exists (select 1 from public.user_roles r where r.user_id = x.u and r.role = 'super_admin');

  perform set_config('hisabbook.erase', 'on', true);
  delete from public.login_codes l where l.subject_id = any(ids)
    or l.subject_id in (select w.id from public.workers w where w.contractor_id = p_id)
    or l.subject_id in (select t.id from public.team_members t where t.contractor_id = p_id);
  delete from public.verified_sessions v where v.user_id = any(ids);
  delete from public.notifications n where n.contractor_id = p_id or n.user_id = any(ids);
  delete from public.files f where f.contractor_id = p_id;
  delete from public.audit_logs a where a.contractor_id = p_id;
  delete from public.attendance_corrections x where x.contractor_id = p_id;
  delete from public.attendance x where x.contractor_id = p_id;
  delete from public.payments x where x.contractor_id = p_id;
  delete from public.expenses x where x.contractor_id = p_id;
  delete from public.work_adjustments x where x.contractor_id = p_id;
  delete from public.worker_project_assignments x where x.contractor_id = p_id;
  delete from public.worker_rate_history x where x.contractor_id = p_id;
  delete from public.workers x where x.contractor_id = p_id;
  delete from public.projects x where x.contractor_id = p_id;
  delete from public.clients x where x.contractor_id = p_id;
  delete from public.team_members x where x.contractor_id = p_id;
  delete from public.subscriptions x where x.contractor_id = p_id;
  delete from public.contractors x where x.id = p_id;
  perform set_config('hisabbook.erase', 'off', true);

  insert into public.audit_logs (contractor_id, actor_user_id, action, entity, entity_id, old_data)
  values (null, p_actor, 'admin_delete', 'contractors', p_id, summary);
  return ids;
end $$;
revoke execute on function public.admin_delete_contractor(uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_delete_contractor(uuid, uuid) to service_role;

-- Super Admin lists: every staff member, worker and sign-in without a workspace
create or replace function public.admin_accounts()
returns table(kind text, id uuid, contractor_id uuid, business_name text, name text, phone text, email text,
              role text, status text, has_login boolean, created_at timestamptz, issue text)
language sql stable security definer set search_path = public as $$
  select x.* from (
    select 'worker'::text, w.id, w.contractor_id, c.business_name, w.name, w.phone, null::text,
           w.worker_code, w.status, w.user_id is not null, w.created_at,
           case
             when w.phone is null then 'no_phone'
             when w.status = 'active' and exists (
               select 1 from public.workers o where o.id <> w.id and o.status = 'active'
                 and public.phone_last10(o.phone) = public.phone_last10(w.phone)) then 'shared_phone'
           end
      from public.workers w join public.contractors c on c.id = w.contractor_id
    union all
    select 'staff'::text, t.id, t.contractor_id, c.business_name, t.name, t.phone, t.email,
           t.role, t.status, t.user_id is not null, t.created_at,
           case when t.user_id is null then 'no_login' end
      from public.team_members t join public.contractors c on c.id = t.contractor_id
    union all
    select 'orphan'::text, u.id, null::uuid, null::text, coalesce(p.full_name, ''), null::text, u.email::text,
           null::text, 'active'::text, true, u.created_at, 'no_workspace'
      from auth.users u left join public.profiles p on p.id = u.id
      where not exists (select 1 from public.contractors c where c.owner_user_id = u.id)
        and not exists (select 1 from public.workers w where w.user_id = u.id)
        and not exists (select 1 from public.team_members t where t.user_id = u.id)
        and not exists (select 1 from public.user_roles r where r.user_id = u.id and r.role = 'super_admin')
  ) x
  where (select public.has_role((select auth.uid()), 'super_admin'))
  order by 11 desc limit 2000
$$;
revoke execute on function public.admin_accounts() from public, anon;
grant execute on function public.admin_accounts() to authenticated, service_role;