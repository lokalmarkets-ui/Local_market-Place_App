-- Disposable database only, with empty provider and service stand-ins.
begin;
insert into public.providers(id) values ('00000000-0000-0000-0000-000000000888');
insert into public.services(id) values ('00000000-0000-0000-0000-000000000889');
insert into public.service_categories(name,icon_key,card_background,display_order,status)
values ('Demo','Cleaning','Mint Green',1,'Active');
insert into public.skills(category_id,name,display_order,status)
select id,'Cleaning',1,'Active' from public.service_categories;
insert into public.provider_skills select p.id,s.id from public.providers p cross join public.skills s;
insert into public.service_skills select p.id,s.id from public.services p cross join public.skills s;
insert into public.service_attribute_definitions(category_id,name,field_type,status,display_order)
select id,'Rooms','Number','Active',1 from public.service_categories;
insert into public.provider_attribute_values select p.id,a.id,'3'::jsonb from public.providers p cross join public.service_attribute_definitions a;
insert into public.service_attribute_values select s.id,a.id,'2'::jsonb from public.services s cross join public.service_attribute_definitions a;
set constraints all immediate;
do $$ begin
  begin
    update public.service_attribute_values set value='true'::jsonb;
    raise exception 'boolean accepted for number';
  exception when check_violation then null; end;
  begin
    delete from public.skills;
    raise exception 'linked skill removed';
  exception when foreign_key_violation or restrict_violation then null; end;
  if exists(select from lokal_private.audit_events where entity='provider_attribute_values' and new_value ? 'value')
    then raise exception 'raw value leaked'; end if;
end $$;
rollback;
