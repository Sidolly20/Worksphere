-- Tests for settings status: calculations refuse non-verified values, and access is limited to administrators and HR.
-- Run after the access seed (rls_tests.sql).

do $$
declare
  v_admin uuid := '00000000-0000-0000-0000-000000000001';
  v_hr    uuid := '00000000-0000-0000-0000-000000000002';
  v_emp1  uuid := '00000000-0000-0000-0000-000000000004';
  v_caught boolean; v_v numeric;
begin
  -- Verified values can be used. Seed one as the owner (it is not verified by default).
  perform set_config('request.jwt.claim.sub', v_hr::text, false); execute 'set role authenticated';
  select public.verified_setting('annual_leave_days') into v_v;
  if v_v <> 6 then raise exception 'FAIL: verified setting returned %', v_v; end if;
  raise notice 'PASS: a verified setting is used in a calculation';
  -- A value that is not verified (for example, a new unchecked entry) is refused.
  execute 'reset role';
  perform set_config('session_replication_role','replica',true);
  insert into public.org_settings (key,label,value,unit,source,status) values ('test_unchecked','Test unchecked',1,'days','test','example');
  perform set_config('session_replication_role','origin',true);
  perform set_config('request.jwt.claim.sub', v_hr::text, false); execute 'set role authenticated';
  v_caught := false;
  begin perform public.verified_setting('test_unchecked'); exception when raise_exception then v_caught := true; end;
  if not v_caught then raise exception 'FAIL: an unchecked value was used in a calculation'; end if;
  raise notice 'PASS: unchecked value refused in a calculation';
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', v_hr::text, false); execute 'set role authenticated';
  if public.verified_setting('minimum_wage_monthly') <> 70000 then raise exception 'FAIL: demo minimum wage not used'; end if;
  raise notice 'PASS: demo minimum wage is used in calculations';
  execute 'reset role';
  -- Unknown keys are refused.
  v_caught := false;
  begin perform public.verified_setting('made_up_key'); exception when raise_exception then v_caught := true; end;
  if not v_caught then raise exception 'FAIL: unknown key accepted'; end if;
  raise notice 'PASS: unknown setting refused';
  perform set_config('request.jwt.claim.sub','',false); execute 'reset role';

  -- Access: HR and administrator can read settings; an employee cannot.
  perform set_config('request.jwt.claim.sub', v_emp1::text, false); execute 'set role authenticated';
  if (select count(*) from public.org_settings) <> 0 then raise exception 'FAIL: employee can read settings'; end if;
  raise notice 'PASS: employee cannot read settings';
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', v_admin::text, false); execute 'set role authenticated';
  if (select count(*) from public.org_settings) < 20 then raise exception 'FAIL: administrator cannot read settings'; end if;
  raise notice 'PASS: administrator can read the settings';
  execute 'reset role';

  -- Remove the test row so each run starts clean.
  perform set_config('session_replication_role','replica',true);
  delete from public.org_settings where key='test_unchecked';
  perform set_config('session_replication_role','origin',true);
  raise notice 'SETTINGS TESTS PASSED';
end $$;
