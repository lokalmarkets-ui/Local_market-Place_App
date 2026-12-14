import { CategoryManagement } from "../../../components/category-management";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import "./categories.css";

export const metadata = { title: "Service Categories Management | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  return <CategoryManagement secured={await requireSuperAdmin()} />;
}
