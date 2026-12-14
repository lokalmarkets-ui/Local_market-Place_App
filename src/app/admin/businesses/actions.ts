"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const states=new Set(["open","closed","paused"]);

export async function setBusinessOperatingStatus(providerId:string,status:string) {
  if(!(await requireSuperAdmin())) throw new Error("Super Admin authentication is required.");
  if(typeof providerId!=="string" || !uuid.test(providerId) || !states.has(status)) throw new Error("Invalid business status request.");
  const supabase=await createSupabaseServerClient();
  const {error}=await supabase.rpc("set_business_operating_status",{subject:providerId,desired:status});
  if(error?.code==="42501") throw new Error("Your role or MFA level does not allow this business change.");
  if(error) throw new Error("Business status could not be updated. Reload and try again.");
  revalidatePath("/admin/businesses");
  return {success:true};
}
