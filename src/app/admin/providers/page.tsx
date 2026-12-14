import type { Metadata } from "next";
import { ProviderManagement } from "../../../components/provider-management";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import "./providers.css";

export const metadata: Metadata = { title: "Provider Availability & Directory | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function ProvidersPage() {
  const secured = await requireSuperAdmin();
  return <ProviderManagement secured={secured} />;
}
