-- Review only. Phase 02 geography after the identity foundation.
begin;
insert into lokal_private.admin_permissions(code) values ('locations.manage');
insert into lokal_private.admin_role_permissions(role_id,permission_id)
select r.id,p.id from lokal_private.admin_roles r cross join lokal_private.admin_permissions p
where r.code='super_admin' and p.code='locations.manage';

create domain public.location_name as text check(
  length(value) between 1 and 60 and value=normalize(value,NFKC)
  and value=btrim(regexp_replace(value,'[[:space:]]+',' ','g'))
);
create type public.coverage_status as enum ('Live','Pilot','Disabled');
create table public.states (
  id uuid primary key default gen_random_uuid(),
  name public.location_name not null
);
create unique index states_name on public.states(lower(name));
create table public.cities (
  id uuid primary key default gen_random_uuid(),
  state_id uuid not null references public.states(id) on delete restrict,
  name public.location_name not null,
  active boolean not null default false,
  availability public.coverage_status not null default 'Disabled',
  archived_at timestamptz
);
create unique index city_name on public.cities(state_id,lower(name));
create index city_launch on public.cities(active,availability) where archived_at is null;
create table public.service_zones (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id) on delete restrict,
  name public.location_name not null,
  availability public.coverage_status not null default 'Disabled',
  unique(city_id,id)
);
create unique index zone_name on public.service_zones(city_id,lower(name));
create table public.localities (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id) on delete restrict,
  zone_id uuid not null,
  name public.location_name not null,
  availability public.coverage_status not null default 'Disabled',
  foreign key(city_id,zone_id) references public.service_zones(city_id,id) on delete restrict
);
create unique index locality_name on public.localities(city_id,lower(name));
create index locality_zone on public.localities(zone_id,availability);
create table public.pincodes (
  code text primary key check(code ~ '^[1-9][0-9]{5}$')
);
create table public.locality_pincodes (
  id uuid primary key default gen_random_uuid(),
  locality_id uuid not null references public.localities(id) on delete restrict,
  pincode text not null references public.pincodes(code) on delete restrict,
  availability public.coverage_status not null default 'Disabled',
  unique(locality_id,pincode)
);
create index pincode_lookup on public.locality_pincodes(pincode,availability,locality_id);

create function lokal_private.check_location_parent() returns trigger language plpgsql set search_path='' as $$
declare city_ref uuid;
begin
  if tg_table_name='cities' then
    if old.archived_at is not null then raise check_violation using message='Archived city'; end if;
    return new;
  elsif tg_table_name='locality_pincodes' then
    select city_id into city_ref from public.localities where id=new.locality_id for share;
    if tg_op='UPDATE' and city_ref is distinct from (select city_id from public.localities where id=old.locality_id)
      then raise check_violation using message='Cross-city mapping'; end if;
  else
    city_ref:=new.city_id;
    if tg_op='UPDATE' and old.city_id<>new.city_id then raise check_violation using message='Cross-city move'; end if;
  end if;
  perform 1 from public.cities where id=city_ref and archived_at is null for share;
  if not found then raise check_violation using message='Unavailable city'; end if;
  return new;
end $$;
revoke all on function lokal_private.check_location_parent() from public;
create trigger lock_archived before update on public.cities for each row execute function lokal_private.check_location_parent();

do $$
declare t text;
begin
  foreach t in array array['states','cities','service_zones','localities','pincodes','locality_pincodes'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('create policy staff_read on public.%I for select to authenticated using ((select lokal_private.has_admin_permission(''locations.manage'')))',t);
    execute format('create trigger audit_location after insert or update or delete on public.%I for each row execute function lokal_private.audit_foundation_change()',t);
    if t in ('service_zones','localities','locality_pincodes') then
      execute format('create trigger check_parent before insert or update on public.%I for each row execute function lokal_private.check_location_parent()',t);
    end if;
  end loop;
end $$;

-- Staff-only internal base for discovery. Pilot and disabled paths are excluded.
create view lokal_private.live_mappings with (security_invoker=true) as
select m.id as mapping_id, m.pincode,l.id as locality_id,z.id as zone_id,c.id as city_id,c.state_id
from public.locality_pincodes m join public.localities l on l.id=m.locality_id
join public.service_zones z on z.id=l.zone_id join public.cities c on c.id=l.city_id
where c.active and c.archived_at is null and c.availability='Live' and z.availability='Live'
  and l.availability='Live' and m.availability='Live';
revoke all on lokal_private.live_mappings from public,anon,authenticated,service_role;
commit;
