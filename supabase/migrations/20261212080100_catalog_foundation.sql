begin;
-- Phase 08. Apply after the verification foundation. Never combine with the historical catalog drafts.
do $$ begin
 if to_regclass('lokal_private.verification_requests') is null then
  raise exception 'Verification foundation required' using errcode='42P01';
 end if;
end $$;

insert into lokal_private.admin_permissions(code) values
 ('catalog.manage'),('categories.manage'),('subcategories.manage'),('catalog.publish'),('skills.manage'),('attributes.manage');
insert into lokal_private.admin_role_permissions(role_id,permission_id)
 select r.id,p.id from lokal_private.admin_roles r cross join lokal_private.admin_permissions p
 where r.code='super_admin' and p.code in
 ('catalog.manage','categories.manage','subcategories.manage','catalog.publish','skills.manage','attributes.manage');

create function lokal_private.catalog_key(label text) returns text language sql immutable strict
 set search_path='' as $$
 select lower(btrim(regexp_replace(normalize(label,NFKC),'[[:space:]]+',' ','g')))
$$;

create table public.service_categories(
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(lokal_private.catalog_key(name)) between 1 and 60),
 slug text not null check(length(slug)<=90 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 description text not null default '' check(length(description)<=180),
 icon_key text not null check(icon_key in ('Electrical','Cooling','Cleaning','Plumbing','Carpentry','Painting','Pest','Construction','Professional','Appliances')),
 card_background text not null check(card_background in ('Rose Tint','Warm Amber','Mint Green','Sky Blue','Soft Violet')),
 display_order integer not null check(display_order>0),
 status text not null check(status in ('Active','Inactive','Archived')),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp(),
 unique(slug), unique(display_order) deferrable initially deferred
);
create unique index category_label on public.service_categories(lokal_private.catalog_key(name));
create index category_listing on public.service_categories(status,display_order,id);

create table public.service_subcategories(
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(lokal_private.catalog_key(name)) between 1 and 60),
 slug text not null check(length(slug)<=90 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 description text not null default '' check(length(description)<=180),
 icon_key text not null check(icon_key in ('Electrical','Cooling','Cleaning','Plumbing','Carpentry','Painting','Pest','Construction','Professional','Appliances')),
 card_background text not null check(card_background in ('Rose Tint','Warm Amber','Mint Green','Sky Blue','Soft Violet')),
 display_order integer not null check(display_order>0),
 status text not null check(status in ('Active','Inactive','Archived')),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp(),
 category_id uuid not null references public.service_categories(id) on delete restrict,
 unique(category_id,id),unique(category_id,slug),
 unique(category_id,display_order) deferrable initially deferred
);
create unique index subcategory_label on public.service_subcategories(category_id,lokal_private.catalog_key(name));
create index subcategory_listing on public.service_subcategories(category_id,status,display_order,id);

create table public.skills(
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(lokal_private.catalog_key(name)) between 1 and 60),
 description text not null check(length(description)<=180),
 status text not null check(status in ('Active','Inactive','Archived')),
 display_order integer not null check(display_order>0),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp()
);
create unique index skill_label on public.skills(lokal_private.catalog_key(name));
create index skill_listing on public.skills(status,display_order,id);

create table public.skill_categories(
 id uuid primary key default gen_random_uuid(),
 skill_id uuid not null references public.skills(id) on delete restrict,
 category_id uuid not null references public.service_categories(id) on delete restrict,
 subcategory_id uuid,
 foreign key(category_id,subcategory_id) references public.service_subcategories(category_id,id) on delete restrict,
 unique nulls not distinct(skill_id,category_id,subcategory_id)
);
create index skills_by_scope on public.skill_categories(category_id,subcategory_id,skill_id);

