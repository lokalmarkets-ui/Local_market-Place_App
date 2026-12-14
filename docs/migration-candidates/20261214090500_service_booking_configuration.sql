-- ADM-10 foundation. Requires catalog Phase 09, geography 20261214090100, and Phase 01.
-- Kept outside Supabase migration discovery pending local validation and the consolidated approval.
begin;

insert into lokal_private.admin_permissions(code) values ('services.manage'),('services.publish'),('booking.manage') on conflict do nothing;
insert into lokal_private.admin_role_permissions(role_id,permission_id)
select r.id,p.id from lokal_private.admin_roles r cross join lokal_private.admin_permissions p
where r.code='super_admin' and p.code in ('services.manage','services.publish','booking.manage') on conflict do nothing;

create table public.services(
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null,
  subcategory_id uuid not null,
  name text not null check(length(btrim(name)) between 1 and 100 and name=normalize(name,NFKC)),
  description text not null default '' check(length(description)<=500),
  status text not null default 'Inactive' check(status in ('Active','Inactive','Archived')),
  pricing text not null default 'Fixed' check(pricing in ('Fixed','Hourly')),
  rate_paise bigint not null check(rate_paise>0),
  minimum_paise bigint not null default 0 check(minimum_paise>=0),
  duration_minutes integer not null check(duration_minutes between 1 and 1440),
  instant boolean not null default false,
  scheduled boolean not null default true,
  advance_days integer,
  notice_minutes integer,
  acceptance_minutes integer not null check(acceptance_minutes between 1 and 10080),
  expiry_minutes integer not null check(expiry_minutes between 1 and 10080),
  rescheduling boolean not null default false,
  provider_extra_charges boolean not null default false,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  foreign key(category_id,subcategory_id) references public.service_subcategories(category_id,id) on delete restrict,
  check(pricing<>'Fixed' or minimum_paise<=rate_paise),
  check(instant or scheduled),
  check(expiry_minutes>=acceptance_minutes),
  check((scheduled and advance_days between 1 and 365 and notice_minutes between expiry_minutes and advance_days*1440-1)
     or (not scheduled and advance_days is null and notice_minutes is null and not rescheduling))
);
create unique index service_name_normalized on public.services(category_id,subcategory_id,lower(btrim(name))) where status<>'Archived';
create index service_directory on public.services(status,created_at desc,id);

create table public.booking_slots(
  service_id uuid not null references public.services(id) on delete restrict,
  start_minute integer not null check(start_minute between 0 and 1439),
  primary key(service_id,start_minute)
);
create table public.service_skills(
  service_id uuid not null references public.services(id) on delete restrict,
  mapping_id uuid not null references public.skill_categories(id) on delete restrict,
  primary key(service_id,mapping_id)
);
create table public.service_availability(
  service_id uuid not null references public.services(id) on delete restrict,
  mapping_id uuid not null references public.locality_pincodes(id) on delete restrict,
  enabled boolean not null default true,
  primary key(service_id,mapping_id)
);
create index service_availability_mapping on public.service_availability(mapping_id,service_id) where enabled;

create table public.platform_booking_rules(
  version bigint generated always as identity primary key,
  commission_bps integer not null check(commission_bps between 0 and 10000),
  gst_bps integer not null check(gst_bps between 0 and 10000),
  convenience_paise bigint not null check(convenience_paise>=0),
  free_cancellation_hours integer not null check(free_cancellation_hours between 0 and 8760),
  late_cancellation_paise bigint not null check(late_cancellation_paise>=0),
  require_extra_approval boolean not null,
  published_at timestamptz not null default clock_timestamp(),
  actor_id uuid references public.profiles(id)
);
create table lokal_private.service_configuration_versions(
  version bigint generated always as identity primary key,
  service_id uuid not null references public.services(id) on delete restrict,
  snapshot jsonb not null,
  actor_id uuid references public.profiles(id),
  created_at timestamptz not null default clock_timestamp(),
  unique(service_id,version)
);

create function lokal_private.audit_service_configuration() returns trigger
language plpgsql security definer set search_path='' as $$
declare subject uuid; before_row jsonb; after_row jsonb;
begin
  if tg_op<>'INSERT' then before_row:=to_jsonb(old); end if;
  if tg_op<>'DELETE' then after_row:=to_jsonb(new); end if;
  subject:=coalesce((after_row->>'id')::uuid,(before_row->>'id')::uuid,
    (after_row->>'service_id')::uuid,(before_row->>'service_id')::uuid);
  insert into lokal_private.audit_events(actor_id,database_user,entity,operation,previous_value,new_value)
  values(auth.uid(),session_user,tg_table_name,tg_op,
    case when tg_op='INSERT' then null else jsonb_build_object('service_id',subject) end,
    case when tg_op='DELETE' then null else jsonb_build_object('service_id',subject) end);
  return null;
