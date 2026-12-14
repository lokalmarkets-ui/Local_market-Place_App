import { redirect } from "next/navigation";
import { requireAdminAuthEnabled } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import { signOut, verifyAdminMfa } from "../auth-actions";

export const dynamic = "force-dynamic";

export default async function AdminMfa({ searchParams }: PageProps<"/admin/mfa">) {
  requireAdminAuthEnabled();
  const supabase = await createSupabaseServerClient({ readOnly: true });
  const claims = await supabase.auth.getClaims();
  if (claims.error || !claims.data?.claims.sub) redirect("/admin/login");
  if (claims.data.claims.aal === "aal2") redirect("/");
  const { data, error } = await supabase.auth.mfa.listFactors();
  const factors = data?.totp ?? [];

  return <main className="grid min-h-dvh place-items-center p-5">
    <section className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-white p-6">
      <h1>Verify your sign-in</h1>
      {(await searchParams).error === "code" && <p role="alert" className="mt-3 text-[var(--red-ink)]">
        Unable to verify the code. Try another code from your authenticator.
      </p>}
      {error ? <p role="alert" className="mt-3">Unable to load your authenticator factors. Refresh to try again.</p>
        : factors.length ? <form action={verifyAdminMfa} className="mt-5 grid gap-4">
          <label className="grid gap-1">Authenticator
            <select className="rounded-lg border p-2" name="factor">
              {factors.map((factor, index) => <option key={factor.id} value={factor.id}>
                {factor.friendly_name || `Authenticator ${index + 1}`}
              </option>)}
            </select>
          </label>
          <label className="grid gap-1">Six-digit code
            <input className="rounded-lg border p-2" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
          </label>
          <button className="primary-button" type="submit">Verify</button>
        </form> : <p className="mt-3">An enrolled authenticator is required. Contact your administrator to complete setup.</p>}
      <form action={signOut} className="mt-3"><button className="text-button" type="submit">Sign out</button></form>
    </section>
  </main>;
}
