import "server-only";
import { headers } from "next/headers";
import { hostedPreview, previewAccess } from "../preview-access";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "./server";

export function adminAuthEnabled() {
  return !hostedPreview() && (process.env.VERCEL === "1" || process.env.LOKAL_ADMIN_AUTH_ENABLED === "true");
}

export function requireAdminAuthEnabled() {
  if (!adminAuthEnabled()) notFound();
}

export async function requireSuperAdmin() {
  if (hostedPreview()) {
    if (previewAccess((await headers()).get("authorization")) !== 200) notFound();
    return false;
  }
  if (!adminAuthEnabled()) return false;

  const supabase = await createSupabaseServerClient({ readOnly: true });
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims.sub) redirect("/admin/login");
  if (data.claims.aal !== "aal2") redirect("/admin/mfa");

  const access = await supabase.rpc("can_access_super_admin");
  if (access.error || access.data !== true) redirect("/admin/login?error=access");
  return true;
}
