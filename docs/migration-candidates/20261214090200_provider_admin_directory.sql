-- Phase 10 candidate. Depends on the identity and provider/business foundations.
-- Returns only a narrow provider directory projection to AAL2 staff.
begin;

create function public.admin_provider_directory(
  p_search text default null,
  p_kind text default null,
  p_limit integer default 50,
  p_before_created_at timestamptz default null,
  p_before_id uuid default null
) returns table(
  provider_id uuid,
  display_name text,
  kind text,
  account_status text,
  provider_status text,
  available boolean,
  visible boolean,
  onboarding smallint,
  created_at timestamptz
)
language plpgsql stable security definer set search_path='' as $$
declare needle text:=btrim(coalesce(p_search,''));
begin
  if not (lokal_private.has_admin_permission('providers.manage') or
          lokal_private.has_admin_permission('businesses.manage')) then raise insufficient_privilege; end if;
  if length(needle)>80 or coalesce(p_limit,0)<1 or coalesce(p_limit,0)>100 then
    raise check_violation using message='Invalid directory query';
  end if;
  if (p_before_created_at is null)<>(p_before_id is null) then
    raise check_violation using message='Incomplete pagination cursor';
  end if;
  if p_kind is not null and p_kind not in ('worker','professional','business') then
    raise check_violation using message='Invalid provider kind';
  end if;
  return query
  select p.id,
    case when p.kind='business' then b.name else o.display_name end,
    p.kind,o.status,p.status,p.available,p.visible,p.onboarding,p.created_at
  from public.providers p
  join public.profiles o on o.id=p.owner_id
  left join public.businesses b on b.provider_id=p.id and p.kind='business'
  where (p.kind='business' and lokal_private.has_admin_permission('businesses.manage') or
         p.kind<>'business' and lokal_private.has_admin_permission('providers.manage'))
    and (p_kind is null or p.kind=p_kind)
    and (needle='' or position(lower(needle) in lower(case when p.kind='business' then b.name else o.display_name end))>0)
    and (p_before_created_at is null or (p.created_at,p.id)<(p_before_created_at,p_before_id))
  order by p.created_at desc,p.id desc
  limit p_limit;
end $$;
revoke all on function public.admin_provider_directory(text,text,integer,timestamptz,uuid) from public,anon,authenticated,service_role;
grant execute on function public.admin_provider_directory(text,text,integer,timestamptz,uuid) to authenticated;

commit;
