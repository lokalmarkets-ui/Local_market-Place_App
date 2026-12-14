"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const statuses=new Set(["active","suspended","closed"]);

export async function setCustomerAccountStatus(profileId:string,status:string) {
  if(!(await requireSuperAdmin())) throw new Error("Super Admin authentication is required.");
  if(typeof profileId!=="string"||!uuid.test(profileId)||!statuses.has(status)) throw new Error("Invalid customer account status request.");
  const supabase=await createSupabaseServerClient();
  const {error}=await supabase.rpc("set_account_status",{target_profile_id:profileId,new_status:status});
  if(error?.code==="42501") throw new Error("Your role or MFA level does not allow this account change.");
  if(error) throw new Error("Customer account status could not be updated. Reload and try again.");
  revalidatePath("/admin/customers");
  return {success:true};
}
