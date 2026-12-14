-- Run against a disposable local database with the foundation migration applied.
begin;
set local plpgsql.check_asserts = on;

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000001', '{"role":"super_admin","display_name":"Untrusted"}'),
  ('00000000-0000-4000-8000-000000000002', '{}'),
  ('00000000-0000-4000-8000-000000000003', '{}');

do $$
begin
  assert (select count(*) = 3 from public.customers);
  assert (select count(*) = 3 from public.profiles where display_name = 'Customer' and status = 'active');
  assert not exists (select 1 from lokal_private.admin_role_assignments);
  assert (select count(*) = 7 from pg_tables
    where rowsecurity and (schemaname = 'lokal_private'
      or (schemaname = 'public' and tablename in ('profiles', 'customers'))));
  assert (select count(*) = 3 from pg_indexes where schemaname = 'lokal_private'
    and indexname in ('admin_role_permissions_permission_idx', 'admin_role_assignments_role_idx',
      'audit_events_entity_time_idx'));
  assert (select not public from storage.buckets where id = 'provider-kyc');

  begin
    insert into public.customers (id) values ('00000000-0000-4000-8000-000000000099');
    raise exception 'Customer foreign key allowed an orphan';
  exception when foreign_key_violation then null;
  end;
  begin
    update public.profiles set display_name = ' ';
    raise exception 'Profile constraint allowed a blank display name';
  exception when check_violation then null;
  end;
end;
$$;

-- An overlapping permissive policy must still leave KYC rows inaccessible.
insert into storage.buckets (id, name, public) values ('foundation-test', 'foundation-test', false);
insert into storage.objects (bucket_id, name) values
  ('foundation-test', 'visible.txt'), ('provider-kyc', 'blocked.txt');
grant select on storage.buckets, storage.objects to anon, authenticated;
create policy foundation_test_buckets on storage.buckets for select to anon, authenticated using (true);
create policy foundation_test_objects on storage.objects for select to anon, authenticated using (true);

set local role anon;
do $$
begin
  assert (select count(*) = 0 from storage.buckets where id = 'provider-kyc');
  assert (select count(*) = 0 from storage.objects where bucket_id = 'provider-kyc');
  assert (select count(*) = 1 from storage.objects where bucket_id = 'foundation-test');
  assert not has_function_privilege('public.set_admin_role(uuid,text,boolean)', 'execute');
  assert not has_function_privilege('public.set_account_status(uuid,text)', 'execute');
  assert not has_function_privilege('public.can_access_super_admin()', 'execute');
  begin
    perform id from public.customers;
    raise exception 'Anonymous customer access allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';
do $$
declare
  affected integer;
begin
  assert (select count(*) = 1 from public.profiles);
  assert not public.can_access_super_admin();
  assert (select count(*) = 1 from public.customers);
  assert (select count(*) = 0 from storage.objects where bucket_id = 'provider-kyc');
  update public.profiles set display_name = 'Owner'
  where id = '00000000-0000-4000-8000-000000000002';
  get diagnostics affected = row_count;
  assert affected = 1;
  update public.profiles set display_name = 'Cross-user'
  where id = '00000000-0000-4000-8000-000000000003';
  get diagnostics affected = row_count;
  assert affected = 0;
  begin
    update public.profiles set status = 'closed';
    raise exception 'Direct status update allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.set_admin_role(auth.uid(), 'super_admin', true);
    raise exception 'Customer assigned a privileged role';
  exception when insufficient_privilege then null;
  end;
  assert not has_schema_privilege('lokal_private', 'usage');
  assert not has_function_privilege('public.record_kyc_access(uuid,uuid,text,text)','execute');
  begin
    delete from lokal_private.audit_events;
    raise exception 'Customer erased audit history';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- Model a pre-authorized operator only inside this rolled-back, local test.
