import type { Metadata } from "next";
import { ProviderManagement } from "../../../components/provider-management";
import type { ProviderDirectoryRow } from "../../../components/provider-management";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import "./providers.css";

export const metadata: Metadata = { title: "Provider Availability & Directory | Lokal Market" };
export const dynamic = "force-dynamic";

type DirectoryRecord={provider_id:string;display_name:string;kind:"worker"|"professional"|"business";
  account_status:string;provider_status:string;available:boolean;visible:boolean;onboarding:number;created_at:string};

export default async function ProvidersPage() {
  const secured = await requireSuperAdmin();
  if(!secured) return <ProviderManagement secured={false}/>;
  const supabase=await createSupabaseServerClient({readOnly:true});
  const {data,error}=await supabase.rpc("admin_provider_directory",{
    p_search:null,p_kind:null,p_limit:100,p_before_created_at:null,p_before_id:null,
  });
  if(error) return <ProviderManagement secured loadError="Live provider data is unavailable. No preview records were loaded."/>;
  const records=(data??[]) as DirectoryRecord[];
  const initialProviders:ProviderDirectoryRow[]=records.map(row=>({
    id:row.provider_id,name:row.display_name,kind:row.kind as "worker"|"professional"|"business",
    accountStatus:row.account_status,providerStatus:row.provider_status,
    available:row.available,visible:row.visible,onboarding:row.onboarding,
    createdAt:row.created_at,
  }));
  return <ProviderManagement secured initialProviders={initialProviders}/>;
}
