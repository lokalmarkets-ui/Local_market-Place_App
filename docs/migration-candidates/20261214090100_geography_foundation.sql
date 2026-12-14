-- Phase 10 candidate: geography and service-area source data.
-- Depends on Phase 01 admin identity/audit and Phase 09 catalog baseline.
-- Prepared locally; not approved for hosted deployment.
begin;

insert into lokal_private.admin_permissions(code) values ('locations.manage'),('locations.publish');
insert into lokal_private.admin_role_permissions(role_id,permission_id)
select r.id,p.id from lokal_private.admin_roles r cross join lokal_private.admin_permissions p
where r.code='super_admin' and p.code in ('locations.manage','locations.publish');

create domain public.location_name as text check (
  length(value) between 1 and 60
  and value=normalize(value,NFKC)
  and value=btrim(regexp_replace(value,'[[:space:]]+',' ','g'))
);
create type public.coverage_status as enum ('Live','Pilot','Disabled');

create table public.states (
  id uuid primary key default gen_random_uuid(),
  name public.location_name not null,
  created_at timestamptz not null default now(),
  unique(name)
);
create unique index state_name_key on public.states(lower(name));

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  state_id uuid not null references public.states(id) on delete restrict,
  name public.location_name not null,
  active boolean not null default false,
  availability public.coverage_status not null default 'Disabled',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(state_id,id)
);
create unique index city_name_key on public.cities(state_id,lower(name));
create index city_status_idx on public.cities(active,availability) where archived_at is null;

create table public.service_zones (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id) on delete restrict,
  name public.location_name not null,
  active boolean not null default false,
  availability public.coverage_status not null default 'Disabled',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(city_id,id)
);
create unique index zone_name_key on public.service_zones(city_id,lower(name));
create index zone_status_idx on public.service_zones(city_id,active,availability) where archived_at is null;

create table public.localities (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null,
  zone_id uuid not null,
  name public.location_name not null,
  active boolean not null default false,
  availability public.coverage_status not null default 'Disabled',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(city_id,zone_id) references public.service_zones(city_id,id) on delete restrict,
  unique(city_id,id)
);
create unique index locality_name_key on public.localities(city_id,lower(name));
create index locality_zone_status_idx on public.localities(zone_id,active,availability) where archived_at is null;

create table public.pincodes (
  code text primary key check(code ~ '^[1-9][0-9]{5}$'),
  created_at timestamptz not null default now()
);
create table public.locality_pincodes (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null,
  locality_id uuid not null,
  pincode text not null references public.pincodes(code) on delete restrict,
  active boolean not null default false,
  availability public.coverage_status not null default 'Disabled',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(city_id,locality_id) references public.localities(city_id,id) on delete restrict,
  unique(locality_id,pincode)
);
create index locality_pincode_lookup on public.locality_pincodes(pincode,active,availability,locality_id)
  where archived_at is null;

-- Parent-row locking serializes child creation with parent archival. Hierarchy keys are immutable.
create function lokal_private.guard_geography_write() returns trigger
language plpgsql security definer set search_path='' as $$
declare city_ref uuid; parent_archived timestamptz;
begin
  if tg_op='UPDATE' then
    if tg_table_name='cities' then
      if old.state_id<>new.state_id then raise check_violation using message='City state is immutable'; end if;
    elsif tg_table_name='service_zones' then
      if old.city_id<>new.city_id then raise check_violation using message='Zone city is immutable'; end if;
    elsif tg_table_name='localities' then
      if old.city_id<>new.city_id or old.zone_id<>new.zone_id then raise check_violation using message='Locality parent is immutable'; end if;
    elsif tg_table_name='locality_pincodes' then
      if old.city_id<>new.city_id or old.locality_id<>new.locality_id then raise check_violation using message='Pincode locality is immutable'; end if;
    end if;
    if old.archived_at is not null then raise check_violation using message='Archived geography is immutable'; end if;
    if (old.active is distinct from new.active or old.availability is distinct from new.availability or
        old.archived_at is distinct from new.archived_at)
       and not lokal_private.has_admin_permission('locations.publish') then raise insufficient_privilege; end if;
    new.updated_at:=clock_timestamp();
  elsif new.active or new.availability<>'Disabled' or new.archived_at is not null then
    if not lokal_private.has_admin_permission('locations.publish') then raise insufficient_privilege; end if;
  end if;

  if tg_table_name='cities' then return new;
  elsif tg_table_name='service_zones' then city_ref:=new.city_id;
  elsif tg_table_name='localities' then
    city_ref:=new.city_id;
    perform 1 from public.service_zones where id=new.zone_id and city_id=city_ref and archived_at is null for update;
    if not found then raise check_violation using message='Unavailable zone'; end if;
  elsif tg_table_name='locality_pincodes' then
    city_ref:=new.city_id;
    perform 1 from public.localities where id=new.locality_id and city_id=city_ref and archived_at is null for update;
    if not found then raise check_violation using message='Unavailable locality'; end if;
  else
    return new;
  end if;

  select archived_at into parent_archived from public.cities where id=city_ref for update;
  if not found or parent_archived is not null then raise check_violation using message='Unavailable city'; end if;
  return new;
