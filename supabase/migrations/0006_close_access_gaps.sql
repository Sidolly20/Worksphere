create or replace function public.guard_employee_self_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_role text;
begin
  select p.role into v_role from public.profiles p where p.id = auth.uid();
  if v_role <> 'hr_officer' then
    if (to_jsonb(new) - 'personal_phone' - 'personal_address')
       is distinct from (to_jsonb(old) - 'personal_phone' - 'personal_address') then
      raise exception 'Only HR can change official details.';
    end if;
  end if;
  return new;
end $$;

create or replace function public.guard_staff_link()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_role text;
begin
  select p.role into v_role from public.profiles p where p.id = auth.uid();
  if new.employee_number is distinct from old.employee_number and v_role <> 'hr_officer' then
    raise exception 'Only HR can change which staff record a login is linked to.';
  end if;
  return new;
end $$;

drop trigger if exists profiles_guard_staff_link on public.profiles;
create trigger profiles_guard_staff_link before update on public.profiles
  for each row execute function public.guard_staff_link();
