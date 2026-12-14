-- ADM-01 aggregate read model. Depends on Phase 01, provider/business, and verification foundations.
-- Deliberately excludes booking and financial metrics until those domains exist.
begin;

create function public.admin_overview_metrics()
returns table(
  customer_count bigint,
  individual_provider_count bigint,
  business_count bigint,
  verification_pending_count bigint,
  verification_reviewing_count bigint,
  verification_resubmission_count bigint,
  generated_at timestamptz
)
language plpgsql stable security definer set search_path='' as $$
begin
  if not lokal_private.has_admin_permission('roles.manage') then raise insufficient_privilege; end if;
  return query
  select
    (select count(*) from public.customers),
    (select count(*) from public.providers where kind in ('worker','professional')),
    (select count(*) from public.providers where kind='business'),
    (select count(*) from lokal_private.verification_requests where status in ('pending','resubmission')),
    (select count(*) from lokal_private.verification_requests where status='reviewing'),
    (select count(*) from lokal_private.verification_requests where status='resubmission'),
    clock_timestamp();
end $$;
revoke all on function public.admin_overview_metrics() from public,anon,authenticated,service_role;
grant execute on function public.admin_overview_metrics() to authenticated;

commit;
