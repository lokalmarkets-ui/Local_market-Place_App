-- Disposable database only. Run with temporary provider, service and provider_services stand-ins.
begin;
do $$
declare
  st uuid; a uuid; b uuid; west uuid; east uuid; first_area uuid; second_area uuid;
  mapping uuid; pro uuid:=gen_random_uuid(); svc uuid:=gen_random_uuid();
begin
  insert into public.states(name) values('Demo State') returning id into st;
  insert into public.cities(state_id,name,active,availability) values(st,'Demo City',true,'Live') returning id into a;
  insert into public.cities(state_id,name,active,availability) values(st,'Other City',true,'Live') returning id into b;
  insert into public.service_zones(city_id,name,availability) values(a,'West','Live') returning id into west;
  insert into public.service_zones(city_id,name,availability) values(b,'East','Live') returning id into east;
  insert into public.localities(city_id,zone_id,name,availability) values(a,west,'First','Live') returning id into first_area;
  insert into public.localities(city_id,zone_id,name,availability) values(a,west,'Second','Live') returning id into second_area;
  begin
    insert into public.cities(state_id,name) values(st,'DEMO CITY');
    raise exception 'Duplicate city allowed';
  exception when unique_violation then null; end;
  begin
    update public.localities set zone_id=east where id=first_area;
    raise exception 'Cross-city locality allowed';
  exception when foreign_key_violation then null; end;
  begin
    insert into public.pincodes values ('012345');
    raise exception 'Invalid pincode allowed';
  exception when check_violation then null; end;
  insert into public.pincodes values ('399999');
  insert into public.locality_pincodes(locality_id,pincode,availability) values(first_area,'399999','Live') returning id into mapping;
  insert into public.locality_pincodes(locality_id,pincode,availability) values(second_area,'399999','Live');
  begin
    insert into public.locality_pincodes(locality_id,pincode) values(first_area,'399999');
    raise exception 'Duplicate mapping allowed';
  exception when unique_violation then null; end;
  insert into public.providers(id) values(pro);
  insert into public.services(id) values(svc);
  insert into public.provider_services(provider_id,service_id) values(pro,svc);
  insert into public.provider_service_areas values(pro,mapping,true);
  insert into public.service_availability values(svc,mapping,true);
  if (select count(*) from lokal_private.coverage_candidates)<>1 then raise exception 'Mapping leaked or missing'; end if;
  update public.service_availability set enabled=false where mapping_id=mapping;
  if exists(select from lokal_private.coverage_candidates) then raise exception 'Disabled service eligible'; end if;
  update public.service_availability set enabled=true where mapping_id=mapping;
  update public.service_zones set availability='Pilot' where id=west;
  if exists(select from lokal_private.coverage_candidates) then raise exception 'Pilot eligible'; end if;
  update public.service_zones set availability='Live' where id=west;
  update public.cities set archived_at=now() where id=a;
  if exists(select from lokal_private.live_mappings) then raise exception 'Archived city eligible'; end if;
  if (select count(*) from public.locality_pincodes)<>2 then raise exception 'Mappings lost'; end if;
  begin
    insert into public.service_zones(city_id,name) values(a,'South');
    raise exception 'Archived parent accepted';
  exception when check_violation then null; end;
  if not exists(select from lokal_private.audit_events where entity='cities' and operation='UPDATE' and new_value->>'id'=a::text)
    then raise exception 'Missing audit record'; end if;
end $$;
set local role anon;
do $$ begin
  begin
    perform 1 from public.cities;
    raise exception 'Anonymous read allowed';
  exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
do $$ begin
  if exists(select from public.cities) or exists(select from public.locality_pincodes)
    or exists(select from public.provider_service_areas) then raise exception 'Unprivileged read'; end if;
  begin
    update public.cities set active=true;
    raise exception 'Direct write allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
insert into auth.users(id) values('00000000-0000-4000-8000-000000000909');
insert into lokal_private.admin_role_assignments(profile_id,role_id)
select '00000000-0000-4000-8000-000000000909',id from lokal_private.admin_roles where code='super_admin';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000909","aal":"aal1"}',true);
do $$ begin
  if exists(select from public.cities) then raise exception 'AAL1 admin allowed'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000909","aal":"aal2"}',true);
do $$ begin
  if (select count(*) from public.cities)<>2 then raise exception 'AAL2 admin missing cities'; end if;
  if (select count(*) from public.service_availability)<>1 then raise exception 'AAL2 admin missing service'; end if;
end $$;
reset role;
update public.profiles set status='suspended' where id='00000000-0000-4000-8000-000000000909';
set local role authenticated;
do $$ begin
  if exists(select from public.cities) then raise exception 'Suspended admin allowed'; end if;
end $$;
rollback;
