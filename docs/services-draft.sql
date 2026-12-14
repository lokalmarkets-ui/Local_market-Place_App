-- Review only. Install after catalog-draft and before catalog-links and location-links.
begin;
insert into lokal_private.admin_permissions(code) values ('booking.manage');
insert into lokal_private.admin_role_permissions(role_id,permission_id)
select r.id,p.id from lokal_private.admin_roles r cross join lokal_private.admin_permissions p
where r.code='super_admin' and p.code='booking.manage';

create table public.services (
  id uuid primary key default gen_random_uuid(),
  subcategory_id uuid not null references public.service_subcategories(id) on delete restrict,
  name text not null check(length(btrim(name)) between 1 and 100),
  description text not null default '' check(length(description)<=500),
  active boolean not null default false
);
create unique index service_name on public.services(subcategory_id,lower(btrim(name)));
create index service_activity on public.services(subcategory_id,active);
create table public.platform_booking_rules (
  version bigint generated always as identity primary key,
  commission_bps integer not null check(commission_bps between 0 and 10000),
  gst_bps integer not null check(gst_bps between 0 and 10000),
  convenience_paise bigint not null check(convenience_paise>=0),
  free_cancellation_hours integer not null check(free_cancellation_hours>=0),
  late_cancellation_paise bigint not null check(late_cancellation_paise>=0),
  require_extra_approval boolean not null,
  published_at timestamptz not null default now()
);
create table public.booking_configurations (
  service_id uuid primary key references public.services(id) on delete restrict,
  pricing text not null check(pricing in ('Fixed','Hourly')),
  rate_paise bigint not null check(rate_paise>0),
  minimum_paise bigint not null check(minimum_paise>=0),
  check(pricing<>'Fixed' or minimum_paise<=rate_paise),
  duration_minutes integer not null check(duration_minutes between 1 and 1440),
  instant boolean not null,
  scheduled boolean not null,
  check(instant or scheduled),
  advance_days integer,
  notice_minutes integer,
  acceptance_minutes integer not null check(acceptance_minutes>0),
  expiry_minutes integer not null check(expiry_minutes>=acceptance_minutes),
  rescheduling boolean not null,
  provider_required boolean not null,
  check((scheduled and advance_days is not null and advance_days>0 and notice_minutes is not null
    and notice_minutes>=expiry_minutes and notice_minutes<advance_days::bigint*1440)
    or (not scheduled and advance_days is null and notice_minutes is null and not rescheduling))
);
create table public.booking_slots (
  service_id uuid not null references public.booking_configurations(service_id) on delete restrict,
  start_minute integer not null check(start_minute between 0 and 1439),
  primary key(service_id,start_minute)
);
create table lokal_private.service_configuration_versions (
  version bigint generated always as identity primary key,
  service_id uuid not null references public.services(id) on delete restrict,
  snapshot jsonb not null,
  created_at timestamptz not null default now(),
  actor_id uuid,
  unique(service_id,version)
);
alter table lokal_private.service_configuration_versions enable row level security;
revoke all on lokal_private.service_configuration_versions from public,anon,authenticated,service_role;

create function lokal_private.immutable_rules() returns trigger language plpgsql set search_path='' as $$
begin raise check_violation using message='Configuration history is append only'; end $$;
revoke all on function lokal_private.immutable_rules() from public;
create trigger immutable_rules before update or delete on public.platform_booking_rules
  for each row execute function lokal_private.immutable_rules();
create trigger immutable_versions before update or delete on lokal_private.service_configuration_versions
  for each row execute function lokal_private.immutable_rules();

do $$
declare t text;
begin
  foreach t in array array['services','platform_booking_rules','booking_configurations','booking_slots'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('create policy staff_read on public.%I for select to authenticated using ((select lokal_private.has_admin_permission(''booking.manage'')))',t);
    execute format('create trigger audit_booking after insert or update or delete on public.%I for each row execute function lokal_private.audit_foundation_change()',t);
  end loop;
end $$;
commit;
