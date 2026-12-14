begin;
-- Requirements are a per-case snapshot provisioned by a trusted operator.
create table lokal_private.verification_requests(
 id uuid primary key default gen_random_uuid(),
 provider_id uuid not null references public.providers(id),
 reviewer_id uuid references public.profiles(id),
 status text not null default 'pending' check(status in ('pending','reviewing','resubmission','approved','rejected')),
 created_at timestamptz not null default clock_timestamp()
);
create unique index open_verification on lokal_private.verification_requests(provider_id)
 where status in ('pending','reviewing','resubmission');
create index provider_verification on lokal_private.verification_requests(provider_id,created_at desc,id);
create index verification_queue on lokal_private.verification_requests(status,created_at desc,id);
create index assigned_cases on lokal_private.verification_requests(reviewer_id,status);
create table lokal_private.verification_documents(
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references lokal_private.verification_requests(id),
 requirement text not null check(requirement ~ '^[a-z][a-z0-9_]{1,63}$'),
 required boolean not null default true,
 unique(request_id,requirement)
);
create table lokal_private.document_versions(
 id uuid primary key default gen_random_uuid(),
 document_id uuid not null references lokal_private.verification_documents(id),
 revision integer not null check(revision>0),
 submitted_by uuid not null references public.profiles(id),
 created_at timestamptz not null default now(),
 unique(document_id,revision)
);
create index submitted_versions on lokal_private.document_versions(submitted_by);
-- Only a trusted scanner records clean, immutable objects. No client paths.
create table lokal_private.clean_versions(
 version_id uuid primary key references lokal_private.document_versions(id),
 scanned_at timestamptz not null default now()
);
create table lokal_private.document_reviews(
 version_id uuid primary key references lokal_private.document_versions(id),
 reviewer_id uuid not null references public.profiles(id),
 decision text not null check(decision in ('approved','rejected','resubmission')),
 reason text check(length(reason)<=500),
 check(decision='approved' or nullif(btrim(reason),'') is not null),
 created_at timestamptz not null default now()
);
create index reviewed_versions on lokal_private.document_reviews(reviewer_id);
create table lokal_private.verification_history(
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references lokal_private.verification_requests(id),
 reviewer_id uuid references public.profiles(id),
 status text not null check(status in ('pending','reviewing','resubmission','approved','rejected')),
 remark text check(length(remark)<=1000),
 created_at timestamptz not null default clock_timestamp()
);
create index case_history on lokal_private.verification_history(request_id,created_at,id);
create index history_actor on lokal_private.verification_history(reviewer_id);
alter table lokal_private.verification_requests enable row level security;
revoke all on lokal_private.verification_requests from public, anon, authenticated, service_role;
create trigger audit_changes after insert or update or delete on lokal_private.verification_requests for each row execute function lokal_private.audit_subject();
alter table lokal_private.verification_documents enable row level security;
revoke all on lokal_private.verification_documents from public, anon, authenticated, service_role;
create trigger audit_changes after insert or update or delete on lokal_private.verification_documents for each row execute function lokal_private.audit_subject();
alter table lokal_private.document_versions enable row level security;
revoke all on lokal_private.document_versions from public, anon, authenticated, service_role;
create trigger audit_changes after insert or update or delete on lokal_private.document_versions for each row execute function lokal_private.audit_subject();
alter table lokal_private.clean_versions enable row level security;
revoke all on lokal_private.clean_versions from public, anon, authenticated, service_role;
create trigger audit_changes after insert or update or delete on lokal_private.clean_versions for each row execute function lokal_private.audit_subject();
alter table lokal_private.document_reviews enable row level security;
revoke all on lokal_private.document_reviews from public, anon, authenticated, service_role;
create trigger audit_changes after insert or update or delete on lokal_private.document_reviews for each row execute function lokal_private.audit_subject();
alter table lokal_private.verification_history enable row level security;
revoke all on lokal_private.verification_history from public, anon, authenticated, service_role;
create trigger audit_changes after insert or update or delete on lokal_private.verification_history for each row execute function lokal_private.audit_subject();
create trigger immutable before update or delete or truncate on lokal_private.document_versions
 for each statement execute function lokal_private.reject_audit_mutation();
create trigger immutable before update or delete or truncate on lokal_private.clean_versions
 for each statement execute function lokal_private.reject_audit_mutation();
create trigger immutable before update or delete or truncate on lokal_private.document_reviews
 for each statement execute function lokal_private.reject_audit_mutation();
create trigger immutable before update or delete or truncate on lokal_private.verification_history
 for each statement execute function lokal_private.reject_audit_mutation();

create function lokal_private.case_history() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into lokal_private.verification_history(request_id,reviewer_id,status) values(new.id,auth.uid(),new.status);
 return null;
end $$;
create trigger capture_state after insert or update of status on lokal_private.verification_requests
 for each row execute function lokal_private.case_history();

