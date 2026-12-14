-- ADM-04 server-side business projection and operating-state mutation.
-- Depends on the Phase 05 identity/provider/business tables.
begin;

create function public.admin_business_directory(
  p_search text default null,
  p_limit integer default 50,
  p_before_created_at timestamptz default null,
  p_before_id uuid default null
) returns table(
  provider_id uuid,
  business_name text,
  account_status text,
  operating_status text,
  staff_count bigint,
  approved_branches bigint,
  pending_branches bigint,
  created_at timestamptz
)
language plpgsql stable security definer set search_path='' as $$
declare needle text:=btrim(coalesce(p_search,''));
begin
  if not lokal_private.has_admin_permission('businesses.manage') then raise insufficient_privilege; end if;
  if length(needle)>80 or coalesce(p_limit,0)<1 or coalesce(p_limit,0)>100 then
    raise check_violation using message='Invalid business directory query';
  end if;
  if (p_before_created_at is null)<>(p_before_id is null) then
    raise check_violation using message='Incomplete pagination cursor';
  end if;
  return query
  select b.provider_id,b.name,o.status,b.operating_status,
    count(distinct m.profile_id) filter (where m.active),
    count(distinct br.id) filter (where br.approved),
    count(distinct br.id) filter (where not br.approved),p.created_at
  from public.businesses b
  join public.providers p on p.id=b.provider_id and p.kind='business'
  join public.profiles o on o.id=p.owner_id
  left join public.business_memberships m on m.provider_id=b.provider_id
  left join public.business_branches br on br.provider_id=b.provider_id
  where (needle='' or position(lower(needle) in lower(b.name))>0)
    and (p_before_created_at is null or (p.created_at,p.id)<(p_before_created_at,p_before_id))
  group by b.provider_id,b.name,o.status,b.operating_status,p.created_at,p.id
  order by p.created_at desc,p.id desc limit p_limit;
end $$;
revoke all on function public.admin_business_directory(text,integer,timestamptz,uuid) from public,anon,authenticated,service_role;
grant execute on function public.admin_business_directory(text,integer,timestamptz,uuid) to authenticated;

create function public.set_business_operating_status(subject uuid, desired text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not lokal_private.has_admin_permission('businesses.manage') then raise insufficient_privilege; end if;
  if desired not in ('open','closed','paused') then raise check_violation using message='Invalid business operating status'; end if;
  update public.businesses set operating_status=desired where provider_id=subject;
  if not found then raise no_data_found; end if;
end $$;
revoke all on function public.set_business_operating_status(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.set_business_operating_status(uuid,text) to authenticated;

commit;
