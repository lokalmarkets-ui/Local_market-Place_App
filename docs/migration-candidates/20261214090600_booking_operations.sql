-- ADM-11/12 booking operations. Review candidate only; depends on ADM-10 services,
-- catalog, geography, provider/business, verification, and Phase 01 foundations.
begin;

insert into lokal_private.admin_permissions(code)
values ('bookings.read'),('bookings.intervene') on conflict do nothing;
insert into lokal_private.admin_role_permissions(role_id,permission_id)
select r.id,p.id from lokal_private.admin_roles r cross join lokal_private.admin_permissions p
where r.code='super_admin' and p.code in ('bookings.read','bookings.intervene') on conflict do nothing;

create table public.bookings(
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  provider_id uuid references public.providers(id) on delete restrict,
  service_id uuid not null references public.services(id) on delete restrict,
  locality_pincode_id uuid not null references public.locality_pincodes(id) on delete restrict,
  status text not null default 'requested'
    check(status in ('requested','confirmed','provider_en_route','in_progress','completed','cancelled','disputed')),
  scheduled_at timestamptz not null,
  service_snapshot jsonb not null check(jsonb_typeof(service_snapshot)='object'),
  price_paise bigint not null check(price_paise>=0),
  commission_bps integer not null check(commission_bps between 0 and 10000),
  convenience_paise bigint not null check(convenience_paise>=0),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  check(jsonb_typeof(service_snapshot->'name')='string'),
  check(jsonb_typeof(service_snapshot->'pricing')='string')
);
create index bookings_admin_cursor on public.bookings(created_at desc,id desc);
create index bookings_admin_state on public.bookings(status,created_at desc,id desc);
create unique index bookings_slot_unique on public.bookings(service_id,locality_pincode_id,scheduled_at)
  where status in ('requested','confirmed','provider_en_route','in_progress');

create table lokal_private.booking_events(
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  actor_id uuid references public.profiles(id),
  event text not null check(event in ('created','confirmed','cancelled','rescheduled')),
  previous_status text,
  next_status text not null,
  reason text,
  scheduled_at timestamptz not null,
  created_at timestamptz not null default clock_timestamp(),
  check(reason is null or length(btrim(reason)) between 1 and 500)
);
alter table public.bookings enable row level security;
revoke all on public.bookings from public,anon,authenticated,service_role;
grant select on public.bookings to authenticated;
create policy booking_participant_or_admin_read on public.bookings for select to authenticated using(
  customer_id=lokal_private.active_owner_id()
  or (provider_id is not null and lokal_private.provider_access(provider_id,false))
  or lokal_private.has_admin_permission('bookings.read'));
create trigger audit_booking after insert or update or delete on public.bookings
for each row execute function lokal_private.audit_service_configuration();
create trigger touch_booking before update on public.bookings
for each row execute function lokal_private.touch_service_configuration();

alter table lokal_private.booking_events enable row level security;
revoke all on lokal_private.booking_events from public,anon,authenticated,service_role;
create function lokal_private.reject_booking_event_change() returns trigger
language plpgsql set search_path='' as $$
begin raise insufficient_privilege using message='Booking events are append only'; end $$;
revoke all on function lokal_private.reject_booking_event_change() from public,anon,authenticated,service_role;
create trigger immutable_booking_events before update or delete or truncate on lokal_private.booking_events
for each statement execute function lokal_private.reject_booking_event_change();

create function public.admin_booking_directory(p_search text default null,p_status text default null,p_limit integer default 50,
  p_before_created_at timestamptz default null,p_before_id uuid default null)
