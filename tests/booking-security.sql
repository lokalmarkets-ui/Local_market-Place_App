-- Disposable database only. Requires the complete Phase 10 review draft stack.
begin;
insert into public.platform_booking_rules(commission_bps,gst_bps,convenience_paise,free_cancellation_hours,late_cancellation_paise,require_extra_approval)
values(1000,1800,2900,4,9900,true);
do $$
declare
  cat uuid; other_cat uuid; sub uuid; skill uuid; bad_skill uuid; svc uuid;
  st uuid; town uuid; zone uuid; area uuid; mapping uuid;
begin
  insert into public.service_categories(name,icon_key,card_background,display_order,status)
    values('Cooling','Cooling','Rose Tint',1,'Active') returning id into cat;
  insert into public.service_categories(name,icon_key,card_background,display_order,status)
    values('Wiring','Electrical','Mint Green',2,'Active') returning id into other_cat;
  insert into public.service_subcategories(category_id,name,icon_key,card_background,display_order,status)
    values(cat,'AC','Cooling','Rose Tint',1,'Active') returning id into sub;
  insert into public.skills(category_id,name,display_order,status) values(cat,'Cleaning',1,'Active') returning id into skill;
  insert into public.skills(category_id,name,display_order,status) values(other_cat,'Repair',2,'Active') returning id into bad_skill;
  insert into public.states(name) values('Sample') returning id into st;
  insert into public.cities(state_id,name,active,availability) values(st,'Town',true,'Live') returning id into town;
  insert into public.service_zones(city_id,name,availability) values(town,'West','Live') returning id into zone;
  insert into public.localities(city_id,zone_id,name,availability) values(town,zone,'Area','Live') returning id into area;
  insert into public.pincodes values ('399999');
  insert into public.locality_pincodes(locality_id,pincode,availability) values(area,'399999','Live') returning id into mapping;
  insert into public.services(subcategory_id,name,active) values(sub,'Demo service',true) returning id into svc;
  insert into public.booking_configurations values(svc,'Fixed',50000,10000,60,true,true,7,60,10,15,true,true);
  insert into public.booking_slots values(svc,540),(svc,660);
  insert into public.service_skills values(svc,skill);
  insert into public.service_availability values(svc,mapping,true);
  set constraints all immediate;
  if (select count(*) from lokal_private.service_configuration_versions)<>1 then raise exception 'Version not deduplicated'; end if;
  if not exists(select from lokal_private.bookable_service_areas) then raise exception 'Live mapping missing'; end if;
  begin
    update public.booking_configurations set rate_paise=-1;
    raise exception 'Negative price accepted';
  exception when check_violation then null; end;
  begin
    update public.booking_configurations set minimum_paise=99999;
    raise exception 'Invalid minimum accepted';
  exception when check_violation then null; end;
  begin
    update public.booking_configurations set acceptance_minutes=20;
    raise exception 'Acceptance beyond expiry accepted';
  exception when check_violation then null; end;
  begin
    update public.booking_configurations set instant=false,scheduled=false;
    raise exception 'No booking mode allowed';
  exception when check_violation then null; end;
  begin
    update public.booking_configurations set notice_minutes=20000;
    raise exception 'Notice exceeds advance window';
  exception when check_violation then null; end;
  begin
    insert into public.booking_slots values(svc,550);
    raise exception 'Overlapping slot accepted';
  exception when check_violation then null; end;
  begin
    update public.booking_configurations set duration_minutes=150;
    raise exception 'Overlapping duration accepted';
  exception when check_violation then null; end;
  begin
    insert into public.service_skills values(svc,bad_skill);
    raise exception 'Unrelated skill accepted';
  exception when check_violation then null; end;
  update public.booking_configurations set rate_paise=55000;
  if (select count(*) from lokal_private.service_configuration_versions)<>2 then raise exception 'Version missing'; end if;
  begin
    delete from lokal_private.service_configuration_versions;
    raise exception 'Deleted version';
  exception when check_violation then null; end;
  begin
    update public.platform_booking_rules set commission_bps=0;
    raise exception 'Rewrote published policy';
  exception when check_violation then null; end;
  update public.services set active=false;
  update public.cities set active=false;
  begin
    update public.services set active=true;
    raise exception 'Inactive location allowed';
  exception when check_violation then null; end;
  update public.cities set active=true;
  update public.service_categories set status='Archived' where id=cat;
  begin
    update public.services set active=true;
    raise exception 'Archived category allowed';
  exception when check_violation then null; end;
  if not exists(select from lokal_private.audit_events where entity='booking_configurations' and operation='UPDATE')
    then raise exception 'Missing audit'; end if;
end $$;
insert into auth.users(id) values('00000000-0000-4000-8000-000000000910');
insert into lokal_private.admin_role_assignments(profile_id,role_id)
select '00000000-0000-4000-8000-000000000910',id from lokal_private.admin_roles where code='super_admin';
set local role anon;
do $$ begin
  begin perform 1 from public.services; raise exception 'Anonymous access';
  exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000910","aal":"aal1"}',true);
do $$ begin
  if exists(select from public.booking_configurations) then raise exception 'AAL1 read allowed'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000910","aal":"aal2"}',true);
do $$ begin
  if (select count(*) from public.booking_configurations)<>1 then raise exception 'Admin read denied'; end if;
  begin update public.services set active=true; raise exception 'Direct update allowed';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
