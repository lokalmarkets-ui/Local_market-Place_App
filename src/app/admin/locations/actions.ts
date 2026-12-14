"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const levels=new Set(["City","Service Zone","Locality","Pincode"]);
const states=new Set(["Live","Pilot","Disabled"]);

export async function saveAdminGeography(input:{level:string;id:string;parent:string;state:string;name:string;active:boolean;availability:string;archive:boolean}) {
  if(!(await requireSuperAdmin())) throw new Error("Super Admin authentication is required.");
  if(!levels.has(input.level)||typeof input.name!=="string"||input.name.length>60||typeof input.active!=="boolean"||
      !states.has(input.availability)||typeof input.archive!=="boolean"||
      (input.id!==""&&!uuid.test(input.id))||(input.parent!==""&&!uuid.test(input.parent))) throw new Error("Invalid location data.");
  const supabase=await createSupabaseServerClient();
  const {error}=await supabase.rpc("save_admin_geography",{
    p_level:input.level,p_id:input.id||null,p_parent:input.parent||null,p_state:input.state||null,
    p_name:input.name,p_active:input.active,p_availability:input.availability,p_archive:input.archive,
  });
  if(error?.code==="42501") throw new Error("Your role or MFA level does not allow this location change.");
  if(error?.code==="23505") throw new Error("A location with that name or pincode already exists in this parent.");
  if(error) throw new Error("Location could not be saved. Check its parent and values, then retry.");
  revalidatePath("/admin/locations");
  return {success:true};
}