create function lokal_private.independent_reviewer(subject uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select lokal_private.has_admin_permission('verification.queue') and exists(
 select from public.providers p join public.profiles o on o.id=p.owner_id
 where p.id=subject and p.status='active' and o.status='active' and p.owner_id<>auth.uid()
 and not exists(select from public.business_memberships m where m.provider_id=subject and m.profile_id=auth.uid()))
$$;

create function public.reserve_document(document uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare c lokal_private.verification_requests; n integer; v uuid;
begin
 select r.* into c from lokal_private.verification_requests r join lokal_private.verification_documents d on d.request_id=r.id
 where d.id=document for update of r;
 if not found or c.status not in ('pending','resubmission')
 or not lokal_private.provider_access(c.provider_id,true) then raise insufficient_privilege; end if;
 select coalesce(max(revision),0)+1 into n from lokal_private.document_versions where document_id=document;
 if n>1 and not exists(select from lokal_private.document_versions x
 join lokal_private.document_reviews y on y.version_id=x.id where x.document_id=document and x.revision=n-1
 and y.decision in ('rejected','resubmission')) then raise exception 'Replacement not requested'; end if;
 insert into lokal_private.document_versions(document_id,revision,submitted_by)
 values(document,n,auth.uid()) returning id into v;
 return v;
end $$;

create function lokal_private.current_version(case_id uuid, version uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from lokal_private.verification_documents d join lokal_private.document_versions v on v.document_id=d.id
 join lokal_private.clean_versions s on s.version_id=v.id
 where d.request_id=case_id and v.id=version and not exists(
 select from lokal_private.document_versions newer where newer.document_id=d.id and newer.revision>v.revision))
$$;

-- Called with the user's JWT immediately before the server uses its private signer.
create function public.authorize_preview(case_id uuid, version uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare c lokal_private.verification_requests; allowed boolean;
begin
 select * into c from lokal_private.verification_requests where id=case_id for share;
 allowed:=coalesce(c.status='reviewing' and c.reviewer_id=auth.uid()
 and lokal_private.independent_reviewer(c.provider_id)
 and lokal_private.has_admin_permission('documents.read')
 and lokal_private.current_version(case_id,version),false);
 perform public.record_kyc_access(auth.uid(),version,'verification',case when allowed then 'authorized' else 'denied' end);
 return allowed;
end $$;

create function public.may_upload(version uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from lokal_private.document_versions v
 join lokal_private.verification_documents d on d.id=v.document_id
 join lokal_private.verification_requests r on r.id=d.request_id
 where v.id=version and v.submitted_by=auth.uid() and r.status in ('pending','resubmission')
 and lokal_private.provider_access(r.provider_id,true)
 and not exists(select from lokal_private.clean_versions s where s.version_id=v.id)
 and not exists(select from lokal_private.document_versions n where n.document_id=d.id and n.revision>v.revision))
$$;

create function public.review_case(case_id uuid, action text, version uuid default null, note text default null)
returns void language plpgsql security definer set search_path='' as $$
declare c lokal_private.verification_requests; next_state text;
begin
 select * into c from lokal_private.verification_requests where id=case_id for update;
 if not found or c.reviewer_id is distinct from auth.uid() or not lokal_private.independent_reviewer(c.provider_id)
 or not lokal_private.has_admin_permission('documents.review') then raise insufficient_privilege; end if;
 if action='start' and c.status in ('pending','resubmission') then
   next_state:='reviewing';
 elsif c.status <> 'reviewing' then raise exception 'Not reviewing';
 elsif action in ('approved','rejected','resubmission') then
   if not lokal_private.current_version(c.id,version) then raise insufficient_privilege; end if;
   insert into lokal_private.document_reviews(version_id,reviewer_id,decision,reason) values(version,auth.uid(),action,note);
   if action<>'approved' then next_state:='resubmission'; end if;
 elsif action='request_missing' then
   if nullif(btrim(note),'') is null or not exists(
     select from lokal_private.verification_documents d where d.request_id=c.id and d.required
     and not exists(select from lokal_private.document_versions v where v.document_id=d.id))
   then raise exception 'Missing requirement and instructions needed'; end if;
   next_state:='resubmission';
 elsif action='approve' then
   if not lokal_private.has_admin_permission('verification.approve') then raise insufficient_privilege; end if;
   if not exists(select from lokal_private.verification_documents where request_id=c.id and required)
   or exists(select from lokal_private.verification_documents d where d.request_id=c.id and d.required
     and not exists(select from lokal_private.document_versions v join lokal_private.document_reviews y on y.version_id=v.id
     where v.document_id=d.id and y.decision='approved' and lokal_private.current_version(c.id,v.id)))
   then raise exception 'Missing required approvals'; end if;
   next_state:='approved';
 elsif action='reject' then
   if not lokal_private.has_admin_permission('verification.reject') then raise insufficient_privilege; end if;
   if nullif(btrim(note),'') is null then raise exception 'Reason required'; end if;
   next_state:='rejected';
 elsif action is distinct from 'remark' or nullif(btrim(note),'') is null then raise exception 'Invalid review action';
 end if;
 if next_state is not null then
   update lokal_private.verification_requests set status=next_state where id=c.id;
 end if;
 if nullif(btrim(note),'') is not null then
   insert into lokal_private.verification_history(request_id,reviewer_id,status,remark)
   values(c.id,auth.uid(),coalesce(next_state,c.status),note);
 end if;
end $$;

revoke all on function lokal_private.case_history() from public,anon,authenticated,service_role;
revoke all on function lokal_private.independent_reviewer(uuid) from public,anon,authenticated,service_role;
revoke all on function lokal_private.current_version(uuid,uuid) from public,anon,authenticated,service_role;
revoke all on function public.reserve_document(uuid) from public,anon,authenticated,service_role;
grant execute on function public.reserve_document(uuid) to authenticated;
revoke all on function public.authorize_preview(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.authorize_preview(uuid,uuid) to authenticated;
revoke all on function public.review_case(uuid,text,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.review_case(uuid,text,uuid,text) to authenticated;
revoke all on function public.may_upload(uuid) from public,anon,authenticated,service_role;
grant execute on function public.may_upload(uuid) to authenticated;
commit;
