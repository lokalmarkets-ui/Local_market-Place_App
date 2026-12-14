-- Isolated, disposable database only. Requires docs/catalog-draft.sql and Phase 01.
begin;
insert into public.service_categories(id,name,icon_key,card_background,display_order,status)
values ('00000000-0000-0000-0000-000000000701','Demo A','Electrical','Rose Tint',701,'Active'),
       ('00000000-0000-0000-0000-000000000702','Demo B','Cleaning','Mint Green',702,'Archived');
insert into public.service_subcategories(category_id,name,icon_key,card_background,display_order,status)
select id,'Demo child',icon_key,card_background,1,'Active' from public.service_categories
where display_order in (701,702);
do $$
begin
  begin
    update public.service_categories set name='  DEMO    a' where display_order=702;
    raise exception 'duplicate accepted';
  exception when unique_violation then null;
  end;
  begin
    insert into public.service_subcategories(category_id,name,icon_key,card_background,display_order)
    values ('00000000-0000-0000-0000-000000000701',' demo CHILD ','Cleaning','Mint Green',2);
    raise exception 'duplicate sibling accepted';
  exception when unique_violation then null;
  end;
  begin
    update public.service_subcategories set category_id=gen_random_uuid() where name='Demo child';
    raise exception 'orphan accepted';
  exception when foreign_key_violation then null;
  end;
  if not exists(select from lokal_private.audit_events where entity='service_subcategories' and new_value->>'name'='Demo child')
    then raise exception 'missing audit'; end if;
end $$;
set local role anon;
do $$
begin
  if (select count(*) from public.service_subcategories where name='Demo child')<>1
    then raise exception 'unexpected public visibility'; end if;
  begin
    update public.service_categories set status='Active' where display_order=702;
    raise exception 'anonymous write allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
