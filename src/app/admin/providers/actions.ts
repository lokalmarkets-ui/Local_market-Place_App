"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setProviderVisibility(providerId:string,visible:boolean) {
  if(!(await requireSuperAdmin())) throw new Error("Super Admin authentication is required.");
  if(typeof providerId!=="string" || !uuid.test(providerId) || typeof visible!=="boolean") throw new Error("Invalid visibility request.");
  const supabase=await createSupabaseServerClient();
  const {error}=await supabase.rpc("set_provider_visibility",{subject:providerId,desired:visible});
  if(error?.code==="42501") throw new Error("Your role or MFA level does not allow this visibility change.");
  if(error) throw new Error("Provider visibility could not be updated. Reload the directory and try again.");
  revalidatePath("/admin/providers");
  revalidatePath("/admin/businesses");
  return {success:true};
}
