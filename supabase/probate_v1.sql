-- House Junkies - /hj-probate probate case suite (run after deals_v6_admin_delete.sql)
--
-- Only people on the probate list can read or write anything here (checked by
-- the database). The list starts with Dominic and Abel. Add more from /admin
-- (Probate Access switch) or in the SQL editor:
--   select private.make_probate_member('email@example.com');
-- Note: helper parameters use $1 on purpose. A parameter named "email" would
-- be read as the auth.users.email column and match every user.

-- 1. Who can use the probate suite
create table if not exists public.probate_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.probate_members enable row level security;
create policy "probate_members_read_self" on public.probate_members
  for select to authenticated using (user_id = auth.uid());

create or replace function public.is_probate_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.probate_members m where m.user_id = auth.uid());
$$;
grant execute on function public.is_probate_member() to authenticated;

-- 2. Cases (one per estate / property under contract)
create table if not exists public.probate_cases (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  status text not null default 'Under Contract'
    check (status in ('Under Contract', 'Petition Filed', 'Letters Issued', 'Notice Period',
                      'Court Confirmation', 'Escrow Opened', 'Closed', 'On Hold', 'Cancelled')),
  -- property
  property_address text not null,
  apn text,
  county text,
  property_type text,
  occupancy text,
  property_notes text,
  -- estate and court
  decedent_name text,
  date_of_death date,
  case_number text,
  court text,
  authority text,          -- Full IAEA / Limited IAEA / Court Supervised / Trust / Unknown
  letters_issued_date date,
  -- seller / personal representative
  seller_name text,
  seller_role text,        -- Executor / Administrator / Trustee / Heir
  seller_phone text,
  seller_email text,
  seller_address text,
  -- estate attorney
  attorney_name text,
  attorney_firm text,
  attorney_phone text,
  attorney_email text,
  -- contract
  contract_price numeric,
  contract_date date,
  estimated_value numeric,
  deposit numeric,
  escrow_company text,
  escrow_number text,
  closing_date date,
  summary text
);
create index if not exists probate_cases_status_idx on public.probate_cases (status);

-- 3. Heirs and beneficiaries
create table if not exists public.probate_heirs (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.probate_cases (id) on delete cascade,
  created_at timestamptz not null default now(),
  name text not null,
  relationship text,
  phone text,
  email text,
  address text,
  share text,
  consent text default 'Unknown' check (consent in ('Unknown', 'Agrees', 'Signed', 'Objecting')),
  notes text
);
create index if not exists probate_heirs_case_idx on public.probate_heirs (case_id);

-- 4. Important dates (hearings, deadlines, notice periods, closing)
create table if not exists public.probate_dates (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.probate_cases (id) on delete cascade,
  created_at timestamptz not null default now(),
  title text not null,
  kind text default 'Other' check (kind in ('Hearing', 'Deadline', 'Notice', 'Filing', 'Closing', 'Call', 'Other')),
  due_date date not null,
  done boolean not null default false,
  notes text
);
create index if not exists probate_dates_case_idx on public.probate_dates (case_id);
create index if not exists probate_dates_due_idx on public.probate_dates (due_date);

-- 5. Notes feed (calls, notes, emails, court updates)
create table if not exists public.probate_notes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.probate_cases (id) on delete cascade,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  author_name text,
  kind text default 'Note' check (kind in ('Note', 'Call', 'Email', 'Text', 'Court', 'Property')),
  body text not null
);
create index if not exists probate_notes_case_idx on public.probate_notes (case_id, created_at);

-- 6. Files (PDFs, scans, documents) stored in the probate-files bucket
create table if not exists public.probate_files (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.probate_cases (id) on delete cascade,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  name text not null,
  path text not null,
  size bigint,
  mime text,
  category text default 'Other'
    check (category in ('Court Filing', 'Letters', 'Contract', 'Notice', 'Escrow', 'ID', 'Photos', 'Other'))
);
create index if not exists probate_files_case_idx on public.probate_files (case_id);

-- 7. Row level security: probate members only, on every table
alter table public.probate_cases enable row level security;
alter table public.probate_heirs enable row level security;
alter table public.probate_dates enable row level security;
alter table public.probate_notes enable row level security;
alter table public.probate_files enable row level security;

create policy "probate_cases_members" on public.probate_cases
  for all to authenticated using (public.is_probate_member()) with check (public.is_probate_member());
create policy "probate_heirs_members" on public.probate_heirs
  for all to authenticated using (public.is_probate_member()) with check (public.is_probate_member());
create policy "probate_dates_members" on public.probate_dates
  for all to authenticated using (public.is_probate_member()) with check (public.is_probate_member());
create policy "probate_notes_members" on public.probate_notes
  for all to authenticated using (public.is_probate_member()) with check (public.is_probate_member());
create policy "probate_files_members" on public.probate_files
  for all to authenticated using (public.is_probate_member()) with check (public.is_probate_member());

grant select, insert, update, delete on public.probate_cases, public.probate_heirs, public.probate_dates,
  public.probate_notes, public.probate_files to authenticated;

-- 8. Private file storage (50 MB per file)
insert into storage.buckets (id, name, public, file_size_limit)
values ('probate-files', 'probate-files', false, 52428800)
on conflict (id) do nothing;

create policy "probate_files_bucket_members" on storage.objects
  for all to authenticated
  using (bucket_id = 'probate-files' and public.is_probate_member())
  with check (bucket_id = 'probate-files' and public.is_probate_member());

-- 9. Helpers
create or replace function private.make_probate_member(email text)
returns text
language sql
security definer
set search_path = public, auth
as $$
  insert into public.probate_members (user_id)
  select u.id from auth.users u where u.email = lower(trim($1))
  on conflict (user_id) do nothing
  returning 'Probate access added';
$$;

-- /admin switch. Admins only.
create or replace function public.admin_set_probate(p_id uuid, p_on boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only.';
  end if;
  if p_on then
    insert into public.probate_members (user_id) values (p_id) on conflict (user_id) do nothing;
  else
    delete from public.probate_members m where m.user_id = p_id;
  end if;
  return p_on;
end;
$$;
grant execute on function public.admin_set_probate(uuid, boolean) to authenticated;

create or replace function public.admin_probate_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select m.user_id from public.probate_members m where public.is_admin();
$$;
grant execute on function public.admin_probate_ids() to authenticated;

-- 10. Starting members
insert into public.probate_members (user_id)
select u.id from auth.users u where u.email in ('dominicmcclelland@gmail.com', 'abelardoulloa@yahoo.com')
on conflict (user_id) do nothing;