end $$;
revoke all on function lokal_private.guard_geography_write() from public,anon,authenticated,service_role;

create function lokal_private.audit_geography_change() returns trigger
language plpgsql security definer set search_path='' as $$
declare previous_value jsonb; next_value jsonb;
begin
  if tg_op<>'INSERT' then previous_value:=to_jsonb(old); end if;
  if tg_op<>'DELETE' then next_value:=to_jsonb(new); end if;
  insert into lokal_private.audit_events(actor_id,database_user,entity,operation,previous_value,new_value)
  values(auth.uid(),session_user,tg_table_name,tg_op,previous_value,next_value);
  return null;
end $$;
revoke all on function lokal_private.audit_geography_change() from public,anon,authenticated,service_role;

do $$
declare t text;
begin
  foreach t in array array['states','cities','service_zones','localities','pincodes','locality_pincodes'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
    execute format('grant select,insert,update on public.%I to authenticated',t);
    execute format('create policy locations_staff on public.%I for all to authenticated using ((select lokal_private.has_admin_permission(''locations.manage''))) with check ((select lokal_private.has_admin_permission(''locations.manage'')))',t);
    execute format('create trigger audit_geography after insert or update or delete on public.%I for each row execute function lokal_private.audit_geography_change()',t);
  end loop;
  foreach t in array array['service_zones','localities','locality_pincodes'] loop
    execute format('create trigger guard_geography before insert or update on public.%I for each row execute function lokal_private.guard_geography_write()',t);
  end loop;
  execute 'create trigger guard_geography before insert or update on public.cities for each row execute function lokal_private.guard_geography_write()';
end $$;

create function lokal_private.is_live_mapping(mapping uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from public.locality_pincodes m
    join public.localities l on l.id=m.locality_id and l.city_id=m.city_id
    join public.service_zones z on z.id=l.zone_id and z.city_id=l.city_id
    join public.cities c on c.id=z.city_id
    where m.id=mapping and m.active and m.availability='Live' and m.archived_at is null
      and l.active and l.availability='Live' and l.archived_at is null
      and z.active and z.availability='Live' and z.archived_at is null
      and c.active and c.availability='Live' and c.archived_at is null
  )
$$;
revoke all on function lokal_private.is_live_mapping(uuid) from public,anon,authenticated,service_role;

-- One bounded, permission-checked projection for ADM-09. It exposes no provider/customer data.
create function public.admin_geography_tree()
returns table(place_id uuid,level text,name text,parent_id uuid,state_name text,active boolean,archived boolean,availability text)
language plpgsql stable security definer set search_path='' as $$
begin
  if not lokal_private.has_admin_permission('locations.manage') then raise insufficient_privilege; end if;
  return query
    select c.id,'City'::text,c.name::text,null::uuid,s.name::text,c.active,c.archived_at is not null,c.availability::text
      from public.cities c join public.states s on s.id=c.state_id
    union all
    select z.id,'Service Zone',z.name::text,z.city_id,s.name::text,z.active,z.archived_at is not null,z.availability::text
      from public.service_zones z join public.cities c on c.id=z.city_id join public.states s on s.id=c.state_id
    union all
    select l.id,'Locality',l.name::text,l.zone_id,s.name::text,l.active,l.archived_at is not null,l.availability::text
      from public.localities l join public.cities c on c.id=l.city_id join public.states s on s.id=c.state_id
    union all
    select m.id,'Pincode',p.code::text,m.locality_id,s.name::text,m.active,m.archived_at is not null,m.availability::text
      from public.locality_pincodes m join public.pincodes p on p.code=m.pincode
      join public.cities c on c.id=m.city_id join public.states s on s.id=c.state_id
    order by 2,3,1;
end $$;
revoke all on function public.admin_geography_tree() from public,anon,authenticated,service_role;
grant execute on function public.admin_geography_tree() to authenticated;

-- Creation, edits and archival for one hierarchy row are atomic and retain all linked history.
create function public.save_admin_geography(
  p_level text,p_id uuid,p_parent uuid,p_state text,p_name text,p_active boolean,p_availability text,p_archive boolean default false
) returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid:=coalesce(p_id,gen_random_uuid()); state_ref uuid; city_ref uuid; locality_ref uuid;
begin
  if not lokal_private.has_admin_permission('locations.manage') then raise insufficient_privilege; end if;
  if p_level not in ('City','Service Zone','Locality','Pincode') or nullif(btrim(p_name),'') is null
     or length(p_name)>60 or p_name<>btrim(regexp_replace(p_name,'[[:space:]]+',' ','g'))
     or p_availability not in ('Live','Pilot','Disabled') or p_active is null then
    raise check_violation using message='Invalid geography value';
  end if;
  if (p_active or p_availability<>'Disabled' or p_archive)
     and not lokal_private.has_admin_permission('locations.publish') then raise insufficient_privilege; end if;
  if p_level='City' then
    if p_parent is not null or nullif(btrim(p_state),'') is null or length(p_state)>60 then raise check_violation using message='City state required'; end if;
    if p_id is null then
      insert into public.states(name) values(btrim(regexp_replace(p_state,'[[:space:]]+',' ','g'))) on conflict do nothing;
      select id into state_ref from public.states where lower(name)=lower(btrim(regexp_replace(p_state,'[[:space:]]+',' ','g'))) for share;
      insert into public.cities(id,state_id,name,active,availability)
        values(result,state_ref,p_name,p_active,p_availability::public.coverage_status);
    else
      update public.cities set name=p_name,active=case when p_archive then false else p_active end,
        availability=case when p_archive then 'Disabled'::public.coverage_status else p_availability::public.coverage_status end,
        archived_at=case when p_archive then coalesce(archived_at,clock_timestamp()) else archived_at end
        where id=p_id returning id into result;
    end if;
  elsif p_level='Service Zone' then
    if p_parent is null then raise check_violation using message='City required'; end if;
    if p_id is null then insert into public.service_zones(id,city_id,name,active,availability) values(result,p_parent,p_name,p_active,p_availability::public.coverage_status);
    else update public.service_zones set name=p_name,active=case when p_archive then false else p_active end,
      availability=case when p_archive then 'Disabled'::public.coverage_status else p_availability::public.coverage_status end,
      archived_at=case when p_archive then coalesce(archived_at,clock_timestamp()) else archived_at end where id=p_id returning id into result; end if;
  elsif p_level='Locality' then
    if p_parent is null then raise check_violation using message='Service zone required'; end if;
    select city_id into city_ref from public.service_zones where id=p_parent and archived_at is null for share;
    if not found then raise check_violation using message='Unavailable service zone'; end if;
    if p_id is null then insert into public.localities(id,city_id,zone_id,name,active,availability) values(result,city_ref,p_parent,p_name,p_active,p_availability::public.coverage_status);
    else update public.localities set name=p_name,active=case when p_archive then false else p_active end,
      availability=case when p_archive then 'Disabled'::public.coverage_status else p_availability::public.coverage_status end,
      archived_at=case when p_archive then coalesce(archived_at,clock_timestamp()) else archived_at end where id=p_id returning id into result; end if;
  else
    if p_parent is null or p_name !~ '^[1-9][0-9]{5}$' then raise check_violation using message='Valid locality and six-digit pincode required'; end if;
    select city_id into city_ref from public.localities where id=p_parent and archived_at is null for share;
    if not found then raise check_violation using message='Unavailable locality'; end if;
    insert into public.pincodes(code) values(p_name) on conflict(code) do nothing;
    if p_id is null then
      insert into public.locality_pincodes(id,city_id,locality_id,pincode,active,availability)
        values(result,city_ref,p_parent,p_name,p_active,p_availability::public.coverage_status);
    else
      update public.locality_pincodes set pincode=p_name,active=case when p_archive then false else p_active end,
        availability=case when p_archive then 'Disabled'::public.coverage_status else p_availability::public.coverage_status end,
        archived_at=case when p_archive then coalesce(archived_at,clock_timestamp()) else archived_at end
        where id=p_id returning id into result;
    end if;
  end if;
  if not found then raise no_data_found; end if;
  return result;
end $$;
revoke all on function public.save_admin_geography(text,uuid,uuid,text,text,boolean,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.save_admin_geography(text,uuid,uuid,text,text,boolean,text,boolean) to authenticated;

commit;
