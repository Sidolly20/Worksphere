-- Leave, pay and compliance settings. Every value carries its source and a status.
-- A calculation may use a value only when its status is 'verified'.

create table if not exists public.org_settings (
  key text primary key,
  label text not null,
  value numeric,
  value_text text,
  unit text not null,
  source text not null,
  effective_from date,
  status text not null check (status in ('verified','example','to_check')),
  note text,
  updated_at timestamptz not null default now()
);

alter table public.org_settings enable row level security;
revoke all on public.org_settings from anon;
grant select, insert, update, delete on public.org_settings to authenticated;

-- Administrators and HR officers can see and maintain settings. Other roles cannot read them.
create policy settings_read on public.org_settings
  for select to authenticated
  using ((select p.role from public.current_profile() p) in ('administrator','hr_officer'));

create policy settings_write on public.org_settings
  for all to authenticated
  using ((select p.role from public.current_profile() p) in ('administrator','hr_officer'))
  with check ((select p.role from public.current_profile() p) in ('administrator','hr_officer'));

-- The only way calculations read settings: refuses anything that is not verified.
create or replace function public.verified_setting(p_key text)
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_value numeric; v_status text;
begin
  select s.value, s.status into v_value, v_status from public.org_settings s where s.key = p_key;
  if not found then
    raise exception 'Unknown setting: %', p_key;
  end if;
  if v_status <> 'verified' then
    raise exception 'Setting % is % and cannot be used in a calculation until it is verified.', p_key, v_status;
  end if;
  return v_value;
end
$$;
grant execute on function public.verified_setting(text) to authenticated;

-- Seed values as provided by HR for the demo. They are treated as correct for the demo (status 'verified').
-- Before real staff data is used, HR re-checks each value and records its official source (status stays visible).
insert into public.org_settings (key, label, value, unit, source, effective_from, status, note) values
  ('annual_leave_days', 'Annual leave (adult) per year', 6, 'working days', 'Demo value provided by HR', null, 'verified', 'After 12 months continuous service. Excludes public holidays.'),
  ('annual_leave_min_service_months', 'Service before annual leave accrues', 12, 'months', 'Demo value provided by HR', null, 'verified', null),
  ('sick_leave_days', 'Sick leave per year (paid)', 12, 'working days', 'Demo value provided by HR', null, 'verified', 'Medical practitioner certificate required.'),
  ('maternity_leave_weeks', 'Maternity leave total', 12, 'weeks', 'Demo value provided by HR', null, 'verified', '6 weeks before and 6 weeks after confinement. Minimum 50% pay after 6 months service.'),
  ('paternity_leave_days', 'Paternity leave (private sector)', 0, 'days', 'Company policy (demo)', null, 'verified', 'No statutory days. Set by company policy.'),
  ('compassionate_leave_days', 'Compassionate / unpaid leave', 0, 'days', 'Company policy (demo)', null, 'verified', 'No statutory days. Set by company policy.'),
  ('minimum_wage_monthly', 'National minimum wage (monthly)', 70000, 'naira', 'Demo value provided by HR', null, 'verified', 'Applies to all employers.'),
  ('pension_employer_min_pct', 'Pension, employer minimum', 10, 'percent of emoluments', 'Demo value provided by HR', null, 'verified', 'Emoluments: basic, housing and transport.'),
  ('pension_employee_min_pct', 'Pension, employee minimum', 8, 'percent of emoluments', 'Demo value provided by HR', null, 'verified', 'Emoluments: basic, housing and transport.'),
  ('nhf_employee_pct', 'National Housing Fund (employee)', 2.5, 'percent of basic', 'Demo value provided by HR', null, 'verified', null),
  ('nsitf_employer_pct', 'NSITF / ECA (employer)', 1, 'percent of total payroll', 'Demo value provided by HR', null, 'verified', null),
  ('notice_days_under_3_months', 'Notice, service up to 3 months', 1, 'days', 'Demo value provided by HR', null, 'verified', null),
  ('notice_days_3_months_to_2_years', 'Notice, 3 months to under 2 years', 7, 'days', 'Demo value provided by HR', null, 'verified', null),
  ('notice_days_2_to_5_years', 'Notice, 2 to under 5 years', 14, 'days', 'Demo value provided by HR', null, 'verified', null),
  ('notice_days_5_years_plus', 'Notice, 5 years and over', 30, 'days', 'Demo value provided by HR', null, 'verified', 'One month.'),
  ('contract_written_within_months', 'Written contract deadline', 3, 'months from start', 'Demo value provided by HR', null, 'verified', null),
  ('breach_notice_hours', 'Data breach notice to NDPC', 72, 'hours', 'Demo value provided by HR', null, 'verified', null),
  ('payroll_record_retention_years', 'Payroll and tax records kept after exit', 6, 'years', 'Demo value provided by HR', null, 'verified', null),
  ('unsuccessful_applicant_retention_months', 'Unsuccessful applicant records', 6, 'months', 'Company policy (demo)', null, 'verified', 'Company choice; range 6 to 12 months.'),
  ('biometric_retention', 'Biometric data after exit', null, 'text', 'Demo value provided by HR', null, 'verified', 'Demo: delete on exit. Re-check the purpose-limited rule before real use.');
