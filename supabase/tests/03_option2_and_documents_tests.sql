-- Tests for option 2 (administrators see accounts only), the audit log, elevated-role approval, and HR documents.
-- Run on a database that already has the access-test seed (rls_tests.sql) applied first.

create or replace function t3_as(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_uid::text, false);
  execute 'set role authenticated';
end $$;
create or replace function t3_reset() returns void language plpgsql as $$
begin execute 'reset role'; perform set_config('request.jwt.claim.sub','',false); end $$;
create or replace function t3_count(p_label text, p_expected int, p_sql text) returns void language plpgsql as $$
declare v int; begin
  execute p_sql into v;
  if v is distinct from p_expected then raise exception 'FAIL: % expected % got %', p_label, p_expected, v; end if;
  raise notice 'PASS: % (%)', p_label, v;
end $$;

do $$
declare
  v_admin uuid := '00000000-0000-0000-0000-000000000001';
  v_hr    uuid := '00000000-0000-0000-0000-000000000002';
  v_mgr   uuid := '00000000-0000-0000-0000-000000000003';
  v_emp1  uuid := '00000000-0000-0000-0000-000000000004';
  v_emp2  uuid := '00000000-0000-0000-0000-000000000005';
  v_doc_private uuid; v_doc_policy uuid; v_caught boolean; v_n int;
begin
  -- HR creates test documents (as the table owner, to seed them).
  insert into public.hr_documents (title, category, employee_number, visible_to_employee, body, created_by)
  values ('Leave policy','policy',null,false,'Company leave rules.',v_hr) returning id into v_doc_policy;
  insert into public.hr_documents (title, category, employee_number, visible_to_employee, body, created_by)
  values ('Offer letter NX001','letter','NX001',true,'Offer for Ada.',v_hr);
  insert into public.hr_documents (title, category, employee_number, visible_to_employee, body, created_by)
  values ('Disciplinary note NX002','employee_document','NX002',false,'Confidential HR case.',v_hr)
  returning id into v_doc_private;

  -- ----- Administrator: accounts only -----
  perform t3_as(v_admin);
  perform t3_count('administrator sees 0 employee records (option 2)', 0, 'select count(*) from public.employee_records');
  perform t3_count('administrator sees all accounts', 5, 'select count(*) from public.profiles');
  perform t3_count('administrator sees only the company policy, no employee documents', 1, 'select count(*) from public.hr_documents');
  perform t3_count('administrator cannot see the confidential case', 0,
    format('select count(*) from public.hr_documents where id=%L', v_doc_private));
  -- Administrator can change an employee account to manager (allowed, logged).
  perform t3_count('administrator can set NX001 account to manager', 1,
    format($q$with u as (update public.profiles set role='manager' where id=%L returning 1) select count(*) from u$q$, v_emp1));
  -- Administrator cannot grant HR (elevated role).
  v_caught := false;
  begin
    update public.profiles set role = 'hr_officer' where id = v_emp2;
  exception when raise_exception then v_caught := true; end;
  if not v_caught then raise exception 'FAIL: administrator granted HR role'; end if;
  raise notice 'PASS: administrator cannot grant HR role';
  -- Administrator sees the audit trail of role changes.
  perform t3_count('administrator sees the role-change log', 1, 'select count(*) from public.audit_events where action=''role_changed''');
  -- Administrator cannot edit or delete the audit trail.
  v_caught := false;
  begin execute 'delete from public.audit_events'; exception when others then v_caught := true; end;
  perform t3_count('audit trail cannot be erased by administrator', 1, 'select count(*) from public.audit_events');
  perform t3_reset();

  -- Put the account back to employee without creating audit entries (test housekeeping only).
  perform set_config('session_replication_role','replica',true);
  update public.profiles set role='employee' where id = v_emp1;
  perform set_config('session_replication_role','origin',true);

  -- ----- HR officer: records, documents and audit -----
  perform t3_as(v_hr);
  perform t3_count('HR sees all HR documents (3)', 3, 'select count(*) from public.hr_documents');
  perform t3_count('HR can add a policy', 1,
    $q$with i as (insert into public.hr_documents (title,category,body) values ('Attendance policy','policy','x') returning 1) select count(*) from i$q$);
  perform t3_count('HR can grant the manager role', 1,
    format($q$with u as (update public.profiles set role='manager' where id=%L returning 1) select count(*) from u$q$, v_emp2));
  perform t3_count('HR can see the audit log', 2, 'select count(*) from public.audit_events');
  perform t3_reset();
  perform set_config('session_replication_role','replica',true);
  update public.profiles set role='employee' where id = v_emp2;
  perform set_config('session_replication_role','origin',true);

  -- ----- Manager: no employee documents, only company policies -----
  perform t3_as(v_mgr);
  perform t3_count('manager sees only company policies (1 + 1 added by HR)', 2, 'select count(*) from public.hr_documents');
  perform t3_count('manager cannot see an employee document', 0,
    format('select count(*) from public.hr_documents where id=%L', v_doc_private));
  perform t3_reset();

  -- ----- Employee NX001: own visible document and policies -----
  perform t3_as(v_emp1);
  perform t3_count('employee sees 2 policies and own visible letter only (3)', 3, 'select count(*) from public.hr_documents');
  perform t3_count('employee cannot see the confidential case on NX002', 0,
    'select count(*) from public.hr_documents where employee_number=''NX002''');
  v_caught := false;
  begin execute format($q$insert into public.hr_documents (title,category,body) values ('x','policy','y')$q$); exception when insufficient_privilege or others then v_caught := true; end;
  if not v_caught then raise exception 'FAIL: employee could add a document'; end if;
  raise notice 'PASS: employee cannot add a document';
  perform t3_reset();

  -- ----- Employee NX002: own confidential case must stay hidden (visible_to_employee = false) -----
  perform t3_as(v_emp2);
  perform t3_count('employee cannot see a case HR has not made visible', 0,
    'select count(*) from public.hr_documents where employee_number=''NX002'' and visible_to_employee=false');
  perform t3_reset();

  raise notice 'OPTION 2, AUDIT AND HR DOCUMENT TESTS PASSED';
end $$;

-- Added after the HR role fix: an administrator cannot grant HR, but an HR officer can.
do $$
declare v_admin uuid := '00000000-0000-0000-0000-000000000001';
        v_hr uuid := '00000000-0000-0000-0000-000000000002';
        v_emp2 uuid := '00000000-0000-0000-0000-000000000005';
        v_caught boolean := false;
begin
  perform set_config('request.jwt.claim.sub', v_hr::text, false);
  execute 'set role authenticated';
  perform t3_count('HR can grant the administrator role to an account', 1,
    format($q$with u as (update public.profiles set role='administrator' where id=%L returning 1) select count(*) from u$q$, v_emp2));
  execute 'reset role';
  perform set_config('session_replication_role','replica',true);
  update public.profiles set role='employee' where id = v_emp2;
  perform set_config('session_replication_role','origin',true);
  raise notice 'PASS: HR role grant test complete';
end $$;
