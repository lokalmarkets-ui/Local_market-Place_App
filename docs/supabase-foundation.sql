-- Historical review draft. The phase 01 migration is the executable source.
-- Intended for an approved Supabase database after local testing.
begin;

create schema lokal_private;
revoke all on schema lokal_private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key references public.profiles(id) on delete restrict,
  status text not null default 'active' check (status in ('active', 'suspended', 'closed')),
  created_at timestamptz not null default now()
);

create table lokal_private.admin_roles (
  code text primary key
);

create table lokal_private.admin_permissions (
  code text primary key
);

create table lokal_private.admin_role_permissions (
  role_code text references lokal_private.admin_roles(code),
  permission_code text references lokal_private.admin_permissions(code),
  primary key (role_code, permission_code)
);

create table lokal_private.admin_role_assignments (
  profile_id uuid references public.profiles(id) on delete restrict,
  role_code text references lokal_private.admin_roles(code),
  primary key (profile_id, role_code)
);

create index admin_role_permissions_permission_idx
  on lokal_private.admin_role_permissions (permission_code);
create index admin_role_assignments_role_idx
  on lokal_private.admin_role_assignments (role_code);

create table lokal_private.audit_events (
  id bigint generated always as identity primary key,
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

insert into lokal_private.admin_permissions (code) values ('customers.read');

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
      from lokal_private.admin_role_assignments as assignment
      join lokal_private.admin_role_permissions as permission using (role_code)
      where assignment.profile_id = auth.uid()
        and permission.permission_code = requested_permission
    );
$$;

revoke all on function lokal_private.has_admin_permission(text) from public, anon, authenticated, service_role;
grant execute on function lokal_private.has_admin_permission(text) to authenticated;

create policy profiles_read_owner on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy profiles_update_owner on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy customers_read_owner on public.customers
  for select to authenticated using ((select auth.uid()) = id);

create policy customers_read_global_admin on public.customers
  for select to authenticated
  using ((select lokal_private.has_admin_permission('customers.read')));

create function lokal_private.audit_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Trigger attaches only to role tables containing codes and profile IDs.
  insert into lokal_private.audit_events (
    actor_id, database_user, entity, operation, previous_value, new_value
  ) values (
    auth.uid(), session_user, tg_table_name, tg_op,
    case when tg_op <> 'INSERT' then to_jsonb(old) end,
    case when tg_op <> 'DELETE' then to_jsonb(new) end
  );
  return null;
end;
$$;

revoke all on function lokal_private.audit_role_change() from public, anon, authenticated, service_role;

create trigger audit_admin_roles after insert or update or delete on lokal_private.admin_roles
  for each row execute function lokal_private.audit_role_change();
create trigger audit_admin_permissions after insert or update or delete on lokal_private.admin_permissions
  for each row execute function lokal_private.audit_role_change();
create trigger audit_admin_role_permissions after insert or update or delete on lokal_private.admin_role_permissions
  for each row execute function lokal_private.audit_role_change();
create trigger audit_admin_role_assignments after insert or update or delete on lokal_private.admin_role_assignments
  for each row execute function lokal_private.audit_role_change();

insert into storage.buckets (id, name, public)
values ('provider-kyc', 'provider-kyc', false);

-- Reserve KYC access for an approved server workflow, even if another bucket has broad policies.
create policy restrict_direct_kyc_access on storage.objects
  as restrictive for all to anon, authenticated
  using (bucket_id <> 'provider-kyc')
  with check (bucket_id <> 'provider-kyc');

commit;
