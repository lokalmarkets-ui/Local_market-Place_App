begin;
create table public.provider_categories(
 id uuid primary key default gen_random_uuid(),
 provider_id uuid not null references public.providers(id) on delete restrict,
 category_id uuid not null references public.service_categories(id) on delete restrict,
 subcategory_id uuid,
 foreign key(category_id,subcategory_id) references public.service_subcategories(category_id,id) on delete restrict,
 answers jsonb not null check(jsonb_typeof(answers)='object'),
 created_at timestamptz not null default clock_timestamp(),
 unique nulls not distinct(provider_id,category_id,subcategory_id)
);
create index providers_by_category on public.provider_categories(category_id,subcategory_id,provider_id);
create table public.provider_skills(
 provider_category_id uuid references public.provider_categories(id) on delete restrict,
 mapping_id uuid references public.skill_categories(id) on delete restrict,
 created_at timestamptz not null default clock_timestamp(),
 primary key(provider_category_id,mapping_id)
);
create index providers_by_skill_mapping on public.provider_skills(mapping_id,provider_category_id);
alter table public.provider_categories enable row level security;
revoke all on public.provider_categories from public,anon,authenticated,service_role;
create trigger catalog_history after insert or update or delete on public.provider_categories
 for each row execute function lokal_private.catalog_history();
alter table public.provider_skills enable row level security;
revoke all on public.provider_skills from public,anon,authenticated,service_role;
create trigger catalog_history after insert or update or delete on public.provider_skills
 for each row execute function lokal_private.catalog_history();
grant select on public.provider_categories,public.provider_skills to authenticated;
create policy owner_assignment on public.provider_categories for select to authenticated
 using(lokal_private.provider_access(provider_id,true));
create policy owner_skill on public.provider_skills for select to authenticated
 using(exists(select from public.provider_categories pc where pc.id=provider_category_id));

-- Only owners and active business managers may submit for an active provider.
-- Parent and definition checks share the catalog writer lock. No ownership is taken from the payload.
create function public.assign_provider_category(subject uuid,parent uuid,child uuid,submitted jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare spec public.service_attribute_definitions; result uuid; resolved jsonb:='{}'; answer jsonb;
begin
 perform pg_advisory_xact_lock_shared(1208,1);
 if not lokal_private.provider_access(subject,true) then raise insufficient_privilege; end if;
 perform lokal_private.catalog_scope(parent,child,true);
 if jsonb_typeof(submitted) is distinct from 'object' then raise check_violation; end if;
 for spec in select * from public.service_attribute_definitions where category_id=parent
  and (subcategory_id is null or subcategory_id=child) and status='Active' loop
   answer:=coalesce(submitted->(spec.id::text),spec.default_value);
   if answer is null and not spec.required then continue; end if;
   if not lokal_private.valid_answer(spec.id,answer) then raise check_violation using message='Required or invalid attribute'; end if;
   resolved:=resolved||jsonb_build_object(spec.id::text,answer);
 end loop;
 if exists(select from jsonb_object_keys(submitted) k where not resolved ? k) then raise check_violation; end if;
 insert into public.provider_categories(provider_id,category_id,subcategory_id,answers)
 values(subject,parent,child,resolved) returning id into result;
 return result;
end $$;

-- Catalog eligibility only. Service, verification and coverage gates remain separate.
create function lokal_private.provider_scope_current(pc public.provider_categories,mapping uuid)
returns boolean language sql stable set search_path='' as $$
 select exists(select from public.skill_categories m where m.id=mapping and m.category_id=pc.category_id
  and (m.subcategory_id is null or m.subcategory_id=pc.subcategory_id)
  and lokal_private.live_skill_scope(m.skill_id,m.category_id,m.subcategory_id))
 and (pc.subcategory_id is null or exists(select from public.service_subcategories sc
  where sc.id=pc.subcategory_id and sc.category_id=pc.category_id and sc.status='Active'))
 and not exists(select from public.service_attribute_definitions d where d.category_id=pc.category_id
  and (d.subcategory_id is null or d.subcategory_id=pc.subcategory_id) and d.status='Active'
  and d.required and not lokal_private.valid_answer(d.id,pc.answers->(d.id::text)))
$$;

create function public.provider_skill_catalog_eligible(assignment uuid,mapping uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.provider_categories pc
   join public.provider_skills ps on ps.provider_category_id=pc.id
   where pc.id=assignment and ps.mapping_id=mapping and lokal_private.provider_access(pc.provider_id,true)
   and lokal_private.provider_scope_current(pc,mapping))
$$;
revoke all on function lokal_private.provider_scope_current(public.provider_categories,uuid) from public,anon,authenticated,service_role;
revoke all on function public.provider_skill_catalog_eligible(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.provider_skill_catalog_eligible(uuid,uuid) to authenticated;

create function public.assign_provider_skill(assignment uuid,mapping uuid) returns void
language plpgsql security definer set search_path='' as $$
declare pc public.provider_categories;
begin
 perform pg_advisory_xact_lock_shared(1208,1);
 select * into pc from public.provider_categories where id=assignment for share;
 if not found or not lokal_private.provider_access(pc.provider_id,true) then raise insufficient_privilege; end if;
 perform lokal_private.catalog_scope(pc.category_id,pc.subcategory_id,true);
 if not lokal_private.provider_scope_current(pc,mapping) then raise check_violation; end if;
 insert into public.provider_skills(provider_category_id,mapping_id) values(assignment,mapping);
end $$;

create function public.catalog_statistics()
returns table(category_id uuid,subcategory_count bigint,provider_count bigint)
language plpgsql stable security definer set search_path='' as $$
begin
 if not lokal_private.has_admin_permission('catalog.manage') then raise insufficient_privilege; end if;
 return query select c.id,(select count(*) from public.service_subcategories s where s.category_id=c.id),
  (select count(distinct pc.provider_id) from public.provider_categories pc where pc.category_id=c.id)
  from public.service_categories c;
end $$;

create function public.catalog_audit(before_time timestamptz default null,before_id uuid default null)
returns table(event_id uuid,entity text,operation text,actor_id uuid,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not lokal_private.has_admin_permission('catalog.manage') or not lokal_private.has_admin_permission('audit.read')
 then raise insufficient_privilege; end if;
 return query select e.id,e.entity,e.operation,e.actor_id,e.created_at from lokal_private.audit_events e
 where e.entity in ('service_categories','service_subcategories','skills','skill_categories','service_attribute_definitions',
 'attribute_options','provider_categories','provider_skills')
 and (before_time is null or (e.created_at,e.id)<(before_time,before_id))
 order by e.created_at desc,e.id desc limit 50;
end $$;
revoke all on function public.assign_provider_category(uuid,uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.assign_provider_category(uuid,uuid,uuid,jsonb) to authenticated;
revoke all on function public.assign_provider_skill(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.assign_provider_skill(uuid,uuid) to authenticated;
revoke all on function public.catalog_statistics() from public,anon,authenticated,service_role;
grant execute on function public.catalog_statistics() to authenticated;
revoke all on function public.catalog_audit(timestamptz,uuid) from public,anon,authenticated,service_role;
grant execute on function public.catalog_audit(timestamptz,uuid) to authenticated;
commit;
