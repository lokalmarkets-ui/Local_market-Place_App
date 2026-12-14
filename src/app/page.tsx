import { Dashboard } from "../components/dashboard";
import { requireSuperAdmin } from "../lib/supabase/admin";
import { createSupabaseServerClient } from "../lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Page() {
  const secured = await requireSuperAdmin();
  if(!secured) return <Dashboard secured={false}/>;
  const supabase=await createSupabaseServerClient({readOnly:true});
  const {data,error}=await supabase.rpc("admin_overview_metrics");
  if(error) return <Dashboard secured loadError="Live overview metrics are unavailable. No preview metrics were loaded."/>;
  const row=Array.isArray(data)?data[0]:null;
  if(!row) return <Dashboard secured loadError="Live overview metrics returned no record. No preview metrics were loaded."/>;
  return <Dashboard secured liveMetrics={{customers:Number(row.customer_count),individuals:Number(row.individual_provider_count),
    businesses:Number(row.business_count),pending:Number(row.verification_pending_count),reviewing:Number(row.verification_reviewing_count),
    resubmission:Number(row.verification_resubmission_count),generatedAt:String(row.generated_at)}}/>;
}
