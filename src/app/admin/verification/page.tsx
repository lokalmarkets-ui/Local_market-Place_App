import { VerificationQueue } from "../../../components/verification-queue";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import "./verification.css";

export const metadata = { title: "Verification Queue | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function VerificationPage() {
  return <VerificationQueue secured={await requireSuperAdmin()} />;
}
