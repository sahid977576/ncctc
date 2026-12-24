
create index attendance_worker_contractor_idx on public.attendance (worker_id, contractor_id);
create index attendance_project_contractor_idx on public.attendance (project_id, contractor_id);
create index corrections_worker_contractor_idx on public.attendance_corrections (worker_id, contractor_id);
create index expenses_project_contractor_idx on public.expenses (project_id, contractor_id);
create index payments_project_contractor_idx on public.payments (project_id, contractor_id);
create index payments_worker_contractor_idx on public.payments (worker_id, contractor_id);
create index adj_worker_contractor_idx on public.work_adjustments (worker_id, contractor_id);
create index adj_project_contractor_idx on public.work_adjustments (project_id, contractor_id);
create index wpa_worker_contractor_idx on public.worker_project_assignments (worker_id, contractor_id);
create index wpa_project_contractor_idx on public.worker_project_assignments (project_id, contractor_id);
create index wrh_worker_contractor_idx on public.worker_rate_history (worker_id, contractor_id);
create index projects_client_contractor_idx on public.projects (client_id, contractor_id);

create or replace function public.daily_labour(p_from date, p_to date)
returns table (work_date date, total_days numeric, labour_amount numeric, present_count bigint)
language sql stable security invoker set search_path = public as $$
  select a.work_date, sum(a.day_value), sum(a.amount), count(*) filter (where a.status <> 'absent')
  from public.attendance a
  where a.work_date >= p_from and a.work_date <= p_to
  group by a.work_date order by a.work_date
$$;
revoke execute on function public.daily_labour(date, date) from public, anon;
grant execute on function public.daily_labour(date, date) to authenticated, service_role;

create or replace function public.project_summaries()
returns table (project_id uuid, worker_count bigint, labour_amount numeric, paid numeric, expenses numeric)
language sql stable security invoker set search_path = public as $$
  select p.id,
    (select count(*) from public.worker_project_assignments s where s.project_id = p.id),
    coalesce((select sum(a.amount) from public.attendance a where a.project_id = p.id), 0),
    coalesce((select sum(x.amount) from public.payments x where x.project_id = p.id), 0),
    coalesce((select sum(e.amount) from public.expenses e where e.project_id = p.id), 0)
  from public.projects p
$$;
revoke execute on function public.project_summaries() from public, anon;
grant execute on function public.project_summaries() to authenticated, service_role;
