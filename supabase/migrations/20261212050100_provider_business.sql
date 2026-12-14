begin;

insert into lokal_private.admin_permissions(code) values
 ('providers.manage'),('businesses.manage'),('verification.queue'),('documents.review'),
 ('verification.approve'),('verification.reject'),('documents.read'),('visibility.manage'),('audit.read');
insert into lokal_private.admin_role_permissions(role_id,permission_id)
select r.id,p.id from lokal_private.admin_roles r cross join lokal_private.admin_permissions p
where (r.code='super_admin' and p.code in ('providers.manage','businesses.manage','verification.queue',
 'documents.review','verification.approve','verification.reject','documents.read','visibility.manage','audit.read'))
or (r.code='verification_admin' and p.code in ('verification.queue','documents.review','documents.read'))
or (r.code='operations_admin' and p.code in ('providers.manage','businesses.manage','visibility.manage'));

create table public.providers(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles(id),
 kind text not null check(kind in ('worker','professional','business')),
 status text not null default 'active' check(status in ('active','suspended','closed')),
 available boolean not null default false,
 visible boolean not null default false,
 onboarding smallint not null default 0 check(onboarding between 0 and 100),
 created_at timestamptz not null default now(),
 unique(id,kind)
);
create unique index one_personal_provider on public.providers(owner_id) where kind <> 'business';
create index providers_owner on public.providers(owner_id);
create index providers_directory on public.providers(kind,status,created_at desc,id);
create table public.individual_profiles(
 provider_id uuid primary key,
 kind text not null check(kind in ('worker','professional')),
 experience_months integer check(experience_months>=0),
 foreign key(provider_id,kind) references public.providers(id,kind)
);
create table public.businesses(
 provider_id uuid primary key,
 kind text generated always as ('business'::text) stored,
 name text not null check(length(btrim(name)) between 1 and 160),
 operating_status text not null default 'closed' check(operating_status in ('open','closed','paused')),
 foreign key(provider_id,kind) references public.providers(id,kind)
);
create table public.business_memberships(
 provider_id uuid references public.businesses(provider_id),
 profile_id uuid references public.profiles(id),
 staff_role text not null check(staff_role in ('manager','staff')),
 active boolean not null default true,
 primary key(provider_id,profile_id)
);
create index membership_profile on public.business_memberships(profile_id,provider_id);
create table public.business_branches(
 id uuid primary key default gen_random_uuid(),
 provider_id uuid not null references public.businesses(provider_id),
 name text not null check(length(btrim(name)) between 1 and 160),
 approved boolean not null default false,
 unique(provider_id,name)
);

-- Only opaque identifiers and state codes enter the shared audit trail.
create function lokal_private.audit_subject() returns trigger language plpgsql security definer set search_path='' as $$
declare a jsonb; b jsonb;
begin
 select jsonb_object_agg(key,value) into a from jsonb_each(to_jsonb(old))
 where key in ('id','provider_id','profile_id','request_id','version_id','status','decision','visible','active','reviewer_id','staff_role','owner_id','approved','operating_status','document_id','service_id','submitted_by');
 select jsonb_object_agg(key,value) into b from jsonb_each(to_jsonb(new))
 where key in ('id','provider_id','profile_id','request_id','version_id','status','decision','visible','active','reviewer_id','staff_role','owner_id','approved','operating_status','document_id','service_id','submitted_by');
 insert into lokal_private.audit_events(actor_id,database_user,entity,operation,previous_value,new_value)
 values(auth.uid(),session_user,tg_table_name,tg_op,a,b);
 return null;
end $$;
revoke all on function lokal_private.audit_subject() from public,anon,authenticated,service_role;
alter table public.providers enable row level security;
revoke all on public.providers from public, anon, authenticated, service_role;
create trigger audit_changes after insert or update or delete on public.providers for each row execute function lokal_private.audit_subject();
alter table public.individual_profiles enable row level security;
revoke all on public.individual_profiles from public, anon, authenticated, service_role;
create trigger audit_changes after insert or update or delete on public.individual_profiles for each row execute function lokal_private.audit_subject();
alter table public.businesses enable row level security;
revoke all on public.businesses from public, anon, authenticated, service_role;
create trigger audit_changes after insert or update or delete on public.businesses for each row execute function lokal_private.audit_subject();
alter table public.business_memberships enable row level security;
revoke all on public.business_memberships from public, anon, authenticated, service_role;
create trigger audit_changes after insert or update or delete on public.business_memberships for each row execute function lokal_private.audit_subject();
alter table public.business_branches enable row level security;
revoke all on public.business_branches from public, anon, authenticated, service_role;
create trigger audit_changes after insert or update or delete on public.business_branches for each row execute function lokal_private.audit_subject();

create function lokal_private.provider_access(subject uuid, submitting boolean)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(
 select from public.providers p join public.profiles o on o.id=p.owner_id
 where p.id=subject and (
 (o.status='active' and p.status='active' and
 (p.owner_id=lokal_private.active_owner_id() or exists(
 select from public.business_memberships m where m.provider_id=p.id and m.active
 and m.profile_id=lokal_private.active_owner_id() and (not submitting or m.staff_role='manager'))))
 or (not submitting and lokal_private.has_admin_permission(
 case when p.kind='business' then 'businesses.manage' else 'providers.manage' end))))
$$;
revoke all on function lokal_private.provider_access(uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function lokal_private.provider_access(uuid,boolean) to authenticated;
grant select on public.providers to authenticated;
create policy scoped_read on public.providers for select to authenticated
 using (lokal_private.provider_access(id,false));
grant select on public.individual_profiles to authenticated;
create policy scoped_read on public.individual_profiles for select to authenticated
 using (lokal_private.provider_access(provider_id,false));
grant select on public.businesses to authenticated;
create policy scoped_read on public.businesses for select to authenticated
 using (lokal_private.provider_access(provider_id,false));
grant select on public.business_memberships to authenticated;
create policy scoped_read on public.business_memberships for select to authenticated
 using (lokal_private.provider_access(provider_id,false) and (profile_id=auth.uid() or exists(select from public.providers p where p.id=provider_id and p.owner_id=auth.uid()) or lokal_private.has_admin_permission('businesses.manage')));
grant select on public.business_branches to authenticated;
create policy scoped_read on public.business_branches for select to authenticated
 using (lokal_private.provider_access(provider_id,false));

create function public.set_provider_visibility(subject uuid, desired boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not lokal_private.has_admin_permission('visibility.manage') or not exists(
 select from public.providers p where p.id=subject and lokal_private.has_admin_permission(
 case when p.kind='business' then 'businesses.manage' else 'providers.manage' end))
 then raise insufficient_privilege; end if;
 update public.providers set visible=desired where id=subject;
end $$;
revoke all on function public.set_provider_visibility(uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function public.set_provider_visibility(uuid,boolean) to authenticated;
commit;
