-- Employees may update only their personal contact details, on their own record.
-- Everything official (job, status, department, manager) stays with HR.

alter table public.employee_records
  add column if not exists personal_phone text,
  add column if not exists personal_address text;

-- Employees can open their own record for update, and nobody else's.
create policy records_self_update on public.employee_records
  for update to authenticated
  using (employee_number = (select p.employee_number from public.current_profile() p))
  with check (employee_number = (select p.employee_number from public.current_profile() p));

-- An employee's update may change only the personal fields. Anything else is refused by the database.
create or replace function public.guard_employee_self_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_role text;
begin
  select p.role into v_role from public.profiles p where p.id = auth.uid();
  if v_role = 'employee' then
    if (new.employee_number, new.first_name, new.middle_name, new.last_name, new.work_email,
        new.department, new.job_title, new.employment_type, new.employment_status,
        new.hire_date, new.work_location, new.reports_to_employee_number)
       is distinct from
       (old.employee_number, old.first_name, old.middle_name, old.last_name, old.work_email,
        old.department, old.job_title, old.employment_type, old.employment_status,
        old.hire_date, old.work_location, old.reports_to_employee_number) then
      raise exception 'Employees can change only their personal contact details.';
    end if;
  end if;
  return new;
end
$$;

drop trigger if exists employee_records_guard_self on public.employee_records;
create trigger employee_records_guard_self
  before update on public.employee_records
  for each row execute function public.guard_employee_self_update();
