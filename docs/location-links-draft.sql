-- Review only. Requires the geography draft and future providers, services and provider_services.
-- provider_services must have a unique (provider_id,service_id) key.
begin;
create table public.provider_service_areas (
  provider_id uuid not null references public.providers(id) on delete restrict,
  mapping_id uuid not null references public.locality_pincodes(id) on delete restrict,
  enabled boolean not null default false,
  primary key(provider_id,mapping_id)
);
create index provider_area_lookup on public.provider_service_areas(mapping_id,provider_id) where enabled;
create table public.service_availability (
  service_id uuid not null references public.services(id) on delete restrict,
  mapping_id uuid not null references public.locality_pincodes(id) on delete restrict,
  enabled boolean not null default false,
  primary key(service_id,mapping_id)
);
create index available_services on public.service_availability(mapping_id,service_id) where enabled;
do $$
declare t text;
begin
  foreach t in array array['provider_service_areas','service_availability'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('create policy staff_read on public.%I for select to authenticated using ((select lokal_private.has_admin_permission(''locations.manage'')))',t);
    execute format('create trigger audit_coverage after insert or update or delete on public.%I for each row execute function lokal_private.audit_foundation_change()',t);
  end loop;
end $$;
create view lokal_private.coverage_candidates with (security_invoker=true) as
select a.provider_id, s.service_id, m.mapping_id
from lokal_private.live_mappings m
join public.provider_service_areas a on a.mapping_id=m.mapping_id and a.enabled
join public.service_availability s on s.mapping_id=m.mapping_id and s.enabled
join public.provider_services ps on ps.provider_id=a.provider_id and ps.service_id=s.service_id;
revoke all on lokal_private.coverage_candidates from public,anon,authenticated,service_role;
commit;