reset role;
do $$
declare target uuid:='00000000-0000-4000-8000-000000000001';
begin
  assert not has_function_privilege('authenticated','lokal_private.bootstrap_super_admin(uuid)','execute');
  assert not has_function_privilege('service_role','lokal_private.bootstrap_super_admin(uuid)','execute');
  begin
    perform lokal_private.bootstrap_super_admin(target);
    raise exception 'Unconfirmed user bootstrapped';
  exception when insufficient_privilege then null; end;
  update auth.users set email_confirmed_at=now() where id=target;
  begin
    perform lokal_private.bootstrap_super_admin(target);
    raise exception 'Missing TOTP accepted';
  exception when insufficient_privilege then null; end;
  insert into auth.mfa_factors(user_id,factor_type,status) values(target,'totp','verified');
  perform lokal_private.bootstrap_super_admin(target);
  begin
    perform lokal_private.bootstrap_super_admin(target);
    raise exception 'Repeated bootstrap allowed';
  exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
do $$
begin
  assert (select count(*) = 1 from public.customers);
  begin
    perform public.set_admin_role('00000000-0000-4000-8000-000000000002', 'support_admin', true);
    raise exception 'Administrator bypassed MFA';
  exception when insufficient_privilege then null;
  end;
  assert not public.can_access_super_admin();
end;
$$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';
do $$
begin
  assert (select count(*) = 3 from public.customers);
  assert (select count(*) = 3 from public.profiles);
  assert public.can_access_super_admin();
  begin
    perform public.set_admin_role(auth.uid(), 'support_admin', true);
    raise exception 'Administrator changed their own role';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.set_admin_role('00000000-0000-4000-8000-000000000002', 'super_admin', true);
    raise exception 'Administrator bootstrapped another Super Admin through RPC';
  exception when insufficient_privilege then null;
  end;
  perform public.set_admin_role('00000000-0000-4000-8000-000000000002', 'support_admin', true);
  perform public.set_admin_role('00000000-0000-4000-8000-000000000002', 'support_admin', true);
  perform public.set_account_status('00000000-0000-4000-8000-000000000003', 'suspended');
end;
$$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';
do $$
begin
  assert (select count(*) = 3 from public.customers);
  assert not public.can_access_super_admin();
  begin
    perform public.set_admin_role('00000000-0000-4000-8000-000000000003', 'support_admin', true);
    raise exception 'Support admin escalated privileges';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';
select public.set_admin_role('00000000-0000-4000-8000-000000000002', 'support_admin', false);

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';
do $$
begin
  assert (select count(*) = 1 from public.customers);
end;
$$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';
do $$
declare
  affected integer;
begin
  assert not exists(select from public.profiles);
  assert not exists(select from public.customers);
  assert not public.can_access_super_admin();
  update public.profiles set display_name = 'Blocked';
  get diagnostics affected = row_count;
  assert affected = 0;
end;
$$;

reset role;
set local role service_role;
select public.record_kyc_access('00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000010','verification','denied');
do $$ begin
  begin
    perform public.record_kyc_access(gen_random_uuid(),gen_random_uuid(),'arbitrary text','delivered');
    raise exception 'Unstructured event accepted';
  exception when invalid_parameter_value then null; end;
end $$;
reset role;
do $$
begin
  assert (select count(*)=1 from lokal_private.audit_events where entity='kyc_access'
    and new_value=jsonb_build_object('version_id','00000000-0000-4000-8000-000000000010','purpose','verification','decision','denied'));
  begin update lokal_private.audit_events set entity='changed';
    raise exception 'Audit update allowed'; exception when insufficient_privilege then null; end;
  begin delete from lokal_private.audit_events;
    raise exception 'Audit delete allowed'; exception when insufficient_privilege then null; end;
  begin truncate lokal_private.audit_events;
    raise exception 'Audit truncate allowed'; exception when insufficient_privilege then null; end;
  assert (select count(*) = 2 from lokal_private.audit_events
    where entity = 'admin_role_assignments' and actor_id = '00000000-0000-4000-8000-000000000001');
  assert (select count(*) = 1 from lokal_private.audit_events
    where entity = 'profiles' and new_value ->> 'status' = 'suspended'
      and not new_value ? 'display_name');
end;
$$;

rollback;