create table public.service_attribute_definitions(
 like public.skills including defaults including constraints,
 primary key(id),
 category_id uuid not null references public.service_categories(id) on delete restrict,
 subcategory_id uuid,
 foreign key(category_id,subcategory_id) references public.service_subcategories(category_id,id) on delete restrict,
 field_type text not null check(field_type in ('Text','Number','Dropdown','Multiple selection','Yes or No')),
 required boolean not null,
 default_value jsonb,
 minimum numeric, maximum numeric,
 check((minimum is null and maximum is null) or field_type='Number'),
 check(minimum<=maximum)
);
create unique index attribute_label on public.service_attribute_definitions
 (category_id,lokal_private.catalog_key(name)) where status<>'Archived';
create index attribute_listing on public.service_attribute_definitions(category_id,subcategory_id,status,display_order,id);
create table public.attribute_options(
 id uuid primary key default gen_random_uuid(),
 attribute_id uuid not null references public.service_attribute_definitions(id) on delete restrict,
 label text not null check(length(lokal_private.catalog_key(label)) between 1 and 60),
 display_order integer not null check(display_order between 1 and 30),
 unique(attribute_id,display_order)
);
create unique index option_label on public.attribute_options(attribute_id,lokal_private.catalog_key(label));

-- No provider answers or arbitrary descriptions in the immutable trail.
create function lokal_private.catalog_history() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into lokal_private.audit_events(actor_id,database_user,entity,operation,previous_value,new_value)
 values(auth.uid(),session_user,tg_table_name,tg_op,to_jsonb(old)-'answers'-'description'-'default_value',to_jsonb(new)-'answers'-'description'-'default_value');
 return null;
end $$;

alter table public.service_categories enable row level security;
revoke all on public.service_categories from public,anon,authenticated,service_role;
create trigger catalog_history after insert or update or delete on public.service_categories
 for each row execute function lokal_private.catalog_history();
alter table public.service_subcategories enable row level security;
revoke all on public.service_subcategories from public,anon,authenticated,service_role;
create trigger catalog_history after insert or update or delete on public.service_subcategories
 for each row execute function lokal_private.catalog_history();
alter table public.skills enable row level security;
revoke all on public.skills from public,anon,authenticated,service_role;
create trigger catalog_history after insert or update or delete on public.skills
 for each row execute function lokal_private.catalog_history();
alter table public.skill_categories enable row level security;
revoke all on public.skill_categories from public,anon,authenticated,service_role;
create trigger catalog_history after insert or update or delete on public.skill_categories
 for each row execute function lokal_private.catalog_history();
alter table public.service_attribute_definitions enable row level security;
revoke all on public.service_attribute_definitions from public,anon,authenticated,service_role;
create trigger catalog_history after insert or update or delete on public.service_attribute_definitions
 for each row execute function lokal_private.catalog_history();
alter table public.attribute_options enable row level security;
revoke all on public.attribute_options from public,anon,authenticated,service_role;
create trigger catalog_history after insert or update or delete on public.attribute_options
 for each row execute function lokal_private.catalog_history();

grant select on public.service_categories,public.service_subcategories,public.skills,public.skill_categories to anon,authenticated;
grant select on public.service_attribute_definitions,public.attribute_options to authenticated;
create policy marketplace on public.service_categories for select to anon,authenticated using(status='Active');
create policy marketplace on public.service_subcategories for select to anon,authenticated using(status='Active'
 and exists(select from public.service_categories c where c.id=category_id and c.status='Active'));

create function lokal_private.live_skill_scope(tag uuid,parent uuid,child uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.skills s where s.id=tag and s.status='Active')
 and exists(select from public.service_categories c where c.id=parent and c.status='Active')
 and (child is null or exists(select from public.service_subcategories sc where sc.id=child and sc.category_id=parent and sc.status='Active'))
