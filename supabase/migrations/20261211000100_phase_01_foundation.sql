begin;

create schema lokal_private;
revoke all on schema lokal_private from public, anon, authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Customer'
    check (char_length(btrim(display_name)) between 1 and 120),
  status text not null default 'active' check (status in ('active', 'suspended', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table lokal_private.admin_roles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9_]*$')
);

create table lokal_private.admin_permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9_]*[.][a-z][a-z0-9_]*$')
);

create table lokal_private.admin_role_permissions (
  role_id uuid not null references lokal_private.admin_roles(id),
  permission_id uuid not null references lokal_private.admin_permissions(id),
  primary key (role_id, permission_id)
);

create table lokal_private.admin_role_assignments (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references lokal_private.admin_roles(id),
  created_at timestamptz not null default now(),
  primary key (profile_id, role_id)
);

create index admin_role_permissions_permission_idx
  on lokal_private.admin_role_permissions (permission_id);
create index admin_role_assignments_role_idx
  on lokal_private.admin_role_assignments (role_id);

create table lokal_private.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  database_user name not null,
  entity text not null,
  operation text not null check (operation in ('INSERT', 'UPDATE', 'DELETE')),
  previous_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);

create index audit_events_entity_time_idx
  on lokal_private.audit_events (entity, created_at desc);

-- No client grants, no cascade to Auth users, and no routine rewriting of history.
create function lokal_private.reject_audit_mutation()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'Audit history is append only' using errcode = '42501';
end;
$$;
create trigger immutable_audit before update or delete or truncate on lokal_private.audit_events
  for each statement execute function lokal_private.reject_audit_mutation();

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table lokal_private.admin_roles enable row level security;
alter table lokal_private.admin_permissions enable row level security;
alter table lokal_private.admin_role_permissions enable row level security;
alter table lokal_private.admin_role_assignments enable row level security;
alter table lokal_private.audit_events enable row level security;

revoke all on public.profiles, public.customers from public, anon, authenticated, service_role;
revoke all on all tables in schema lokal_private from public, anon, authenticated, service_role;
grant select on public.profiles, public.customers to authenticated;
grant update (display_name) on public.profiles to authenticated;

create function lokal_private.create_customer_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.customers (id) values (new.id);
  return new;
end;
$$;

create function lokal_private.touch_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create function lokal_private.has_admin_permission(requested_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
    and exists (
      select 1
      from public.profiles as profile
      join lokal_private.admin_role_assignments as assignment on assignment.profile_id = profile.id
      join lokal_private.admin_role_permissions as mapping on mapping.role_id = assignment.role_id
      join lokal_private.admin_permissions as permission on permission.id = mapping.permission_id
      where profile.id = auth.uid()
        and profile.status = 'active'
        and permission.code = requested_permission
    );
$$;

-- Resolve against the current row, including when an existing JWT is still valid.
create function lokal_private.active_owner_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.profiles where id=auth.uid() and status='active';
$$;

create policy profiles_read_owner on public.profiles
  for select to authenticated using ((select lokal_private.active_owner_id()) = id);

create policy profiles_read_customer_admin on public.profiles
  for select to authenticated using (
    (select lokal_private.has_admin_permission('customers.read'))
    and exists (select 1 from public.customers where customers.id = profiles.id)
  );

create policy profiles_update_active_owner on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id and status = 'active')
  with check ((select auth.uid()) = id and status = 'active');

create policy customers_read_owner on public.customers
  for select to authenticated using ((select lokal_private.active_owner_id()) = id);

create policy customers_read_global_admin on public.customers
  for select to authenticated
  using ((select lokal_private.has_admin_permission('customers.read')));

create function lokal_private.audit_foundation_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  before_change jsonb;
  after_change jsonb;
begin
  if tg_table_name = 'profiles' then
    before_change := jsonb_build_object('id', old.id, 'status', old.status);
    after_change := jsonb_build_object('id', new.id, 'status', new.status);
  else
    if tg_op <> 'INSERT' then
      before_change := to_jsonb(old);
    end if;
    if tg_op <> 'DELETE' then
      after_change := to_jsonb(new);
    end if;
  end if;

  insert into lokal_private.audit_events (
    actor_id, database_user, entity, operation, previous_value, new_value
  ) values (
    auth.uid(), session_user, tg_table_name, tg_op, before_change, after_change
  );
  return null;
end;
$$;

-- Owner-operated only. The operator independently verifies the intended UUID.
-- Never expose this invoker function through a client schema or grant it to service_role.
create function lokal_private.bootstrap_super_admin(target_id uuid) returns void
language plpgsql security invoker set search_path='' as $$
begin
  lock table lokal_private.admin_role_assignments in share row exclusive mode;
  if exists(select from lokal_private.admin_role_assignments a
      join lokal_private.admin_roles r on r.id=a.role_id where r.code='super_admin') then
    raise exception 'Super Admin already assigned' using errcode='42501';
  end if;
  perform 1 from public.profiles p join auth.users u on u.id=p.id
    where p.id=target_id and p.status='active' and u.email_confirmed_at is not null
      and exists(select from auth.mfa_factors f where f.user_id=u.id
        and f.factor_type='totp' and f.status='verified') for update of p;
  if not found then
    raise exception 'Verified active identity and TOTP required' using errcode='42501';
  end if;
  insert into lokal_private.admin_role_assignments(profile_id,role_id)
    select target_id,id from lokal_private.admin_roles where code='super_admin';
  if not found then raise exception 'Missing Super Admin role'; end if;
end;
$$;

