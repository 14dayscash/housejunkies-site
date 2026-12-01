-- House Junkies - /admin Add Account and Edit Account (run after deals_v4_partners.sql)
--
-- One function does both. Only admins can run it (checked inside).
-- p_id null = create a new account. p_id set = edit that account.
-- p_password blank on an edit = keep the current password.
-- Note: parameters are prefixed p_ on purpose. A parameter named like a
-- column (e.g. "email") gets read as the column and matches every row.

create or replace function public.admin_save_user(
  p_id uuid,
  p_name text,
  p_email text,
  p_password text,
  p_partner boolean,
  p_admin boolean
)
returns uuid
language plpgsql
security definer
set search_path = public, auth, extensions, private
as $$
declare
  v_id uuid := p_id;
  v_email text := lower(trim(coalesce(p_email, '')));
  v_name text := trim(coalesce(p_name, ''));
  v_pw text := coalesce(p_password, '');
begin
  if not public.is_admin() then
    raise exception 'Admins only.';
  end if;
  if v_name = '' then
    raise exception 'Enter a name.';
  end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Enter a valid email.';
  end if;
  if p_partner and p_admin then
    raise exception 'A partner account cannot be an admin.';
  end if;
  if v_pw <> '' and length(v_pw) < 6 then
    raise exception 'Password must be at least 6 characters.';
  end if;
  if exists (select 1 from auth.users u where u.email = v_email and u.id is distinct from v_id) then
    raise exception 'That email already has an account.';
  end if;

  if v_id is null then
    if v_pw = '' then
      raise exception 'Enter a password for the new account.';
    end if;
    perform private.add_team_user(v_name, v_email, v_pw);
    select u.id into v_id from auth.users u where u.email = v_email;
  else
    if v_id = auth.uid() and not p_admin then
      raise exception 'You cannot remove your own admin access.';
    end if;
    update auth.users u
      set email = v_email,
          raw_user_meta_data = coalesce(u.raw_user_meta_data, '{}'::jsonb)
            || jsonb_build_object('display_name', v_name, 'full_name', v_name),
          encrypted_password = case when v_pw <> '' then extensions.crypt(v_pw, extensions.gen_salt('bf')) else u.encrypted_password end,
          updated_at = now()
      where u.id = v_id;
    update auth.identities i
      set identity_data = i.identity_data || jsonb_build_object('email', v_email)
      where i.user_id = v_id and i.provider = 'email';
  end if;

  if p_partner then
    insert into public.partners (user_id) values (v_id) on conflict (user_id) do nothing;
  else
    delete from public.partners p where p.user_id = v_id;
  end if;

  if p_admin then
    insert into public.admins (user_id) values (v_id) on conflict (user_id) do nothing;
  else
    delete from public.admins a where a.user_id = v_id;
  end if;

  return v_id;
end;
$$;

grant execute on function public.admin_save_user(uuid, text, text, text, boolean, boolean) to authenticated;
