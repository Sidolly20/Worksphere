-- Employee self-service: personal contact only, own record only. Run after the access seed (rls_tests.sql).

create or replace function t5_as(p_uid uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', p_uid::text, false); execute 'set role authenticated'; end $$;
create or replace function t5_reset() returns void language plpgsql as $$
begin execute 'reset role'; perform set_config('request.jwt.claim.sub','',false); end $$;

do $$
declare
  v_hr uuid := '00000000-0000-0000-0000-000000000002';
  v_mgr uuid := '00000000-0000-0000-0000-000000000003';
  v_emp1 uuid := '00000000-0000-0000-0000-000000000004';
  v_caught boolean; v_n int;
begin
  -- Employee NX001 updates own personal phone: allowed.
  perform t5_as(v_emp1);
  update public.employee_records set personal_phone='0800-000-0001' where employee_number='NX001';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'FAIL: employee could not update own personal phone (rows %)', v_n; end if;
  raise notice 'PASS: employee updates own personal phone';

  -- Employee tries to change their own job title: refused.
  v_caught := false;
  begin update public.employee_records set job_title='Director' where employee_number='NX001';
  exception when raise_exception then v_caught := true; end;
  if not v_caught then raise exception 'FAIL: employee changed an official field'; end if;
  raise notice 'PASS: employee cannot change job title';

  -- Employee tries to change another person's phone: no rows touched.
  update public.employee_records set personal_phone='x' where employee_number='NX002';
  get diagnostics v_n = row_count;
  if v_n <> 0 then raise exception 'FAIL: employee updated another record'; end if;
  raise notice 'PASS: employee cannot update another person''s record';
  perform t5_reset();

  -- Manager cannot update a team member's personal details.
  perform t5_as(v_mgr);
  update public.employee_records set personal_phone='x' where employee_number='NX002';
  get diagnostics v_n = row_count;
  if v_n <> 0 then raise exception 'FAIL: manager edited a team member personal details'; end if;
  raise notice 'PASS: manager cannot edit team personal details';
  perform t5_reset();

  -- HR can change official fields.
  perform t5_as(v_hr);
  update public.employee_records set job_title='Ops Lead II' where employee_number='NX002';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'FAIL: HR could not update a job title'; end if;
  raise notice 'PASS: HR updates official fields';
  perform t5_reset();

  raise notice 'SELF-SERVICE TESTS PASSED';
end $$;