returns table(booking_id uuid,customer_id uuid,provider_id uuid,service_id uuid,service_name text,status text,
  scheduled_at timestamptz,price_paise bigint,commission_bps integer,convenience_paise bigint,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
declare needle text:=btrim(coalesce(p_search,''));
begin
  if not lokal_private.has_admin_permission('bookings.read') then raise insufficient_privilege; end if;
  if length(needle)>80 or p_limit not between 1 and 100
    or (p_status is not null and p_status not in ('requested','confirmed','provider_en_route','in_progress','completed','cancelled','disputed'))
    or ((p_before_created_at is null)<>(p_before_id is null)) then
    raise check_violation using message='Invalid booking directory query';
  end if;
  return query select b.id,b.customer_id,b.provider_id,b.service_id,b.service_snapshot->>'name',b.status,b.scheduled_at,
    b.price_paise,b.commission_bps,b.convenience_paise,b.created_at
  from public.bookings b where (p_status is null or b.status=p_status)
    and (needle='' or position(lower(needle) in lower(b.id::text||' '||coalesce(b.service_snapshot->>'name','')))>0)
    and (p_before_created_at is null or (b.created_at,b.id)<(p_before_created_at,p_before_id))
  order by b.created_at desc,b.id desc limit p_limit;
end $$;
revoke all on function public.admin_booking_directory(text,text,integer,timestamptz,uuid) from public,anon,authenticated,service_role;
grant execute on function public.admin_booking_directory(text,text,integer,timestamptz,uuid) to authenticated;

create function public.admin_booking_history(p_id uuid)
returns table(event text,previous_status text,next_status text,reason text,actor_id uuid,scheduled_at timestamptz,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  if not lokal_private.has_admin_permission('bookings.read') then raise insufficient_privilege; end if;
  if not exists(select from public.bookings where id=p_id) then raise no_data_found; end if;
  return query select e.event,e.previous_status,e.next_status,e.reason,e.actor_id,e.scheduled_at,e.created_at
    from lokal_private.booking_events e where e.booking_id=p_id order by e.id desc limit 100;
end $$;
revoke all on function public.admin_booking_history(uuid) from public,anon,authenticated,service_role;
grant execute on function public.admin_booking_history(uuid) to authenticated;

create function public.admin_intervene_booking(p_id uuid,p_expected_status text,p_action text,p_reason text,
  p_new_scheduled_at timestamptz default null) returns void
language plpgsql security definer set search_path='' as $$
declare current_row public.bookings%rowtype; next_status text; next_time timestamptz;
begin
  if not lokal_private.has_admin_permission('bookings.intervene') then raise insufficient_privilege; end if;
  if p_id is null or p_expected_status is null or p_action not in ('confirm','cancel','reschedule')
    or p_reason is null or length(btrim(p_reason)) not between 1 and 500 then
    raise check_violation using message='Invalid booking intervention';
  end if;
  select * into current_row from public.bookings where id=p_id for update;
  if not found then raise no_data_found; end if;
  if current_row.status<>p_expected_status then raise serialization_failure using message='Booking status changed; reload before retrying'; end if;
  next_status:=case when p_action='confirm' then 'confirmed' when p_action='cancel' then 'cancelled' else current_row.status end;
  next_time:=case when p_action='reschedule' then p_new_scheduled_at else current_row.scheduled_at end;
  if (p_action='confirm' and current_row.status<>'requested')
    or (p_action='cancel' and current_row.status not in ('requested','confirmed'))
    or (p_action='reschedule' and (current_row.status<>'confirmed' or p_new_scheduled_at is null
      or p_new_scheduled_at<=clock_timestamp())) then
    raise check_violation using message='Intervention is not allowed for this booking state';
  end if;
  update public.bookings set status=next_status,scheduled_at=next_time where id=p_id;
  insert into lokal_private.booking_events(booking_id,actor_id,event,previous_status,next_status,reason,scheduled_at)
  values(p_id,auth.uid(),case when p_action='confirm' then 'confirmed' when p_action='cancel' then 'cancelled' else 'rescheduled' end,
    current_row.status,next_status,btrim(p_reason),next_time);
end $$;
revoke all on function public.admin_intervene_booking(uuid,text,text,text,timestamptz) from public,anon,authenticated,service_role;
grant execute on function public.admin_intervene_booking(uuid,text,text,text,timestamptz) to authenticated;

commit;
