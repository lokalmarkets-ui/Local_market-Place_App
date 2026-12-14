import { Locations } from "../../../components/locations";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import "./locations.css";

export const metadata = { title:"Cities, Localities & Pincodes | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function LocationsPage() {
  return <Locations secured={await requireSuperAdmin()}/>;
}
