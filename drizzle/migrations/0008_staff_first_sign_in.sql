create or replace function public.find_login_by_phone(p_last10 text)
returns table (kind text, id uuid, user_id uuid, name text, email text)
language sql stable security definer set search_path = public as $$
  select x.kind, x.id, x.user_id, x.name, x.email from (
    select 'team_member'::text as kind, tm.id, tm.user_id, tm.name, tm.email, tm.created_at
      from public.team_members tm join public.contractors c on c.id = tm.contractor_id
      where tm.status in ('active', 'invited') and c.status = 'active'
        and length(p_last10) = 10
        and right(regexp_replace(coalesce(tm.phone, ''), '\D', '', 'g'), 10) = p_last10
    union all
    select 'worker'::text, w.id, w.user_id, w.name, null::text, w.created_at
      from public.workers w join public.contractors c on c.id = w.contractor_id
      where c.status = 'active' and w.status = 'active'
        and length(p_last10) = 10
        and right(regexp_replace(coalesce(w.phone, ''), '\D', '', 'g'), 10) = p_last10
  ) x order by x.created_at asc limit 1;
$$;
revoke execute on function public.find_login_by_phone(text) from public, anon, authenticated;
grant execute on function public.find_login_by_phone(text) to service_role;