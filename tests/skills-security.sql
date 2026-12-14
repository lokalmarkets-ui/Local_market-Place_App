-- Run only on a disposable database after the catalog draft.
begin;
insert into public.service_categories(id,name,icon_key,card_background,display_order,status)
values ('00000000-0000-0000-0000-000000000801','Demo A','Electrical','Rose Tint',801,'Active'),
       ('00000000-0000-0000-0000-000000000802','Demo B','Cleaning','Mint Green',802,'Active'),
       ('00000000-0000-0000-0000-000000000803','Demo C','Cleaning','Mint Green',803,'Archived');
insert into public.service_subcategories(id,category_id,name,icon_key,card_background,display_order)
values ('00000000-0000-0000-0000-000000000811','00000000-0000-0000-0000-000000000801','Child','Electrical','Rose Tint',1);
insert into public.skills(category_id,name,display_order)
select id,'Demo Skill',display_order from public.service_categories where display_order in (801,802);
insert into public.service_attribute_definitions(id,category_id,name,field_type,display_order)
values ('00000000-0000-0000-0000-000000000821','00000000-0000-0000-0000-000000000801','Finish','Dropdown',801);
insert into public.attribute_options(attribute_id,label,display_order)
values ('00000000-0000-0000-0000-000000000821','Gloss',1),
       ('00000000-0000-0000-0000-000000000821','Matte',2);
set constraints all immediate;
do $$
begin
  begin
    insert into public.skills(category_id,name,display_order)
    values ('00000000-0000-0000-0000-000000000801',' demo    skill ',804);
    raise exception 'duplicate accepted';
  exception when unique_violation then null; end;
  begin
    update public.skills set subcategory_id='00000000-0000-0000-0000-000000000811' where display_order=802;
    raise exception 'unrelated subcategory accepted';
  exception when check_violation or foreign_key_violation then null; end;
  begin
    update public.skills set category_id='00000000-0000-0000-0000-000000000803' where display_order=802;
    raise exception 'archived category accepted';
  exception when check_violation then null; end;
  begin
    update public.attribute_options set label=' GLOSS ' where label='Matte';
    raise exception 'duplicate option accepted';
  exception when unique_violation then null; end;
  begin
    delete from public.attribute_options where label='Matte';
    raise exception 'single-option dropdown accepted';
  exception when check_violation then null; end;
  begin
    update public.service_attribute_definitions set field_type='Number' where name='Finish';
    raise exception 'options on numeric field accepted';
  exception when check_violation then null; end;
  begin
    update public.service_attribute_definitions set field_type='Unknown' where name='Finish';
    raise exception 'invalid type accepted';
  exception when check_violation then null; end;
  if not exists(select from lokal_private.audit_events where entity='skills' and new_value->>'name'='Demo Skill')
    then raise exception 'missing audit'; end if;
end $$;
set local role anon;
do $$ begin
  begin
    perform 1 from public.skills;
    raise exception 'anonymous access allowed';
  exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
do $$ begin
  if exists(select from public.skills) or exists(select from public.service_attribute_definitions)
    or exists(select from public.attribute_options) then raise exception 'unauthorized read'; end if;
  begin
    update public.skills set status='Archived' where display_order=801;
    raise exception 'direct update allowed';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
