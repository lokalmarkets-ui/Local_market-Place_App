-- Review only. Requires services-draft, catalog-links and location-links.
-- The controlled publisher must lock the service before editing any dependent row.
begin;
create function lokal_private.check_booking() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  target uuid;
  svc public.services%rowtype;
  cfg public.booking_configurations%rowtype;
  category uuid;
  snap jsonb;
begin
  if tg_table_name='services' then
    target:=new.id;
  else
    if tg_op='UPDATE' and new.service_id<>old.service_id then raise check_violation; end if;
    target:=coalesce(new.service_id,old.service_id);
  end if;
  select * into svc from public.services where id=target for update;
  if not found then return null; end if;
  select c.id into category from public.service_categories c join public.service_subcategories sub on sub.category_id=c.id
    where sub.id=svc.subcategory_id and c.status='Active' and sub.status='Active' for share;
  if category is null and (svc.active or tg_op='INSERT') then
    raise check_violation using message='Active category required';
  end if;
  if exists(select from public.service_skills m join public.skills sk on sk.id=m.skill_id
      where m.service_id=target and (sk.category_id is distinct from category
        or (sk.subcategory_id is not null and sk.subcategory_id<>svc.subcategory_id) or sk.status<>'Active'))
      and (svc.active or tg_table_name='service_skills') then
    raise check_violation using message='Invalid skill assignment';
  end if;
  select * into cfg from public.booking_configurations where service_id=target;
  if not found then raise check_violation using message='Booking configuration required'; end if;
  if cfg.scheduled <> exists(select from public.booking_slots where service_id=target)
    or exists(select from (
      select start_minute,lead(start_minute,1,1440) over(order by start_minute) as boundary
        from public.booking_slots where service_id=target
    ) slots where start_minute+cfg.duration_minutes>boundary) then
    raise check_violation using message='Invalid schedule';
  end if;
  if (svc.active and not exists(select from public.service_availability where service_id=target and enabled))
    or ((svc.active or tg_table_name='service_availability') and exists(
      select from public.service_availability a where a.service_id=target and a.enabled
        and not exists(select from lokal_private.live_mappings m where m.mapping_id=a.mapping_id)
    )) then raise check_violation using message='Live service mapping required'; end if;
  snap:=jsonb_build_object('service',to_jsonb(svc),'configuration',to_jsonb(cfg),
    'slots',array(select start_minute from public.booking_slots where service_id=target order by start_minute),
    'skills',array(select skill_id from public.service_skills where service_id=target order by skill_id),
    'locations',array(select mapping_id from public.service_availability where service_id=target and enabled order by mapping_id));
  if snap is distinct from (select snapshot from lokal_private.service_configuration_versions
      where service_id=target order by version desc limit 1) then
    insert into lokal_private.service_configuration_versions(service_id,snapshot,actor_id)
      values(target,snap,auth.uid());
  end if;
  return null;
end $$;
revoke all on function lokal_private.check_booking() from public,anon,authenticated,service_role;
do $$
declare t text;
begin
  foreach t in array array['services','booking_configurations','booking_slots','service_skills','service_availability'] loop
    execute format('create constraint trigger validate_booking after insert or update or delete on public.%I deferrable initially deferred for each row execute function lokal_private.check_booking()',t);
  end loop;
end $$;

-- Recheck live dependencies at read time, even if another module changed after publishing.
create view lokal_private.bookable_service_areas with (security_invoker=true) as
select s.id as service_id,a.mapping_id
from public.services s join public.service_subcategories sub on sub.id=s.subcategory_id
join public.service_categories c on c.id=sub.category_id
join public.service_availability a on a.service_id=s.id and a.enabled
join lokal_private.live_mappings m on m.mapping_id=a.mapping_id
where s.active and sub.status='Active' and c.status='Active'
and not exists(select from public.service_skills link join public.skills sk on sk.id=link.skill_id
  where link.service_id=s.id and (sk.status<>'Active' or sk.category_id<>c.id
    or (sk.subcategory_id is not null and sk.subcategory_id<>sub.id)));
revoke all on lokal_private.bookable_service_areas from public,anon,authenticated,service_role;
commit;
