
revoke all on all tables in schema public from anon, authenticated;

grant select on public.plans to anon, authenticated;
grant update on public.plans to authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select on public.contact_messages to authenticated;
grant update (status) on public.contact_messages to authenticated;

grant select, insert on public.profiles to authenticated;
grant update (full_name, phone, language) on public.profiles to authenticated;
grant select on public.user_roles to authenticated;

grant select on public.contractors to authenticated;
grant update (business_name, owner_name, phone, address) on public.contractors to authenticated;
grant select, delete on public.team_members to authenticated;
grant insert (contractor_id, name, email, role, permissions) on public.team_members to authenticated;
grant update (name, role, permissions, status) on public.team_members to authenticated;

grant select, insert, update, delete on public.clients to authenticated;
grant select, insert on public.projects to authenticated;
grant update (client_id, name, location, start_date, end_date, status, notes) on public.projects to authenticated;
grant select on public.workers to authenticated;
grant insert (contractor_id, worker_code, name, phone, address, photo_url, daily_rate, joining_date, status) on public.workers to authenticated;
grant update (name, phone, address, photo_url, daily_rate, joining_date, status) on public.workers to authenticated;
grant select, insert, delete on public.worker_project_assignments to authenticated;
grant select on public.worker_rate_history to authenticated;

grant select on public.attendance to authenticated;
grant insert (contractor_id, worker_id, project_id, work_date, status, overtime_hours, note) on public.attendance to authenticated;
grant update (project_id, status, overtime_hours, note) on public.attendance to authenticated;

grant select on public.work_adjustments to authenticated;
grant insert (contractor_id, worker_id, project_id, adj_date, kind, amount, note) on public.work_adjustments to authenticated;
grant select on public.payments to authenticated;
grant insert (txn_code, contractor_id, worker_id, project_id, payment_date, amount, method, category, notes, reference, reversal_of, request_id) on public.payments to authenticated;
grant select on public.expenses to authenticated;
grant insert (contractor_id, project_id, expense_date, category, amount, method, notes, reversal_of) on public.expenses to authenticated;

grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select on public.attendance_corrections to authenticated;
grant insert (contractor_id, worker_id, work_date, requested_status, note) on public.attendance_corrections to authenticated;
grant update (status, reviewed_by, reviewed_at) on public.attendance_corrections to authenticated;
grant select on public.audit_logs to authenticated;

-- A second lock that does not depend on grants: protected columns cannot be changed by app users.
create or replace function public.guard_protected_columns()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_table_name = 'contractors' and (new.status is distinct from old.status or new.plan_code is distinct from old.plan_code
        or new.plan_expires_at is distinct from old.plan_expires_at or new.owner_user_id is distinct from old.owner_user_id) then
      raise exception 'FORBIDDEN_COLUMN';
    end if;
    if tg_table_name = 'workers' and (new.user_id is distinct from old.user_id or new.login_id is distinct from old.login_id
        or new.contractor_id is distinct from old.contractor_id or new.worker_code is distinct from old.worker_code) then
      raise exception 'FORBIDDEN_COLUMN';
    end if;
  end if;
  return new;
end $$;
create trigger contractors_guard before update on public.contractors for each row execute function public.guard_protected_columns();
create trigger workers_guard before update on public.workers for each row execute function public.guard_protected_columns();

create or replace function public.forbid_change()
returns trigger language plpgsql set search_path = public as $$
begin
  raise exception 'FINANCIAL_RECORDS_CANNOT_BE_CHANGED';
end $$;
create trigger payments_no_change before update or delete on public.payments for each row execute function public.forbid_change();
create trigger expenses_no_change before update or delete on public.expenses for each row execute function public.forbid_change();
create trigger adjustments_no_change before update or delete on public.work_adjustments for each row execute function public.forbid_change();
