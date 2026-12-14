import { SkillsManagement } from "../../../components/skills-management";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import type { Category } from "../../../data/categories";
import type { Definition } from "../../../data/skills";
import "./skills.css";

export const metadata = { title:"Skills & Service Attributes | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function SkillsPage() {
  const secured=await requireSuperAdmin();
  if(!secured) return <SkillsManagement secured={false}/>;

  const supabase=await createSupabaseServerClient({readOnly:true});
  const [categories,children,skills,mappings,attributes,options]=await Promise.all([
    supabase.from("service_categories").select("id,name,description,icon_key,card_background,status,display_order").order("display_order").order("id"),
    supabase.from("service_subcategories").select("id,category_id,name,description,icon_key,card_background,status,display_order").order("display_order").order("id"),
    supabase.from("skills").select("id,name,description,status,display_order").order("display_order").order("id"),
    supabase.from("skill_categories").select("id,skill_id,category_id,subcategory_id").order("id"),
    supabase.from("service_attribute_definitions").select("id,category_id,subcategory_id,name,description,status,display_order,field_type,required").order("display_order").order("id"),
    supabase.from("attribute_options").select("attribute_id,label,display_order").order("display_order"),
  ]);
  if([categories,children,skills,mappings,attributes,options].some(result=>result.error)){
    return <SkillsManagement secured loadError="Live skills and attributes are unavailable. No preview records were loaded."/>;
  }

  const initialRows:Category[]=[
    ...(categories.data??[]).map(row=>({id:row.id,parent:null,name:row.name,description:row.description,
      icon:row.icon_key as Category["icon"],color:row.card_background as Category["color"],
      status:row.status as Category["status"],services:0,providers:0})),
    ...(children.data??[]).map(row=>({id:row.id,parent:row.category_id,name:row.name,description:row.description,
      icon:row.icon_key as Category["icon"],color:row.card_background as Category["color"],
      status:row.status as Category["status"],services:0,providers:0})),
  ];
  const skillById=new Map((skills.data??[]).map(row=>[row.id,row]));
  const initialItems:Definition[]=[
    ...(mappings.data??[]).flatMap(mapping=>{
      const row=skillById.get(mapping.skill_id);
      return row?[{id:mapping.id,entityId:row.id,kind:"Skill" as const,name:row.name,description:row.description,
        category:mapping.category_id,child:mapping.subcategory_id??"",status:row.status as Category["status"],providers:0,
        type:"Text" as const,options:[],required:false}]:[];
    }),
    ...(attributes.data??[]).map(row=>({id:row.id,entityId:row.id,kind:"Attribute" as const,name:row.name,
      description:row.description,category:row.category_id,child:row.subcategory_id??"",
      status:row.status as Category["status"],providers:0,type:row.field_type as Definition["type"],
      options:(options.data??[]).filter(option=>option.attribute_id===row.id).map(option=>option.label),required:row.required})),
  ];
  return <SkillsManagement secured initialRows={initialRows} initialItems={initialItems}/>;
}
