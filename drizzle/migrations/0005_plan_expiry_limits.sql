create or replace function public.projects_before_insert()
returns trigger language plpgsql security definer set search_path to 'public'
as $function$
declare lim integer;
begin
  select p.max_projects into lim from public.contractors c
    join public.plans p on p.code = case when c.plan_expires_at is not null and c.plan_expires_at < now() then 'free' else c.plan_code end
    where c.id = new.contractor_id;
  if lim is not null and (select count(*) from public.projects x where x.contractor_id = new.contractor_id and x.status <> 'archived') >= lim then
    raise exception 'PLAN_LIMIT_PROJECTS';
  end if;
  return new;
end $function$;

create or replace function public.workers_before_insert()
returns trigger language plpgsql security definer set search_path to 'public'
as $function$
declare lim integer; n integer;
begin
  perform pg_advisory_xact_lock(hashtext(new.contractor_id::text));
  select p.max_workers into lim from public.contractors c
    join public.plans p on p.code = case when c.plan_expires_at is not null and c.plan_expires_at < now() then 'free' else c.plan_code end
    where c.id = new.contractor_id;
  if lim is not null and (select count(*) from public.workers w where w.contractor_id = new.contractor_id and w.status = 'active') >= lim then
    raise exception 'PLAN_LIMIT_WORKERS';
  end if;
  if coalesce(trim(new.worker_code),'') = '' then
    select coalesce(max(substring(w.worker_code from 2)::integer), 0) + 1 into n
      from public.workers w where w.contractor_id = new.contractor_id and w.worker_code ~ '^W[0-9]{1,8}$';
    new.worker_code := 'W' || lpad(n::text, 4, '0');
  end if;
  return new;
end $function$;

create index subscriptions_plan_code on public.subscriptions (plan_code);