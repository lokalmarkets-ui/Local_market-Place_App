-- Review only, after provider_business AND the approved services schema.
begin;
create table public.provider_services(
 provider_id uuid references public.providers(id) on delete restrict,
 service_id uuid references public.services(id) on delete restrict,
 primary key(provider_id,service_id)
);
create index providers_by_service on public.provider_services(service_id,provider_id);
alter table public.provider_services enable row level security;
revoke all on public.provider_services from public,anon,authenticated,service_role;
create trigger audit_links after insert or update or delete on public.provider_services
 for each row execute function lokal_private.audit_subject();
commit;
