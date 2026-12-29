create table public.verified_sessions (
  session_id uuid primary key,
  user_id uuid not null,
  created_at timestamptz not null default now()
);
create index verified_sessions_user_idx on public.verified_sessions (user_id);
alter table public.verified_sessions enable row level security;
revoke all on public.verified_sessions from anon, authenticated;
grant all on public.verified_sessions to service_role;

create or replace function public.session_verified()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.verified_sessions v
    where v.user_id = auth.uid() and v.session_id::text = (auth.jwt() ->> 'session_id')
  )
$$;
revoke execute on function public.session_verified() from public, anon;
grant execute on function public.session_verified() to authenticated, service_role;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
    and (_role <> 'super_admin' or public.session_verified())
$$;

create index login_codes_destination_idx on public.login_codes (destination, created_at desc);