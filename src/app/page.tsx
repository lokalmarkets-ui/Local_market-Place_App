import { Dashboard } from "../components/dashboard";
import { requireSuperAdmin } from "../lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function Page() {
  const secured = await requireSuperAdmin();
  return <Dashboard secured={secured} />;
}
