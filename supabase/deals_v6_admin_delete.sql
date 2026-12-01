-- House Junkies - /admin Delete Account (run after deals_v5_admin_accounts.sql)
--
-- Admins only (checked inside). You cannot delete your own account.
-- The person's deals are KEPT: deals.created_by is "on delete set null", so
-- they show as "House Junkies" afterward. Their admin/partner rows, sign-in
-- identities and sessions are removed with the account.

create or replace function public.admin_delete_user(p_id uuid)
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_email text;
begin
  if not public.is_admin() then
    raise exception 'Admins only.';
  end if;
  if p_id = auth.uid() then
    raise exception 'You cannot delete your own account.';
  end if;
  select u.email into v_email from auth.users u where u.id = p_id;
  if v_email is null then
    raise exception 'That account no longer exists.';
  end if;
  delete from auth.users u where u.id = p_id;
  return 'Deleted ' || v_email;
end;
$$;

grant execute on function public.admin_delete_user(uuid) to authenticated;
