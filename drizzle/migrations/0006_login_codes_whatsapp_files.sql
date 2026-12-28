alter table public.team_members add column phone text;
grant insert (phone), update (phone) on public.team_members to authenticated;
alter table public.admin_emails add column whatsapp_phone text;

create table public.login_codes (
  id uuid primary key,
  subject_kind text not null,
  subject_id uuid not null,
  channel text not null,
  destination text not null,
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index login_codes_subject_idx on public.login_codes (subject_id, created_at desc);
alter table public.login_codes enable row level security;
revoke all on public.login_codes from anon, authenticated;
grant all on public.login_codes to service_role;

create table public.whatsapp_webhook_events (
  id uuid primary key default gen_random_uuid(),
  delivery_id text not null unique,
  event text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  processing_error text,
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now()
);
create index whatsapp_webhook_events_pending_idx on public.whatsapp_webhook_events (next_attempt_at) where processed_at is null;
alter table public.whatsapp_webhook_events enable row level security;
revoke all on public.whatsapp_webhook_events from anon, authenticated;
grant all on public.whatsapp_webhook_events to service_role;

create table public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  wa_message_id text unique,
  to_phone text not null,
  kind text not null,
  status text not null default 'accepted',
  error jsonb,
  sent_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz,
  failed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.whatsapp_messages enable row level security;
revoke all on public.whatsapp_messages from anon, authenticated;
grant all on public.whatsapp_messages to service_role;

create table public.whatsapp_status_events (
  id uuid primary key default gen_random_uuid(),
  wa_message_id text not null,
  status text not null,
  status_at timestamptz not null,
  recipient text,
  errors jsonb,
  received_at timestamptz not null default now(),
  unique (wa_message_id, status)
);
alter table public.whatsapp_status_events enable row level security;
revoke all on public.whatsapp_status_events from anon, authenticated;
grant all on public.whatsapp_status_events to service_role;

create or replace function public.apply_whatsapp_statuses(p_id text)
returns void language sql security definer set search_path = public as $$
  update public.whatsapp_messages m set
    sent_at = coalesce(m.sent_at, s.sent_at),
    delivered_at = coalesce(m.delivered_at, s.delivered_at),
    read_at = coalesce(m.read_at, s.read_at),
    failed_at = coalesce(m.failed_at, s.failed_at),
    error = coalesce(m.error, s.errors),
    status = case
      when coalesce(m.read_at, s.read_at) is not null then 'read'
      when coalesce(m.delivered_at, s.delivered_at) is not null then 'delivered'
      when coalesce(m.failed_at, s.failed_at) is not null then 'failed'
      when coalesce(m.sent_at, s.sent_at) is not null then 'sent'
      else m.status end
  from (
    select
      min(e.status_at) filter (where e.status = 'sent') as sent_at,
      min(e.status_at) filter (where e.status = 'delivered') as delivered_at,
      min(e.status_at) filter (where e.status = 'read') as read_at,
      min(e.status_at) filter (where e.status = 'failed') as failed_at,
      (array_agg(e.errors) filter (where e.status = 'failed' and e.errors is not null))[1] as errors
    from public.whatsapp_status_events e where e.wa_message_id = p_id
  ) s
  where m.wa_message_id = p_id;
$$;
revoke execute on function public.apply_whatsapp_statuses(text) from public, anon, authenticated;
grant execute on function public.apply_whatsapp_statuses(text) to service_role;

create table public.files (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  worker_id uuid references public.workers(id) on delete cascade,
  kind text not null,
  drive_file_id text not null,
  name text not null,
  mime_type text not null,
  size_bytes integer not null,
  uploaded_by uuid not null,
  created_at timestamptz not null default now()
);
create index files_contractor_idx on public.files (contractor_id);
create index files_worker_idx on public.files (worker_id);
alter table public.files enable row level security;
revoke all on public.files from anon, authenticated;
grant all on public.files to service_role;

create or replace function public.find_login_by_phone(p_last10 text)
returns table (kind text, id uuid, user_id uuid, name text, email text)
language sql stable security definer set search_path = public as $$
  select x.kind, x.id, x.user_id, x.name, x.email from (
    select 'team_member'::text as kind, tm.id, tm.user_id, tm.name, tm.email, tm.created_at
      from public.team_members tm join public.contractors c on c.id = tm.contractor_id
      where tm.status = 'active' and c.status = 'active'
        and length(p_last10) = 10
        and right(regexp_replace(coalesce(tm.phone, ''), '\D', '', 'g'), 10) = p_last10
    union all
    select 'worker'::text, w.id, w.user_id, w.name, null::text, w.created_at
      from public.workers w join public.contractors c on c.id = w.contractor_id
      where c.status = 'active'
        and length(p_last10) = 10
        and right(regexp_replace(coalesce(w.phone, ''), '\D', '', 'g'), 10) = p_last10
  ) x order by x.created_at asc limit 1;
$$;
revoke execute on function public.find_login_by_phone(text) from public, anon, authenticated;
grant execute on function public.find_login_by_phone(text) to service_role;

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
  if coalesce(new.raw_app_meta_data->>'account_type','') in ('worker', 'team_member') then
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