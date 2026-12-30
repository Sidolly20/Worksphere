-- Decision (option 2): administrators manage accounts and roles only.
-- They cannot read employee records. HR holds all employee information.

-- 1. Remove the administrator's directory access.
drop policy if exists records_admin_read on public.employee_records;

-- 2. Audit log: every account or role change is recorded, and nobody can edit or delete entries.
create table if not exists public.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  target_id uuid,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);
alter table public.audit_events enable row level security;
revoke all on public.audit_events from anon;

create policy audit_read_admin_or_hr on public.audit_events
  for select to authenticated
  using ((select p.role from public.current_profile() p) in ('administrator','hr_officer'));
-- No insert, update or delete policy: only the trigger below writes, and nothing can change it afterwards.

create or replace function public.log_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    insert into public.audit_events (actor_id, action, target_id, old_value, new_value)
    values (auth.uid(), 'role_changed', new.id,
            jsonb_build_object('role', old.role),
            jsonb_build_object('role', new.role));
  end if;
  return new;
end
$$;

drop trigger if exists profiles_log_role_change on public.profiles;
create trigger profiles_log_role_change
  after update on public.profiles
  for each row execute function public.log_role_change();

-- 3. Elevated roles need HR. Only an HR officer may grant hr_officer or administrator.
create or replace function public.guard_elevated_roles()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_actor_role text;
begin
  if new.role in ('hr_officer','administrator') and new.role is distinct from old.role then
    select p.role into v_actor_role from public.profiles p where p.id = auth.uid();
    if v_actor_role is distinct from 'hr_officer' then
      raise exception 'Only an HR officer can grant the % role.', new.role;
    end if;
  end if;
  return new;
end
$$;

drop trigger if exists profiles_guard_elevated on public.profiles;
create trigger profiles_guard_elevated
  before update on public.profiles
  for each row execute function public.guard_elevated_roles();

-- 4. HR documents: policies, letters and employee documents.
create table if not exists public.hr_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('policy','letter','employee_document')),
  employee_number text references public.employee_records (employee_number) on update cascade,
  visible_to_employee boolean not null default false,
  body text not null default '',
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);
alter table public.hr_documents enable row level security;
revoke all on public.hr_documents from anon;
grant select, insert, update, delete on public.hr_documents to authenticated;

-- HR sees and manages everything.
create policy docs_hr_all on public.hr_documents
  for all to authenticated
  using ((select p.role from public.current_profile() p) = 'hr_officer')
  with check ((select p.role from public.current_profile() p) = 'hr_officer');

-- Every signed-in user can read company policies.
create policy docs_policies_read on public.hr_documents
  for select to authenticated
  using (category = 'policy');

-- An employee reads documents addressed to them that HR has made visible.
create policy docs_self_read on public.hr_documents
  for select to authenticated
  using (
    employee_number = (select p.employee_number from public.current_profile() p)
    and visible_to_employee = true
  );
-- Administrators and managers have no access to employee documents.

grant select on public.audit_events to authenticated;

-- 5. Account roles: administrators and HR officers can see and change accounts.
-- The elevated-role guard above still means only an HR officer can grant HR or administrator access.
drop policy if exists profiles_admin_read on public.profiles;
drop policy if exists profiles_admin_write on public.profiles;

create policy profiles_admin_hr_read on public.profiles
  for select to authenticated
  using ((select p.role from public.current_profile() p) in ('administrator','hr_officer'));

create policy profiles_admin_hr_write on public.profiles
  for update to authenticated
  using ((select p.role from public.current_profile() p) in ('administrator','hr_officer'))
  with check ((select p.role from public.current_profile() p) in ('administrator','hr_officer'));