-- Internal server audit sink. Only fixed decisions and opaque identifiers are accepted.
create function public.record_kyc_access(actor uuid, document_version uuid, purpose text, decision text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if actor is null or document_version is null or purpose is null or decision is null
    or purpose not in ('verification','appeal')
    or decision not in ('denied','authorized','delivered','failed') then
    raise exception 'Invalid access event' using errcode='22023';
  end if;
  insert into lokal_private.audit_events(actor_id,database_user,entity,operation,new_value)
    values(actor,session_user,'kyc_access','INSERT',
      jsonb_build_object('version_id',document_version,'purpose',purpose,'decision',decision));
end;
$$;
revoke all on function public.record_kyc_access(uuid,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.record_kyc_access(uuid,uuid,text,text) to service_role;

create function public.set_admin_role(target_profile_id uuid, target_role_code text, assigned boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_status text;
  target_role_id uuid;
begin
  if not lokal_private.has_admin_permission('roles.manage')
     or target_profile_id is not distinct from auth.uid()
     or target_role_code = 'super_admin' then
    raise exception 'Role change denied' using errcode = '42501';
  end if;

  if assigned is null then
    raise exception 'Assignment action is required' using errcode = '22023';
  end if;

  select status into strict target_status from public.profiles where id = target_profile_id for update;
  select id into strict target_role_id from lokal_private.admin_roles where code = target_role_code;

  if assigned then
    if target_status <> 'active' then
      raise exception 'An active account is required' using errcode = '22023';
    end if;
    insert into lokal_private.admin_role_assignments (profile_id, role_id)
    values (target_profile_id, target_role_id)
    on conflict (profile_id, role_id) do nothing;
  else
    delete from lokal_private.admin_role_assignments
    where profile_id = target_profile_id and role_id = target_role_id;
  end if;
end;
$$;

create function public.set_account_status(target_profile_id uuid, new_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_status text;
begin
  if not lokal_private.has_admin_permission('accounts.manage')
     or target_profile_id is not distinct from auth.uid() then
    raise exception 'Account status change denied' using errcode = '42501';
  end if;

  if new_status is null or new_status not in ('active', 'suspended', 'closed') then
    raise exception 'Invalid account status' using errcode = '22023';
  end if;

  select status into strict current_status from public.profiles where id = target_profile_id for update;
  if exists (
    select 1 from lokal_private.admin_role_assignments
    where profile_id = target_profile_id
  ) then
    raise exception 'Account status change denied for assigned administrators' using errcode = '42501';
  end if;

  if current_status = 'closed' and new_status <> 'closed' then
    raise exception 'Closed accounts cannot be reopened through this operation' using errcode = '22023';
  end if;

  update public.profiles set status = new_status
  where id = target_profile_id and status <> new_status;
end;
$$;

create function public.can_access_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select lokal_private.has_admin_permission('roles.manage')
    and exists (
      select 1
      from lokal_private.admin_role_assignments as assignment
      join lokal_private.admin_roles as role on role.id = assignment.role_id
      where assignment.profile_id = auth.uid() and role.code = 'super_admin'
    );
$$;

revoke all on all functions in schema lokal_private from public, anon, authenticated, service_role;
grant execute on function lokal_private.has_admin_permission(text) to authenticated;
grant execute on function lokal_private.active_owner_id() to authenticated;
revoke all on function public.set_admin_role(uuid, text, boolean), public.set_account_status(uuid, text), public.can_access_super_admin()
  from public, anon, authenticated, service_role;
grant execute on function public.set_admin_role(uuid, text, boolean), public.set_account_status(uuid, text), public.can_access_super_admin()
  to authenticated;

create trigger lokal_create_customer_profile after insert on auth.users
  for each row execute function lokal_private.create_customer_profile();
create trigger touch_profile before update on public.profiles
  for each row execute function lokal_private.touch_profile();
create trigger audit_account_status after update of status on public.profiles
  for each row when (old.status is distinct from new.status)
  execute function lokal_private.audit_foundation_change();
create trigger audit_admin_roles after insert or update or delete on lokal_private.admin_roles
  for each row execute function lokal_private.audit_foundation_change();
create trigger audit_admin_permissions after insert or update or delete on lokal_private.admin_permissions
  for each row execute function lokal_private.audit_foundation_change();
create trigger audit_admin_role_permissions after insert or update or delete on lokal_private.admin_role_permissions
  for each row execute function lokal_private.audit_foundation_change();
create trigger audit_admin_role_assignments after insert or update or delete on lokal_private.admin_role_assignments
  for each row execute function lokal_private.audit_foundation_change();

insert into lokal_private.admin_roles (code) values
  ('super_admin'), ('operations_admin'), ('verification_admin'), ('finance_admin'), ('support_admin');

insert into lokal_private.admin_permissions (code) values
  ('customers.read'), ('accounts.manage'), ('roles.manage');

insert into lokal_private.admin_role_permissions (role_id, permission_id)
select role.id, permission.id
from lokal_private.admin_roles as role
cross join lokal_private.admin_permissions as permission
where role.code = 'super_admin'
   or (role.code in ('operations_admin', 'support_admin') and permission.code = 'customers.read');

-- Provision provider-kyc separately using the Storage API after these policies exist.
create policy restrict_direct_kyc_bucket_access on storage.buckets
  as restrictive for all to anon, authenticated
  using (id <> 'provider-kyc')
  with check (id <> 'provider-kyc');

create policy restrict_direct_kyc_object_access on storage.objects
  as restrictive for all to anon, authenticated
  using (bucket_id <> 'provider-kyc')
  with check (bucket_id <> 'provider-kyc');

commit;
