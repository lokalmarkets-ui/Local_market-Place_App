import type { Metadata } from "next";
import { BusinessManagement } from "../../../components/business-management";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import "./businesses.css";

export const metadata: Metadata = { title: "Business Organizations | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function BusinessesPage() {
  const secured = await requireSuperAdmin();
  if(!secured) return <BusinessManagement secured={false}/>;
  const supabase=await createSupabaseServerClient({readOnly:true});
  const {data,error}=await supabase.rpc("admin_business_directory",{
    p_search:null,p_limit:100,p_before_created_at:null,p_before_id:null,
  });
  if(error) return <BusinessManagement secured loadError="Live business data is unavailable. No preview records were loaded."/>;
  const initialBusinesses=((data??[]) as {provider_id:string;business_name:string;account_status:string;operating_status:"open"|"closed"|"paused";staff_count:number;approved_branches:number;pending_branches:number;created_at:string}[]).map(row=>({
    id:String(row.provider_id),name:String(row.business_name),accountStatus:String(row.account_status),
    operatingStatus:String(row.operating_status) as "open"|"closed"|"paused",
    staff:Number(row.staff_count),approvedBranches:Number(row.approved_branches),pendingBranches:Number(row.pending_branches),
    createdAt:String(row.created_at),
  }));
  return <BusinessManagement secured initialBusinesses={initialBusinesses}/>;
}
