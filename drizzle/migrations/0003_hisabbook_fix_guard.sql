
drop trigger if exists contractors_guard on public.contractors;
drop trigger if exists workers_guard on public.workers;
drop function if exists public.guard_protected_columns();

create or replace function public.guard_contractor_columns()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and (new.status is distinct from old.status or new.plan_code is distinct from old.plan_code
      or new.plan_expires_at is distinct from old.plan_expires_at or new.owner_user_id is distinct from old.owner_user_id) then
    raise exception 'FORBIDDEN_COLUMN';
  end if;
  return new;
end $$;
create trigger contractors_guard before update on public.contractors for each row execute function public.guard_contractor_columns();

create or replace function public.guard_worker_columns()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and (new.user_id is distinct from old.user_id or new.login_id is distinct from old.login_id
      or new.contractor_id is distinct from old.contractor_id or new.worker_code is distinct from old.worker_code) then
    raise exception 'FORBIDDEN_COLUMN';
  end if;
  return new;
end $$;
create trigger workers_guard before update on public.workers for each row execute function public.guard_worker_columns();
