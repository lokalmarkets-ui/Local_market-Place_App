"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import { types, type Definition } from "../../../data/skills";

type Input = Definition & { position:number };
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function persistSkillDefinition(input:Input) {
  if (!(await requireSuperAdmin())) throw new Error("Super Admin authentication is required.");
  if (!input || !["Skill","Attribute"].includes(input.kind) || typeof input.name!=="string" ||
      typeof input.description!=="string" || typeof input.category!=="string" ||
      (input.child!=="" && typeof input.child!=="string") || !["Active","Inactive","Archived"].includes(input.status) ||
      !Number.isInteger(input.position) || input.position<1) throw new Error("Invalid catalog request.");
  if (!uuid.test(input.category) || (input.child && !uuid.test(input.child)) ||
      (input.entityId && !uuid.test(input.entityId))) throw new Error("Invalid catalog identifier.");
  if (!input.name.trim() || input.name.trim().length>60 || input.description.length>180) {
    throw new Error("Enter a name up to 60 characters and a description up to 180 characters.");
  }

  const supabase=await createSupabaseServerClient();
  if (input.kind==="Skill") {
    const {data:skillId,error:saveError}=await supabase.rpc("save_catalog_skill",{
      p_id:input.entityId ?? null,p_name:input.name.trim(),p_description:input.description.trim(),
      p_pos:input.position,p_state:input.status,
    });
    if(saveError) throw safeCatalogError(saveError.code);

    let scopeQuery=supabase.from("skill_categories").select("id")
      .eq("skill_id",skillId).eq("category_id",input.category);
    scopeQuery=input.child?scopeQuery.eq("subcategory_id",input.child):scopeQuery.is("subcategory_id",null);
    const {data:mapping,error:readError}=await scopeQuery;
    if(readError) throw new Error("The skill was saved, but its category link could not be verified.");
    if(!mapping?.length){
      const {error:mapError}=await supabase.rpc("map_catalog_skill",{
        tag:skillId,parent:input.category,child:input.child||null,
      });
      if(mapError) throw new Error("The skill was saved, but its category link failed. Reload before retrying.");
    }
    revalidatePath("/admin/skills");
    return {id:skillId as string};
  }

  if (!types.includes(input.type) || !Array.isArray(input.options) || input.options.some(x=>typeof x!=="string")) {
    throw new Error("Invalid service attribute definition.");
  }
  if(input.entityId){
    const {data:existing,error:readError}=await supabase.from("service_attribute_definitions")
      .select("field_type,required,category_id,subcategory_id").eq("id",input.entityId).single();
    const {data:existingOptions,error:optionsError}=await supabase.from("attribute_options")
      .select("label,display_order").eq("attribute_id",input.entityId).order("display_order");
    if(readError || optionsError) throw new Error("The current attribute could not be verified.");
    if(input.type!==existing.field_type || input.required!==existing.required ||
      input.category!==existing.category_id || (input.child||null)!==existing.subcategory_id ||
      JSON.stringify(input.options)!==JSON.stringify((existingOptions??[]).map(o=>o.label))) {
      throw new Error("Changing an existing attribute's type, options or scope requires the next catalog migration.");
    }
    const {error}=await supabase.rpc("edit_catalog_attribute",{
      target:input.entityId,p_name:input.name.trim(),p_description:input.description.trim(),
      p_pos:input.position,p_state:input.status,
    });
    if(error) throw safeCatalogError(error.code);
  } else {
    const options=input.options.map(label=>({id:crypto.randomUUID(),label:label.trim()}));
    const {error}=await supabase.rpc("create_catalog_attribute",{
      parent:input.category,child:input.child||null,p_name:input.name.trim(),p_description:input.description.trim(),
      p_pos:input.position,p_state:input.status,kind:input.type,mandatory:input.required,
      choices:options,preset:null,low:null,high:null,
    });
    if(error) throw safeCatalogError(error.code);
  }
  revalidatePath("/admin/skills");
  return {id:input.entityId ?? null};
}

function safeCatalogError(code?:string) {
  if(code==="23505") return new Error("That name, option or mapping already exists.");
  if(code==="23514") return new Error("The selected category, skill or attribute is unavailable.");
  if(code==="42501") return new Error("Your current role or MFA level does not allow this catalog change.");
  if(code==="P0002") return new Error("This record changed elsewhere. Reload the catalog and try again.");
  return new Error("The catalog could not be saved. Try again or contact an administrator.");
}
