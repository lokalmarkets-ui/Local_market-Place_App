export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
    || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) {
    throw new Error("Set the Supabase project URL and publishable or legacy anon key.");
  }

  if (!key.startsWith("sb_publishable_")) {
    const parts = key.split(".");
    try {
      if (parts.length !== 3) {
        throw new Error("Invalid public key");
      }
      const payload = atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"));
      if (JSON.parse(payload).role !== "anon") {
        throw new Error("Invalid public key");
      }
    } catch {
      throw new Error("Use a Supabase publishable or legacy anon key.");
    }
  }

  return { url, key };
}
