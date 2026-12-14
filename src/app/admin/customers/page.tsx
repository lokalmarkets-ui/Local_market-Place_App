import type { Metadata } from "next";
import { CustomerManagement } from "../../../components/customer-management";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import "./customers.css";

export const metadata: Metadata = { title: "Customer Management | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const secured = await requireSuperAdmin();
  return <CustomerManagement secured={secured} />;
}
