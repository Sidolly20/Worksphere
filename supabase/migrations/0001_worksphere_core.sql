-- WorkSphere core schema and access rules (Supabase / PostgreSQL)
-- Columns match what src/app/dashboard/employees/page.tsx and src/lib/auth/authorization.ts read.
-- Access is enforced here, in the database, for every request.

create table if not exists public.employee_records (
  id uuid primary key default gen_random_uuid(),
  employee_number text not null unique,
  first_name text not null,
  middle_name text,
  last_name text not null,
  work_email text,
  department text,
  job_title text,
  employment_type text,
  employment_status text not null default 'active'
    check (employment_status in ('active','probation','on_leave','left')),
  hire_date date,
  work_location text,
  reports_to_employee_number text
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('administrator','hr_officer','manager','employee')),
  employee_number text unique references public.employee_records (employee_number) on update cascade
);

-- The caller's role and employee number, read without re-triggering profile policies.
create or replace function public.current_profile()
returns public.profiles
language sql
stable
security definer
set search_path = ''
as $$
  select p from public.profiles p where p.id = auth.uid()
$$;

alter table public.employee_records enable row level security;
alter table public.profiles enable row level security;

-- Nobody who is not logged in can read or write anything.
revoke all on public.employee_records from anon;
revoke all on public.profiles from anon;

-- ---------- profiles ----------
-- Everyone sees their own profile. Only administrators see or change all profiles.
create policy profiles_read_own on public.profiles
  for select to authenticated
  using (id = auth.uid());

create policy profiles_admin_read on public.profiles
  for select to authenticated
  using ((select p.role from public.current_profile() p) = 'administrator');

create policy profiles_admin_write on public.profiles
  for all to authenticated
  using ((select p.role from public.current_profile() p) = 'administrator')
  with check ((select p.role from public.current_profile() p) = 'administrator');

-- ---------- employee_records ----------
-- HR officers see every record and manage them.
create policy records_hr_read on public.employee_records
  for select to authenticated
  using ((select p.role from public.current_profile() p) = 'hr_officer');

create policy records_hr_write on public.employee_records
  for all to authenticated
  using ((select p.role from public.current_profile() p) = 'hr_officer')
  with check ((select p.role from public.current_profile() p) = 'hr_officer');

-- DECISION PENDING (blueprint section 4): administrators currently see the directory.
-- To restrict administrators to account data only, delete the next policy.
create policy records_admin_read on public.employee_records
  for select to authenticated
  using ((select p.role from public.current_profile() p) = 'administrator');

-- Managers see only their direct reports.
create policy records_manager_read on public.employee_records
  for select to authenticated
  using (
    reports_to_employee_number = (select p.employee_number from public.current_profile() p)
    and (select p.role from public.current_profile() p) = 'manager'
  );

-- Employees see only their own record.
create policy records_self_read on public.employee_records
  for select to authenticated
  using (
    employee_number = (select p.employee_number from public.current_profile() p)
  );

-- Table and function privileges for signed-in users. Row rules above decide what each user actually gets.
grant select, insert, update, delete on public.employee_records to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant execute on function public.current_profile() to authenticated;
