-- Historical regression fixture only. Conflicts with 20261212080200. Never deploy.
-- Never create a second providers/services table to install this draft.
begin;
create table public.provider_skills (
  provider_id uuid not null references public.providers(id) on delete restrict,
  skill_id uuid not null references public.skills(id) on delete restrict,
  primary key(provider_id,skill_id)
);
create index on public.provider_skills(skill_id,provider_id);
create table public.service_skills (
  service_id uuid not null references public.services(id) on delete restrict,
  skill_id uuid not null references public.skills(id) on delete restrict,
  primary key(service_id,skill_id)
);
create index on public.service_skills(skill_id,service_id);
create table public.provider_attribute_values (
  provider_id uuid not null references public.providers(id) on delete restrict,
  attribute_id uuid not null references public.service_attribute_definitions(id) on delete restrict,
  value jsonb not null,
  primary key(provider_id,attribute_id)
);
create index on public.provider_attribute_values(attribute_id,provider_id);
create table public.service_attribute_values (
  service_id uuid not null references public.services(id) on delete restrict,
  attribute_id uuid not null references public.service_attribute_definitions(id) on delete restrict,
  value jsonb not null,
  primary key(service_id,attribute_id)
);
create index on public.service_attribute_values(attribute_id,service_id);

create function lokal_private.validate_catalog_value() returns trigger language plpgsql set search_path='' as $$
declare kind text; v jsonb:=new.value; valid boolean:=false;
begin
  select field_type into kind from public.service_attribute_definitions
    where id=new.attribute_id and status='Active' for share;
  if kind='Text' then valid:=jsonb_typeof(v)='string' and length(btrim(v#>>'{}')) between 1 and 500;
  elsif kind='Number' then valid:=jsonb_typeof(v)='number';
  elsif kind='Yes or No' then valid:=jsonb_typeof(v)='boolean';
  elsif kind='Dropdown' then
    valid:=exists(select from public.attribute_options where attribute_id=new.attribute_id and to_jsonb(id)=v);
  elsif kind='Multiple selection' and jsonb_typeof(v)='array' then
    select count(*)=jsonb_array_length(v) and count(*)>0 into valid
    from public.attribute_options where attribute_id=new.attribute_id and v @> jsonb_build_array(id);
  end if;
  if not valid then raise check_violation using message='Invalid attribute value'; end if;
  return new;
end $$;
revoke all on function lokal_private.validate_catalog_value() from public;
create trigger validate_value before insert or update on public.provider_attribute_values
  for each row execute function lokal_private.validate_catalog_value();
create trigger validate_value before insert or update on public.service_attribute_values
  for each row execute function lokal_private.validate_catalog_value();

-- Audit association keys only. Free-form values must not be copied to audit logs.
create function lokal_private.audit_catalog_link() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into lokal_private.audit_events(actor_id,database_user,entity,operation,previous_value,new_value)
    values(auth.uid(),session_user,tg_table_name,tg_op,to_jsonb(old)-'value',to_jsonb(new)-'value');
  return null;
end $$;
revoke all on function lokal_private.audit_catalog_link() from public;
do $$
declare t text;
begin
  foreach t in array array['provider_skills','service_skills','provider_attribute_values','service_attribute_values'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
    execute format('create trigger audit_link after insert or update or delete on public.%I for each row execute function lokal_private.audit_catalog_link()',t);
  end loop;
end $$;
commit;
