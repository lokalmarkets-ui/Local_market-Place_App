"use server";

import { redirect } from "next/navigation";
import { requireAdminAuthEnabled } from "../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../lib/supabase/server";

export async function signIn(form: FormData) {
  requireAdminAuthEnabled();
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || !email.trim() || email.length > 254
      || typeof password !== "string" || !password || password.length > 1024) {
    redirect("/admin/login?error=credentials");
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) redirect("/admin/login?error=credentials");
  redirect("/");
}

export async function verifyAdminMfa(form: FormData) {
  requireAdminAuthEnabled();
  const factorId = form.get("factor");
  const code = form.get("code");
  if (typeof factorId !== "string" || typeof code !== "string" || !/^\d{6}$/.test(code.trim())) {
    redirect("/admin/mfa?error=code");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims.sub) redirect("/admin/login");
  const { data: factors } = await supabase.auth.mfa.listFactors();
  if (!factors?.totp.some(factor => factor.id === factorId)) redirect("/admin/mfa?error=code");

  const verified = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
  if (verified.error) redirect("/admin/mfa?error=code");
  redirect("/");
}

export async function signOut() {
  requireAdminAuthEnabled();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) redirect("/admin/login?error=logout");
  redirect("/admin/login");
}
