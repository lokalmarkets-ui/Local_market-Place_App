import { Locations } from "../../../components/locations";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import "./locations.css";

export const metadata = { title:"Cities, Localities & Pincodes | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function LocationsPage() {
  const secured=await requireSuperAdmin();
  if(!secured) return <Locations secured={false}/>;
  const supabase=await createSupabaseServerClient({readOnly:true});
  const {data,error}=await supabase.rpc("admin_geography_tree");
  if(error) return <Locations secured loadError="Live geography is unavailable. No preview locations were loaded."/>;
  const initialPlaces=((data??[]) as {place_id:string;level:string;name:string;parent_id:string|null;state_name:string;active:boolean;archived:boolean;availability:string}[]).map(row=>({id:String(row.place_id),level:String(row.level) as import("../../../data/locations").Level,
    name:String(row.name),parent:String(row.parent_id??""),state:String(row.state_name),active:Boolean(row.active),archived:Boolean(row.archived),
    availability:String(row.availability) as "Live"|"Pilot"|"Disabled",customers:0,providers:0}));
  return <Locations secured initialPlaces={initialPlaces}/>;
}