$$;
revoke all on function lokal_private.live_skill_scope(uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function lokal_private.live_skill_scope(uuid,uuid,uuid) to anon,authenticated;
create policy marketplace on public.skill_categories for select to anon,authenticated
 using(lokal_private.live_skill_scope(skill_id,category_id,subcategory_id));
create policy marketplace on public.skills for select to anon,authenticated
 using(status='Active' and exists(select from public.skill_categories m where m.skill_id=skills.id));
create policy catalog_staff on public.service_categories for select to authenticated
 using((select lokal_private.has_admin_permission('catalog.manage')));
create policy catalog_staff on public.service_subcategories for select to authenticated
 using((select lokal_private.has_admin_permission('catalog.manage')));
create policy catalog_staff on public.skills for select to authenticated
 using((select lokal_private.has_admin_permission('catalog.manage')));
create policy catalog_staff on public.skill_categories for select to authenticated
 using((select lokal_private.has_admin_permission('catalog.manage')));
create policy catalog_staff on public.service_attribute_definitions for select to authenticated
 using((select lokal_private.has_admin_permission('catalog.manage')));
create policy catalog_staff on public.attribute_options for select to authenticated
 using((select lokal_private.has_admin_permission('catalog.manage')));

-- Serialize low-volume configuration writes, including order changes and publication.
create function lokal_private.catalog_guard(capability text) returns void language plpgsql set search_path='' as $$
begin
 perform pg_advisory_xact_lock(1208,1);
 if not lokal_private.has_admin_permission('catalog.manage') or not lokal_private.has_admin_permission(capability)
 then raise insufficient_privilege; end if;
end $$;

create function lokal_private.catalog_scope(parent uuid,child uuid,live boolean)
returns void language plpgsql set search_path='' as $$
begin
 perform from public.service_categories where id=parent and status<>'Archived' and (not live or status='Active') for share;
 if not found then raise check_violation using message='Unavailable category'; end if;
 if child is not null then
  perform from public.service_subcategories where id=child and category_id=parent and status<>'Archived' and (not live or status='Active') for share;
  if not found then raise check_violation using message='Unavailable subcategory'; end if;
 end if;
end $$;

create function lokal_private.catalog_transition(previous text,desired text)
returns void language plpgsql set search_path='' as $$
begin
 if previous='Archived' or (previous is null and desired='Archived') then raise check_violation; end if;
 if coalesce(previous,'Inactive')<>desired and not lokal_private.has_admin_permission('catalog.publish')
 then raise insufficient_privilege; end if;
end $$;

create function public.save_catalog_category(p_id uuid,p_parent uuid,p_name text,p_slug text,p_description text,
 p_icon text,p_color text,p_pos integer,p_state text) returns uuid
language plpgsql security definer set search_path='' as $$
declare prior text; old_pos integer; result uuid:=coalesce(p_id,gen_random_uuid());
begin
 perform lokal_private.catalog_guard(case when p_parent is null then 'categories.manage' else 'subcategories.manage' end);
 if p_parent is null then
  if p_id is not null then
   select status,display_order into strict prior,old_pos from public.service_categories where id=p_id for update;
  end if;
  perform lokal_private.catalog_transition(prior,p_state);
  if p_pos not between 1 and (select count(*) from public.service_categories ) + (p_id is null)::int
   then raise check_violation using message='Invalid position'; end if;
  update public.service_categories set display_order=display_order+case when old_pos is null or old_pos>p_pos then 1 else -1 end,
    updated_at=clock_timestamp()
   where id<>result and (display_order>=p_pos and (old_pos is null or display_order<old_pos)
     or display_order>old_pos and display_order<=p_pos);
  if p_id is null then
   insert into public.service_categories(id,name,slug,description,icon_key,card_background,display_order,status)
   values(result,btrim(p_name),p_slug,p_description,p_icon,p_color,p_pos,p_state);
  else
   update public.service_categories set name=btrim(p_name),slug=p_slug,description=p_description,icon_key=p_icon,
    card_background=p_color,display_order=p_pos,status=p_state,updated_at=clock_timestamp() where id=p_id;
  end if;
 else
  if p_state<>'Archived' then perform lokal_private.catalog_scope(p_parent,null,p_state='Active'); end if;
  if p_id is not null then
   select status,display_order into strict prior,old_pos from public.service_subcategories where category_id=p_parent and id=p_id for update;
  end if;
  perform lokal_private.catalog_transition(prior,p_state);
  if p_pos not between 1 and (select count(*) from public.service_subcategories where category_id=p_parent) + (p_id is null)::int
   then raise check_violation using message='Invalid position'; end if;
  update public.service_subcategories set display_order=display_order+case when old_pos is null or old_pos>p_pos then 1 else -1 end,
    updated_at=clock_timestamp()
   where category_id=p_parent and id<>result and (display_order>=p_pos and (old_pos is null or display_order<old_pos)
     or display_order>old_pos and display_order<=p_pos);
  if p_id is null then
   insert into public.service_subcategories(id,category_id,name,slug,description,icon_key,card_background,display_order,status)
   values(result,p_parent,btrim(p_name),p_slug,p_description,p_icon,p_color,p_pos,p_state);
  else
   update public.service_subcategories set name=btrim(p_name),slug=p_slug,description=p_description,icon_key=p_icon,
    card_background=p_color,display_order=p_pos,status=p_state,updated_at=clock_timestamp() where id=p_id;
  end if;
 end if;
 return result;
end $$;

create function public.save_catalog_skill(p_id uuid,p_name text,p_description text,p_pos integer,p_state text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior text; result uuid:=coalesce(p_id,gen_random_uuid());
begin
 perform lokal_private.catalog_guard('skills.manage');
 if p_id is not null then select status into strict prior from public.skills where id=p_id for update; end if;
 perform lokal_private.catalog_transition(prior,p_state);
 if p_id is null then
  insert into public.skills(id,name,description,display_order,status) values(result,btrim(p_name),p_description,p_pos,p_state);
 else
  update public.skills set name=btrim(p_name),description=p_description,display_order=p_pos,status=p_state,
   updated_at=clock_timestamp() where id=p_id;
 end if;
 return result;
end $$;

create function public.map_catalog_skill(tag uuid,parent uuid,child uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid; state text;
begin
 perform lokal_private.catalog_guard('skills.manage');
 select status into strict state from public.skills where id=tag for share;
 if state='Archived' then raise check_violation; end if;
 if state='Active' then perform lokal_private.catalog_guard('catalog.publish'); end if;
 perform lokal_private.catalog_scope(parent,child,state='Active');
 insert into public.skill_categories(skill_id,category_id,subcategory_id) values(tag,parent,child) returning id into result;
 return result;
end $$;

create function lokal_private.valid_answer(definition uuid,answer jsonb) returns boolean
language plpgsql stable set search_path='' as $$
declare spec public.service_attribute_definitions; amount numeric; n integer;
begin
 select * into strict spec from public.service_attribute_definitions where id=definition;
 if answer is null or answer='null'::jsonb then return false; end if;
 case spec.field_type
 when 'Text' then return jsonb_typeof(answer)='string' and length(lokal_private.catalog_key(answer#>>'{}')) between 1 and 500;
 when 'Number' then
   if jsonb_typeof(answer)<>'number' then return false; end if;
   amount:=(answer#>>'{}')::numeric;
   return (spec.minimum is null or amount>=spec.minimum) and (spec.maximum is null or amount<=spec.maximum);
 when 'Yes or No' then return jsonb_typeof(answer)='boolean';
 when 'Dropdown' then return exists(select from public.attribute_options where attribute_id=definition and to_jsonb(id)=answer);
 when 'Multiple selection' then
   if jsonb_typeof(answer)<>'array' then return false; end if;
   select count(*) into n from public.attribute_options where attribute_id=definition and answer @> jsonb_build_array(id);
   return n>0 and n=jsonb_array_length(answer) and not exists(
     select from jsonb_array_elements(answer) el where jsonb_typeof(el)<>'string');
 end case;
end $$;

-- Options arrive with stable UUIDs so the same request can supply a typed default.
create function public.create_catalog_attribute(parent uuid,child uuid,p_name text,p_description text,
 p_pos integer,p_state text,kind text,mandatory boolean,choices jsonb default '[]',
 preset jsonb default null,low numeric default null,high numeric default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid; n integer;
begin
 perform lokal_private.catalog_guard('attributes.manage');
 perform lokal_private.catalog_transition(null,p_state);
 perform lokal_private.catalog_scope(parent,child,p_state='Active');
 if jsonb_typeof(choices) is distinct from 'array' then raise check_violation; end if;
 n:=jsonb_array_length(choices);
 if (case when kind in ('Dropdown','Multiple selection') then n not between 2 and 30 else n<>0 end)
  then raise check_violation using message='Invalid option count'; end if;
 insert into public.service_attribute_definitions(category_id,subcategory_id,name,description,display_order,status,
 field_type,required,default_value,minimum,maximum)
 values(parent,child,btrim(p_name),p_description,p_pos,p_state,kind,mandatory,preset,low,high) returning id into result;
 if exists(select from jsonb_array_elements(choices) x where jsonb_typeof(x->'label') is distinct from 'string')
 then raise check_violation; end if;
 insert into public.attribute_options(id,attribute_id,label,display_order)
 select (x->>'id')::uuid,result,btrim(x->>'label'),ord from jsonb_array_elements(choices) with ordinality as opt(x,ord);
 if preset is not null and not lokal_private.valid_answer(result,preset)
 then raise check_violation using message='Invalid default'; end if;
 return result;
end $$;

create function public.edit_catalog_attribute(target uuid,p_name text,p_description text,p_pos integer,p_state text)
returns void language plpgsql security definer set search_path='' as $$
declare spec public.service_attribute_definitions;
begin
 perform lokal_private.catalog_guard('attributes.manage');
 select * into strict spec from public.service_attribute_definitions where id=target for update;
 perform lokal_private.catalog_transition(spec.status,p_state);
 if p_state<>'Archived' then perform lokal_private.catalog_scope(spec.category_id,spec.subcategory_id,p_state='Active'); end if;
 update public.service_attribute_definitions set name=btrim(p_name),description=p_description,
 display_order=p_pos,status=p_state,updated_at=clock_timestamp() where id=target;
end $$;
revoke all on function lokal_private.catalog_key(text) from public,anon,authenticated,service_role;
revoke all on function lokal_private.catalog_history() from public,anon,authenticated,service_role;
revoke all on function lokal_private.catalog_guard(text) from public,anon,authenticated,service_role;
revoke all on function lokal_private.catalog_scope(uuid,uuid,boolean) from public,anon,authenticated,service_role;
revoke all on function lokal_private.catalog_transition(text,text) from public,anon,authenticated,service_role;
revoke all on function lokal_private.valid_answer(uuid,jsonb) from public,anon,authenticated,service_role;
revoke all on function public.save_catalog_category(uuid,uuid,text,text,text,text,text,integer,text) from public,anon,authenticated,service_role;
grant execute on function public.save_catalog_category(uuid,uuid,text,text,text,text,text,integer,text) to authenticated;
revoke all on function public.save_catalog_skill(uuid,text,text,integer,text) from public,anon,authenticated,service_role;
grant execute on function public.save_catalog_skill(uuid,text,text,integer,text) to authenticated;
revoke all on function public.map_catalog_skill(uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.map_catalog_skill(uuid,uuid,uuid) to authenticated;
revoke all on function public.create_catalog_attribute(uuid,uuid,text,text,integer,text,text,boolean,jsonb,jsonb,numeric,numeric) from public,anon,authenticated,service_role;
grant execute on function public.create_catalog_attribute(uuid,uuid,text,text,integer,text,text,boolean,jsonb,jsonb,numeric,numeric) to authenticated;
revoke all on function public.edit_catalog_attribute(uuid,text,text,integer,text) from public,anon,authenticated,service_role;
grant execute on function public.edit_catalog_attribute(uuid,text,text,integer,text) to authenticated;
commit;