end $$;
revoke all on function lokal_private.audit_service_configuration() from public,anon,authenticated,service_role;
create function lokal_private.touch_service_configuration() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at:=clock_timestamp(); return new; end $$;
revoke all on function lokal_private.touch_service_configuration() from public,anon,authenticated,service_role;
create trigger touch_service before update on public.services for each row execute function lokal_private.touch_service_configuration();

do $$ declare t text; begin
  foreach t in array array['services','booking_slots','service_skills','service_availability','platform_booking_rules'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
    execute format('create trigger audit_service after insert or update or delete on public.%I for each row execute function lokal_private.audit_service_configuration()',t);
  end loop;
end $$;
alter table lokal_private.service_configuration_versions enable row level security;
revoke all on lokal_private.service_configuration_versions from public,anon,authenticated,service_role;
create function lokal_private.reject_service_history_change() returns trigger language plpgsql set search_path='' as $$
begin raise insufficient_privilege using message='Service configuration history is append only'; end $$;
revoke all on function lokal_private.reject_service_history_change() from public,anon,authenticated,service_role;
create trigger immutable_service_history before update or delete or truncate on lokal_private.service_configuration_versions
for each statement execute function lokal_private.reject_service_history_change();
create trigger immutable_booking_rules before update or delete or truncate on public.platform_booking_rules
for each statement execute function lokal_private.reject_service_history_change();

-- Public catalog visibility is limited to active services beneath active category parents.
grant select on public.services to anon,authenticated;
create policy marketplace_services on public.services for select to anon,authenticated using(
  services.status='Active' and exists(select from public.service_subcategories sc join public.service_categories c on c.id=sc.category_id
    where sc.id=services.subcategory_id and sc.category_id=services.category_id and sc.status='Active' and c.status='Active'));

create function public.admin_service_directory(p_search text default null,p_limit integer default 50,
  p_before_created_at timestamptz default null,p_before_id uuid default null)
returns table(service_id uuid,category_id uuid,subcategory_id uuid,name text,description text,status text,pricing text,
  rate_paise bigint,minimum_paise bigint,duration_minutes integer,instant boolean,scheduled boolean,advance_days integer,
  notice_minutes integer,acceptance_minutes integer,expiry_minutes integer,rescheduling boolean,provider_extra_charges boolean,
  skill_mappings uuid[],location_mappings uuid[],slot_minutes integer[],created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
declare needle text:=btrim(coalesce(p_search,''));
begin
  if not lokal_private.has_admin_permission('services.manage') then raise insufficient_privilege; end if;
  if length(needle)>80 or p_limit not between 1 and 100 or ((p_before_created_at is null)<>(p_before_id is null)) then
    raise check_violation using message='Invalid service directory query';
  end if;
  return query select s.id,s.category_id,s.subcategory_id,s.name,s.description,s.status,s.pricing,s.rate_paise,s.minimum_paise,
    s.duration_minutes,s.instant,s.scheduled,s.advance_days,s.notice_minutes,s.acceptance_minutes,s.expiry_minutes,s.rescheduling,
    s.provider_extra_charges,
    coalesce((select array_agg(m.mapping_id order by m.mapping_id) from public.service_skills m where m.service_id=s.id),'{}'::uuid[]),
    coalesce((select array_agg(a.mapping_id order by a.mapping_id) from public.service_availability a where a.service_id=s.id and a.enabled),'{}'::uuid[]),
    coalesce((select array_agg(b.start_minute order by b.start_minute) from public.booking_slots b where b.service_id=s.id),'{}'::integer[]),s.created_at
  from public.services s where (needle='' or position(lower(needle) in lower(s.name||' '||s.description))>0)
    and (p_before_created_at is null or (s.created_at,s.id)<(p_before_created_at,p_before_id))
  order by s.created_at desc,s.id desc limit p_limit;
end $$;
revoke all on function public.admin_service_directory(text,integer,timestamptz,uuid) from public,anon,authenticated,service_role;
grant execute on function public.admin_service_directory(text,integer,timestamptz,uuid) to authenticated;

create function public.save_admin_service(p_id uuid,p_category uuid,p_subcategory uuid,p_name text,p_description text,p_status text,
  p_pricing text,p_rate_paise bigint,p_minimum_paise bigint,p_duration integer,p_instant boolean,p_scheduled boolean,
  p_advance_days integer,p_notice_minutes integer,p_acceptance integer,p_expiry integer,p_rescheduling boolean,
  p_provider_extra_charges boolean,p_skills uuid[],p_locations uuid[],p_slots integer[])
returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid:=coalesce(p_id,gen_random_uuid()); old_status text; mapping uuid; i integer; snap jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(target::text,1405));
  if not lokal_private.has_admin_permission('services.manage') then raise insufficient_privilege; end if;
  if p_name is null or length(btrim(p_name)) not between 1 and 100 or p_name<>normalize(p_name,NFKC)
    or p_description is null or length(p_description)>500 or p_status is null or p_status not in ('Active','Inactive','Archived')
    or p_pricing is null or p_pricing not in ('Fixed','Hourly') or p_rate_paise is null or p_minimum_paise is null
    or p_rate_paise<=0 or p_minimum_paise<0
    or (p_pricing='Fixed' and p_minimum_paise>p_rate_paise) or p_duration not between 1 and 1440
    or p_instant is null or p_scheduled is null or p_rescheduling is null or p_provider_extra_charges is null
    or (not p_instant and not p_scheduled) or p_acceptance is null or p_acceptance not between 1 and 10080
    or p_expiry is null or p_expiry<p_acceptance
    or (p_scheduled and (p_advance_days is null or p_advance_days not between 1 and 365 or p_notice_minutes is null or p_notice_minutes<p_expiry or p_notice_minutes>=p_advance_days*1440))
    or (not p_scheduled and (p_advance_days is not null or p_notice_minutes is not null or p_rescheduling)) then
    raise check_violation using message='Invalid service or booking values';
  end if;
  select status into old_status from public.services where id=target for update;
  if p_id is not null and not found then raise no_data_found; end if;
  if p_id is null and p_status='Archived' then raise check_violation using message='New service cannot start archived'; end if;
  if old_status='Archived' and p_status<>'Archived' then raise check_violation using message='Archived service cannot be restored'; end if;
  if p_status='Archived' and not lokal_private.has_admin_permission('catalog.publish') then raise insufficient_privilege; end if;
  if p_status in ('Active','Archived') and old_status is distinct from p_status
    and not lokal_private.has_admin_permission('services.publish') then raise insufficient_privilege; end if;
  perform lokal_private.catalog_scope(p_category,p_subcategory,true);
  if p_skills is null or p_locations is null or p_slots is null then raise check_violation using message='Assignments and slot lists are required'; end if;
  if cardinality(p_skills)>50 or cardinality(p_locations)>500 or cardinality(p_slots)>100 then raise check_violation; end if;
  if exists(select from unnest(p_skills) x group by x having count(*)>1)
    or exists(select from unnest(p_locations) x group by x having count(*)>1)
    or exists(select from unnest(p_slots) x group by x having count(*)>1) then raise unique_violation; end if;
  foreach mapping in array p_skills loop
    perform 1 from public.skill_categories m where m.id=mapping and m.category_id=p_category
      and (m.subcategory_id is null or m.subcategory_id=p_subcategory)
      and lokal_private.live_skill_scope(m.skill_id,m.category_id,m.subcategory_id) for share;
    if not found then raise check_violation using message='Inactive or out-of-scope skill'; end if;
  end loop;
  foreach mapping in array p_locations loop
    perform 1 from public.locality_pincodes pin
      join public.localities loc on loc.id=pin.locality_id and loc.city_id=pin.city_id
      join public.service_zones zone on zone.id=loc.zone_id and zone.city_id=loc.city_id
      join public.cities city on city.id=zone.city_id
      where pin.id=mapping and pin.active and pin.availability='Live' and pin.archived_at is null
        and loc.active and loc.availability='Live' and loc.archived_at is null
        and zone.active and zone.availability='Live' and zone.archived_at is null
        and city.active and city.availability='Live' and city.archived_at is null
      for share of pin,loc,zone,city;
    if not found then raise check_violation using message='Inactive or archived service location'; end if;
  end loop;
  if p_status='Active' and (cardinality(p_locations)=0 or (p_scheduled and cardinality(p_slots)=0)) then
    raise check_violation using message='Active service needs live coverage and scheduled slots'; end if;
  if not p_scheduled and cardinality(p_slots)>0 then raise check_violation using message='Instant-only services cannot contain schedule slots'; end if;
  if exists(select from unnest(p_slots) x where x<0 or x>1439) then raise check_violation using message='Invalid slot time'; end if;
  for i in 1..greatest(cardinality(p_slots)-1,0) loop
    if p_slots[i]>=p_slots[i+1] or p_slots[i]+p_duration>p_slots[i+1] then raise check_violation using message='Slots overlap or are not ordered'; end if;
  end loop;
  if cardinality(p_slots)>0 and p_slots[cardinality(p_slots)]+p_duration>1440 then raise check_violation using message='Slot exceeds midnight'; end if;
  insert into public.services(id,category_id,subcategory_id,name,description,status,pricing,rate_paise,minimum_paise,duration_minutes,
    instant,scheduled,advance_days,notice_minutes,acceptance_minutes,expiry_minutes,rescheduling,provider_extra_charges)
  values(target,p_category,p_subcategory,btrim(p_name),p_description,p_status,p_pricing,p_rate_paise,p_minimum_paise,p_duration,
    p_instant,p_scheduled,p_advance_days,p_notice_minutes,p_acceptance,p_expiry,p_rescheduling,p_provider_extra_charges)
  on conflict(id) do update set category_id=excluded.category_id,subcategory_id=excluded.subcategory_id,name=excluded.name,
    description=excluded.description,status=excluded.status,pricing=excluded.pricing,rate_paise=excluded.rate_paise,
    minimum_paise=excluded.minimum_paise,duration_minutes=excluded.duration_minutes,instant=excluded.instant,scheduled=excluded.scheduled,
    advance_days=excluded.advance_days,notice_minutes=excluded.notice_minutes,acceptance_minutes=excluded.acceptance_minutes,
    expiry_minutes=excluded.expiry_minutes,rescheduling=excluded.rescheduling,provider_extra_charges=excluded.provider_extra_charges;
  delete from public.service_skills where service_id=target;
  insert into public.service_skills(service_id,mapping_id) select target,x from unnest(p_skills) x;
  delete from public.service_availability where service_id=target;
  insert into public.service_availability(service_id,mapping_id,enabled) select target,x,true from unnest(p_locations) x;
  delete from public.booking_slots where service_id=target;
  insert into public.booking_slots(service_id,start_minute) select target,x from unnest(p_slots) x;
  snap:=jsonb_build_object('service',(select to_jsonb(s) from public.services s where s.id=target),
    'skills',to_jsonb(p_skills),'locations',to_jsonb(p_locations),'slots',to_jsonb(p_slots));
  insert into lokal_private.service_configuration_versions(service_id,snapshot,actor_id) values(target,snap,auth.uid());
  return target;
end $$;
revoke all on function public.save_admin_service(uuid,uuid,uuid,text,text,text,text,bigint,bigint,integer,boolean,boolean,integer,integer,integer,integer,boolean,boolean,uuid[],uuid[],integer[]) from public,anon,authenticated,service_role;
grant execute on function public.save_admin_service(uuid,uuid,uuid,text,text,text,text,bigint,bigint,integer,boolean,boolean,integer,integer,integer,integer,boolean,boolean,uuid[],uuid[],integer[]) to authenticated;

create function public.admin_booking_rules()
returns table(version bigint,commission_bps integer,gst_bps integer,convenience_paise bigint,free_cancellation_hours integer,
  late_cancellation_paise bigint,require_extra_approval boolean,published_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  if not lokal_private.has_admin_permission('booking.manage') then raise insufficient_privilege; end if;
  return query select r.version,r.commission_bps,r.gst_bps,r.convenience_paise,r.free_cancellation_hours,r.late_cancellation_paise,
    r.require_extra_approval,r.published_at from public.platform_booking_rules r order by r.version desc limit 1;
end $$;
revoke all on function public.admin_booking_rules() from public,anon,authenticated,service_role;
grant execute on function public.admin_booking_rules() to authenticated;

create function public.publish_admin_booking_rules(p_commission_bps integer,p_gst_bps integer,p_convenience_paise bigint,
  p_free_cancellation_hours integer,p_late_cancellation_paise bigint,p_require_extra_approval boolean) returns bigint
language plpgsql security definer set search_path='' as $$ declare result bigint; begin
  perform pg_advisory_xact_lock(1405,1);
  if not lokal_private.has_admin_permission('booking.manage') then raise insufficient_privilege; end if;
  if p_commission_bps not between 0 and 10000 or p_gst_bps not between 0 and 10000 or p_convenience_paise<0
    or p_free_cancellation_hours not between 0 and 8760 or p_late_cancellation_paise<0 or p_require_extra_approval is null then
    raise check_violation using message='Invalid booking rule values'; end if;
  insert into public.platform_booking_rules(commission_bps,gst_bps,convenience_paise,free_cancellation_hours,late_cancellation_paise,
    require_extra_approval,actor_id) values(p_commission_bps,p_gst_bps,p_convenience_paise,p_free_cancellation_hours,
    p_late_cancellation_paise,p_require_extra_approval,auth.uid()) returning version into result;
  return result;
end $$;
revoke all on function public.publish_admin_booking_rules(integer,integer,bigint,integer,bigint,boolean) from public,anon,authenticated,service_role;
grant execute on function public.publish_admin_booking_rules(integer,integer,bigint,integer,bigint,boolean) to authenticated;

commit;
