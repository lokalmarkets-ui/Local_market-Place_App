import type { Metadata } from "next";
import { CustomerManagement } from "../../../components/customer-management";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import "./customers.css";

export const metadata: Metadata = { title: "Customer Management | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const secured = await requireSuperAdmin();
  if(!secured) return <CustomerManagement secured={false}/>;
  const supabase=await createSupabaseServerClient({readOnly:true});
  const {data,error}=await supabase.from("customers").select("id,created_at,profile:profiles!inner(display_name,status)")
    .order("created_at",{ascending:false}).limit(100);
  if(error) return <CustomerManagement secured loadError="Live customer data is unavailable. No preview records were loaded."/>;
  const records=(data??[]).map(row=>{
    const profile=Array.isArray(row.profile)?row.profile[0]:row.profile;
    return {id:String(row.id),name:String(profile?.display_name??"Customer"),status:String(profile?.status??"active"),createdAt:String(row.created_at)};
  });
  return <CustomerManagement secured initialCustomers={records}/>;
}
