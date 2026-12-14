-- Historical regression fixture only. Superseded by 20261212080100. Never deploy.
-- No direct client writes. Future transactional RPCs must require catalog.manage.
begin;
insert into lokal_private.admin_permissions(code) values ('catalog.manage');
insert into lokal_private.admin_role_permissions(role_id,permission_id)
select r.id,p.id from lokal_private.admin_roles r cross join lokal_private.admin_permissions p
where r.code='super_admin' and p.code='catalog.manage';

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 60),
  description text not null default '' check (length(description)<=180),
  icon_key text not null check (icon_key in ('Electrical','Cooling','Cleaning','Plumbing','Carpentry','Painting','Pest','Construction','Professional','Appliances')),
  card_background text not null check (card_background in ('Rose Tint','Warm Amber','Mint Green','Sky Blue','Soft Violet')),
  display_order integer not null check (display_order>0),
  status text not null default 'Inactive' check (status in ('Active','Inactive','Archived')),
  unique(display_order) deferrable initially deferred
);
create unique index service_category_name on public.service_categories
  (lower(btrim(regexp_replace(normalize(name,NFKC),'[[:space:]]+',' ','g'))));
create index service_category_listing on public.service_categories(status,display_order);

create table public.service_subcategories (
  like public.service_categories including defaults including constraints,
  category_id uuid not null references public.service_categories(id) on delete restrict,
  primary key(id),
  unique(category_id,display_order) deferrable initially deferred
);
create unique index service_subcategory_name on public.service_subcategories
  (category_id,lower(btrim(regexp_replace(normalize(name,NFKC),'[[:space:]]+',' ','g'))));
create index service_subcategory_listing on public.service_subcategories(category_id,status,display_order);

alter table public.service_categories enable row level security;
alter table public.service_subcategories enable row level security;
revoke all on public.service_categories, public.service_subcategories from public,anon,authenticated,service_role;
grant select on public.service_categories, public.service_subcategories to anon,authenticated;
create policy public_categories on public.service_categories for select to anon,authenticated
  using (status='Active');
create policy public_subcategories on public.service_subcategories for select to anon,authenticated
  using (status='Active' and exists (
    select from public.service_categories c where c.id=category_id and c.status='Active'
  ));
create policy manage_categories on public.service_categories for select to authenticated
  using ((select lokal_private.has_admin_permission('catalog.manage')));
create policy manage_subcategories on public.service_subcategories for select to authenticated
  using ((select lokal_private.has_admin_permission('catalog.manage')));
create trigger audit_categories after insert or update or delete on public.service_categories
  for each row execute function lokal_private.audit_foundation_change();
create trigger audit_subcategories after insert or update or delete on public.service_subcategories
  for each row execute function lokal_private.audit_foundation_change();

-- Phase 08. Each definition belongs to one category, optionally narrowed to one child.
alter table public.service_subcategories add unique(category_id,id);
create table public.skills (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.service_categories(id) on delete restrict,
  subcategory_id uuid,
  foreign key(category_id,subcategory_id) references public.service_subcategories(category_id,id) on delete restrict,
  name text not null check(length(btrim(regexp_replace(normalize(name,NFKC),'[[:space:]]+',' ','g'))) between 1 and 60),
  description text not null default '' check(length(description)<=180),
  status text not null default 'Inactive' check(status in ('Active','Inactive','Archived')),
  display_order integer not null unique deferrable initially deferred check(display_order>0)
);
create table public.service_attribute_definitions (
  like public.skills including defaults including constraints,
  primary key(id),
  foreign key(category_id) references public.service_categories(id) on delete restrict,
  foreign key(category_id,subcategory_id) references public.service_subcategories(category_id,id) on delete restrict,
  unique(display_order) deferrable initially deferred,
  field_type text not null check(field_type in ('Text','Number','Dropdown','Multiple selection','Yes or No')),
  required boolean not null default false
);
create table public.attribute_options (
  id uuid primary key default gen_random_uuid(),
  attribute_id uuid not null references public.service_attribute_definitions(id) on delete restrict,
  label text not null check(length(btrim(regexp_replace(normalize(label,NFKC),'[[:space:]]+',' ','g'))) between 1 and 60),
  display_order integer not null check(display_order>0),
  unique(attribute_id,display_order) deferrable initially deferred
);
create unique index attribute_option_label on public.attribute_options
  (attribute_id,lower(btrim(regexp_replace(normalize(label,NFKC),'[[:space:]]+',' ','g'))));

create function lokal_private.check_catalog_parent() returns trigger language plpgsql set search_path='' as $$
begin
  perform 1 from public.service_categories where id=new.category_id and status<>'Archived' for share;
  if not found then raise check_violation using message='Unavailable category'; end if;
  if new.subcategory_id is not null then
    perform 1 from public.service_subcategories where id=new.subcategory_id and category_id=new.category_id and status<>'Archived' for share;
    if not found then raise check_violation using message='Invalid child'; end if;
  end if;
  return new;
end $$;
revoke all on function lokal_private.check_catalog_parent() from public;

-- Deferred to allow option replacement and type changes in one transaction.
create function lokal_private.check_attribute_options() returns trigger language plpgsql set search_path='' as $$
declare target uuid; n int; kind text;
begin
  if tg_table_name='attribute_options' then
    if tg_op='UPDATE' and old.attribute_id<>new.attribute_id then raise check_violation; end if;
    target:=coalesce(new.attribute_id,old.attribute_id);
  else target:=new.id; end if;
  select field_type into kind from public.service_attribute_definitions where id=target for update;
  select count(*) into n from public.attribute_options where attribute_id=target;
  if (case when kind in ('Dropdown','Multiple selection') then n not between 2 and 30 else n<>0 end)
  then raise check_violation using message='Invalid option count for attribute type'; end if;
  return null;
end $$;
revoke all on function lokal_private.check_attribute_options() from public;
create constraint trigger check_definition after insert or update on public.service_attribute_definitions
  deferrable initially deferred for each row execute function lokal_private.check_attribute_options();
create constraint trigger check_options after insert or update or delete on public.attribute_options
  deferrable initially deferred for each row execute function lokal_private.check_attribute_options();

do $$
declare t text;
begin
  foreach t in array array['skills','service_attribute_definitions','attribute_options'] loop
    if t<>'attribute_options' then
      execute format('create unique index on public.%I(category_id,lower(btrim(regexp_replace(normalize(name,NFKC),''[[:space:]]+'','' '',''g''))))',t);
      execute format('create index on public.%I(category_id,subcategory_id,status,display_order)',t);
      execute format('create trigger validate_parent before insert or update on public.%I for each row execute function lokal_private.check_catalog_parent()',t);
    end if;
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('create policy staff_read on public.%I for select to authenticated using ((select lokal_private.has_admin_permission(''catalog.manage'')))',t);
    execute format('create trigger audit_change after insert or update or delete on public.%I for each row execute function lokal_private.audit_foundation_change()',t);
  end loop;
end $$;
commit;
