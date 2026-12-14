import { signIn, signOut } from "../auth-actions";
import { requireAdminAuthEnabled } from "../../../lib/supabase/admin";

export const dynamic = "force-dynamic";

const errors: Record<string, string> = {
  credentials: "Unable to sign in with those credentials.",
  access: "This account does not have Super Admin access.",
  logout: "Unable to sign out. Try again.",
};

export default async function AdminLogin({ searchParams }: PageProps<"/admin/login">) {
  requireAdminAuthEnabled();
  const error = (await searchParams).error;
  const message = typeof error === "string" && Object.hasOwn(errors, error) ? errors[error] : undefined;

  return <main className="grid min-h-dvh place-items-center p-5">
    <section className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-white p-6">
      <h1>Super Admin sign in</h1>
      {message && <p role="alert" className="mt-3 text-[var(--red-ink)]">{message}</p>}
      <form action={signIn} className="mt-5 grid gap-4">
        <label className="grid gap-1">Email
          <input className="rounded-lg border p-2" name="email" type="email" autoComplete="username" maxLength={254} required />
        </label>
        <label className="grid gap-1">Password
          <input className="rounded-lg border p-2" name="password" type="password" autoComplete="current-password" maxLength={1024} required />
        </label>
        <button className="primary-button" type="submit">Sign in</button>
      </form>
      {(error === "access" || error === "logout") && <form action={signOut} className="mt-3">
        <button className="text-button" type="submit">Sign out</button>
      </form>}
    </section>
  </main>;
}
