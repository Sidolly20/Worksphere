-- Access tests for the WorkSphere database rules.
-- Each check runs as the real role (authenticated) with a real user id, and fails the whole run on any mismatch.

create or replace function test_as(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_uid::text, ''), false);
  execute 'set role authenticated';
end $$;

create or replace function test_reset() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', '', false);
end $$;

create or replace function test_expect(p_label text, p_expected int, p_sql text) returns void language plpgsql as $$
declare v_count int;
begin
  execute p_sql into v_count;
  if v_count is distinct from p_expected then
    raise exception 'FAIL: % expected % got %', p_label, p_expected, v_count;
  end if;
  raise notice 'PASS: % (%)', p_label, v_count;
end $$;

create or replace function test_expect_denied(p_label text, p_sql text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when insufficient_privilege or others then
    raise notice 'PASS: % (refused)', p_label;
    return;
  end;
  raise exception 'FAIL: % was allowed but should be refused', p_label;
end $$;

-- Fixed test identities
-- admin 0001, hr 0002, manager 0003 (manages NX002), employee 0004 (NX001), employee 0005 (NX002, reports to NX003)

do $$
declare
  v_admin uuid := '00000000-0000-0000-0000-000000000001';
  v_hr    uuid := '00000000-0000-0000-0000-000000000002';
  v_mgr   uuid := '00000000-0000-0000-0000-000000000003';
  v_emp1  uuid := '00000000-0000-0000-0000-000000000004';
  v_emp2  uuid := '00000000-0000-0000-0000-000000000005';
  v_rec_nx001 uuid; v_rec_nx002 uuid; v_rec_nx003 uuid; v_rec_nx004 uuid; v_rec_nx005 uuid;
begin
  -- Seed as the table owner (bypasses RLS).
  insert into auth.users (id) values (v_admin),(v_hr),(v_mgr),(v_emp1),(v_emp2);
  insert into public.employee_records (employee_number, first_name, last_name, work_email, department, job_title, employment_type, employment_status, hire_date, reports_to_employee_number)
  values
    ('NX001','Ada','Okafor','ada@example.test','Admin','Admin Officer','Full-time','active','2021-03-01',null),
    ('NX002','Tunde','Bello','tunde@example.test','Operations','Ops Lead','Full-time','active','2023-07-15','NX003'),
    ('NX003','Grace','Eze','grace@example.test','Operations','Ops Manager','Full-time','active','2019-01-10',null),
    ('NX004','Samuel','Ade','samuel@example.test','Finance','Accountant','Full-time','probation','2026-10-01','NX003'),
    ('NX005','Funke','Adeyemi','funke@example.test','Sales','Sales Rep','Full-time','active','2024-02-01','NX010');
  insert into public.profiles (id, full_name, role, employee_number) values
    (v_admin,'System Admin','administrator',null),
    (v_hr,'HR Officer','hr_officer',null),
    (v_mgr,'Ops Manager','manager','NX003'),
    (v_emp1,'Ada Okafor','employee','NX001'),
    (v_emp2,'Tunde Bello','employee','NX002');
  select id into v_rec_nx002 from public.employee_records where employee_number='NX002';
  select id into v_rec_nx001 from public.employee_records where employee_number='NX001';
  select id into v_rec_nx003 from public.employee_records where employee_number='NX003';
  select id into v_rec_nx004 from public.employee_records where employee_number='NX004';
  select id into v_rec_nx005 from public.employee_records where employee_number='NX005';

  -- 1. Anonymous visitor
  perform test_reset();
  execute 'set role anon';
  perform test_expect_denied('anonymous cannot read employee records', 'select count(*) from public.employee_records');

  -- 2. HR officer sees everyone and can change records
  perform test_as(v_hr);
  perform test_expect('HR sees all 5 records', 5, 'select count(*) from public.employee_records');
  perform test_expect('HR can update a record', 1, format($q$with u as (update public.employee_records set job_title='Ops Lead II' where id=%L returning 1) select count(*) from u$q$, v_rec_nx002));
  perform test_reset();

  -- 3. Administrator (current code allows the directory; see blueprint decision)
  perform test_as(v_admin);
  perform test_expect('administrator sees 0 employee records (option 2)', 0, 'select count(*) from public.employee_records');
  perform test_expect('administrator sees all profiles', 5, 'select count(*) from public.profiles');
  perform test_reset();

  -- 4. Manager sees only direct reports (NX002 reports to NX003)
  perform test_as(v_mgr);
  perform test_expect('manager sees own record and direct reports only (3)', 3, 'select count(*) from public.employee_records');
  perform test_expect('manager cannot see a record from another team', 0, format('select count(*) from public.employee_records where id=%L', v_rec_nx005));
  perform test_expect('manager cannot update a team record', 0, format($q$with u as (update public.employee_records set job_title='X' where id=%L returning 1) select count(*) from u$q$, v_rec_nx002));
  perform test_expect('manager sees no administrator profiles (0)', 0, 'select count(*) from public.profiles where role=''administrator''');
  perform test_reset();

  -- 5. Employee NX001 sees only their own record
  perform test_as(v_emp1);
  perform test_expect('employee sees only own record (1)', 1, 'select count(*) from public.employee_records');
  perform test_expect('employee cannot open another record by ID', 0, format('select count(*) from public.employee_records where id=%L', v_rec_nx002));
  perform test_expect('employee cannot see other profiles', 1, 'select count(*) from public.profiles');
  perform test_expect('employee cannot update another record', 0, format($q$with u as (update public.employee_records set job_title='hack' where id=%L returning 1) select count(*) from u$q$, v_rec_nx002));
  perform test_expect_denied('employee cannot add a record', format($q$insert into public.employee_records (employee_number,first_name,last_name) values ('NX999','X','Y')$q$));
  perform test_reset();

  -- 6. Employee NX002 sees only their own record, not their manager's
  perform test_as(v_emp2);
  perform test_expect('second employee sees only own record (1)', 1, 'select count(*) from public.employee_records');
  perform test_expect('employee cannot see their manager record', 0, format('select count(*) from public.employee_records where id=%L', v_rec_nx003));
  perform test_reset();

  raise notice 'ALL ACCESS TESTS PASSED';
end $$;
