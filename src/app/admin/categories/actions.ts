"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import { colors, icons, normalizeName, states, type Category } from "../../../data/categories";

type CategoryInput = Pick<Category, "id" | "parent" | "name" | "description" | "icon" | "color" | "status"> & {
  position: number;
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function slugFor(name: string) {
  return normalizeName(name).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
}

export async function persistCatalogCategory(input: CategoryInput) {
  if (!(await requireSuperAdmin())) throw new Error("Super Admin authentication is required.");
  if (!input || typeof input.name !== "string" || typeof input.description !== "string" ||
    typeof input.icon !== "string" || typeof input.color !== "string" || typeof input.status !== "string" ||
    (input.parent !== null && typeof input.parent !== "string") || typeof input.position !== "number") {
    throw new Error("Invalid catalog request.");
  }

  const name = normalizeName(input.name);
  if (!name || name.length > 60 || input.description.length > 180) {
    throw new Error("Enter a name up to 60 characters and a description up to 180 characters.");
  }
  if (input.id && !uuid.test(input.id)) throw new Error("Invalid category identifier.");
  if (input.parent && !uuid.test(input.parent)) throw new Error("Invalid parent category identifier.");
  if (!Number.isInteger(input.position) || input.position < 1) throw new Error("Choose a valid display order.");
  if (!(input.icon in icons) || !(colors as readonly string[]).includes(input.color)) {
    throw new Error("Choose a supported icon and card background.");
  }
  if (!(states as readonly string[]).includes(input.status)) throw new Error("Choose a supported status.");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("save_catalog_category", {
    p_id: input.id || null,
    p_parent: input.parent,
    p_name: name,
    p_slug: slugFor(name),
    p_description: input.description.trim(),
    p_icon: input.icon,
    p_color: input.color,
    p_pos: input.position,
    p_state: input.status,
  });

  if (error) {
    if (error.code === "23505") throw new Error("That category name or URL already exists at this level.");
    if (error.code === "23514") throw new Error("The category or its parent is unavailable for this change.");
    if (error.code === "42501") throw new Error("Your current role or MFA level does not allow this catalog change.");
    if (error.code === "P0002") throw new Error("This category changed elsewhere. Reload the catalog and try again.");
    throw new Error("The catalog could not be saved. Try again or contact an administrator.");
  }

  revalidatePath("/admin/categories");
  return { id: data as string };
}
