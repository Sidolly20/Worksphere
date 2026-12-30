-- Tests for generated staff numbers, work-email rules and the locked staff number.
-- Runs after 0001 and the access tests have been applied to a fresh database.

do $$
declare v_num text; v_first text; v_caught boolean;
begin
  -- 1. Insert with a typed-in number: the database replaces it with the next generated number.
  insert into public.employee_records (employee_number, first_name, last_name, work_email)
  values ('NX999','Test','One','test.one@nexora.example.test')
  returning employee_number into v_num;
  if v_num is null or v_num = 'NX999' or v_num !~ '^NX[0-9]{3}$' then
    raise exception 'FAIL: expected a generated NX number, got %', v_num;
  end if;
  raise notice 'PASS: typed number ignored, generated % instead', v_num;
  v_first := v_num;

  -- 2. Next insert takes the next number in sequence.
  insert into public.employee_records (employee_number, first_name, last_name, work_email)
  values ('ignored','Test','Two','test.two@nexora.example.test')
  returning employee_number into v_num;
  if substring(v_num from 3)::int <> substring(v_first from 3)::int + 1 then
    raise exception 'FAIL: expected the next number after %, got %', v_first, v_num;
  end if;
  raise notice 'PASS: sequential number % follows %', v_num, v_first;

  -- 3. Duplicate work email (different case) is refused.
  v_caught := false;
  begin
    insert into public.employee_records (employee_number, first_name, last_name, work_email)
    values ('x','Dup','Email','TEST.ONE@nexora.example.test');
  exception when unique_violation then v_caught := true;
  end;
  if not v_caught then raise exception 'FAIL: duplicate email was accepted'; end if;
  raise notice 'PASS: duplicate work email refused (case-insensitive)';

  -- 4. Malformed email is refused.
  v_caught := false;
  begin
    insert into public.employee_records (employee_number, first_name, last_name, work_email)
    values ('x','Bad','Email','not-an-email');
  exception when check_violation then v_caught := true;
  end;
  if not v_caught then raise exception 'FAIL: malformed email was accepted'; end if;
  raise notice 'PASS: malformed work email refused';

  -- 5. Staff number cannot be changed once assigned.
  v_caught := false;
  begin
    update public.employee_records set employee_number = 'NX500' where first_name = 'Test' and last_name = 'One';
  exception when raise_exception then v_caught := true;
  end;
  if not v_caught then raise exception 'FAIL: staff number was changed'; end if;
  raise notice 'PASS: staff number is locked after creation';

  raise notice 'STAFF NUMBER AND EMAIL TESTS PASSED';
end $$;
