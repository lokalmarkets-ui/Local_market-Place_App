import { CategoryManagement } from "../../../components/category-management";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import type { Category } from "../../../data/categories";
import "./categories.css";

export const metadata = { title: "Service Categories Management | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const secured = await requireSuperAdmin();
  if (!secured) return <CategoryManagement secured={false} />;

  const supabase = await createSupabaseServerClient({ readOnly: true });
  const [categories, subcategories] = await Promise.all([
    supabase.from("service_categories").select("id,name,description,icon_key,card_background,display_order,status")
      .order("display_order").order("id"),
    supabase.from("service_subcategories").select("id,category_id,name,description,icon_key,card_background,display_order,status")
      .order("display_order").order("id"),
  ]);

  if (categories.error || subcategories.error) {
    return <CategoryManagement secured loadError="Live catalog data is unavailable. No preview records were loaded." />;
  }

  const initialRows: Category[] = [
    ...(categories.data ?? []).map((item) => ({
      id: item.id, parent: null, name: item.name, description: item.description,
      icon: item.icon_key as Category["icon"], color: item.card_background as Category["color"],
      status: item.status as Category["status"], services: 0, providers: 0,
    })),
    ...(subcategories.data ?? []).map((item) => ({
      id: item.id, parent: item.category_id, name: item.name, description: item.description,
      icon: item.icon_key as Category["icon"], color: item.card_background as Category["color"],
      status: item.status as Category["status"], services: 0, providers: 0,
    })),
  ];

  return <CategoryManagement secured initialRows={initialRows} />;
}
