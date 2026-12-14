// Offline only. Uses the existing local PGlite installation, never a URL or Supabase credentials.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { verifyProviders } from "./phase05-security.mjs";
const { PGlite } = createRequire(import.meta.url)("../.local/supabase-validation/node_modules/@electric-sql/pglite");
const read = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");
const foundation="supabase/migrations/20261211000100_phase_01_foundation.sql";

async function run(files, stubService) {
  const db = new PGlite();
  try {
    await db.exec(read("tests/disposable-platform.sql"));
    await db.exec(read(foundation));
    if ((await db.query("select id from storage.buckets")).rows.length) throw new Error("Migration wrote Storage metadata");
    // Scratch stub for the separate Storage API step. Never run against a hosted database.
    await db.exec("insert into storage.buckets values ('provider-kyc','provider-kyc',false)");
    await db.exec(read("tests/foundation-security.sql"));
    console.log("PASS foundation and rollback tests");
    if(!files) return await verifyProviders(db,read);
    await db.exec(`
      create table public.providers(id uuid primary key);
      create table public.provider_services(provider_id uuid,service_id uuid,primary key(provider_id,service_id));
    `);
    if(stubService) await db.exec("create table public.services(id uuid primary key)");
    for(const file of files) {
      await db.exec(read(file));
      console.log("PASS",file);
    }
  } finally { await db.close(); }
}

await run(null,false);
await run(["docs/catalog-draft.sql","tests/catalog-security.sql","tests/skills-security.sql",
  "docs/catalog-links-draft.sql","tests/catalog-links-security.sql","docs/locations-draft.sql",
  "docs/location-links-draft.sql","tests/locations-security.sql"],true);
await run(["docs/catalog-draft.sql","docs/services-draft.sql","docs/catalog-links-draft.sql",
  "docs/locations-draft.sql","docs/location-links-draft.sql","docs/booking-draft.sql","tests/booking-security.sql"],false);
