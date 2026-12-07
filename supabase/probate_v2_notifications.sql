-- House Junkies - /hj-probate notifications (run after probate_v1.sql)
--
-- The database writes an event whenever a case is added, a note is added, or a
-- case status changes. Everyone on the probate list sees events made by other
-- people; probate_seen remembers when each person last opened the bell.

create table if not exists public.probate_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  case_id uuid references public.probate_cases (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  actor_name text,
  kind text not null check (kind in ('case', 'note', 'status')),
  message text not null
);
create index if not exists probate_events_created_idx on public.probate_events (created_at desc);
alter table public.probate_events enable row level security;
create policy "probate_events_members_read" on public.probate_events
  for select to authenticated using (public.is_probate_member());
grant select on public.probate_events to authenticated;

create table if not exists public.probate_seen (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seen_at timestamptz not null default now()
);
alter table public.probate_seen enable row level security;
create policy "probate_seen_own" on public.probate_seen
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.probate_seen to authenticated;

-- Display name for whoever made the change ($1 on purpose, see CLAUDE.md).
create or replace function private.probate_actor_name(uid uuid)
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(
    nullif(u.raw_user_meta_data->>'display_name', ''),
    nullif(u.raw_user_meta_data->>'full_name', ''),
    initcap(split_part(u.email, '@', 1)),
    'Someone'
  )
  from auth.users u where u.id = $1;
$$;

create or replace function private.probate_log_case()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.probate_events (case_id, actor_id, actor_name, kind, message)
    values (new.id, auth.uid(), private.probate_actor_name(auth.uid()), 'case', 'added a new case');
  elsif new.status is distinct from old.status then
    insert into public.probate_events (case_id, actor_id, actor_name, kind, message)
    values (new.id, auth.uid(), private.probate_actor_name(auth.uid()), 'status', 'changed the status to ' || new.status);
  end if;
  return new;
end;
$$;

create or replace function private.probate_log_note()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  insert into public.probate_events (case_id, actor_id, actor_name, kind, message)
  values (new.case_id, auth.uid(), private.probate_actor_name(auth.uid()), 'note',
          'logged a ' || lower(new.kind) || ': ' || left(new.body, 140));
  return new;
end;
$$;

create or replace trigger probate_cases_events
  after insert or update of status on public.probate_cases
  for each row execute function private.probate_log_case();

create or replace trigger probate_notes_events
  after insert on public.probate_notes
  for each row execute function private.probate_log_note();
