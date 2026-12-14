// Disposable PGlite migration and RLS checks. No Supabase URL, credentials or hosted writes.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";

const { PGlite } = createRequire(import.meta.url)("../.local/supabase-validation/node_modules/@electric-sql/pglite");
const read = file => readFileSync(new URL("../"+file,import.meta.url),"utf8");
const db = new PGlite();
const run = (sql, params) => db.query(sql,params);
const value = async (sql,params) => Object.values((await run(sql,params)).rows[0])[0];
const denied = async (sql,code="42501") => assert.rejects(run(sql),error=>error.code===code,sql);

try {
  await db.exec(read("tests/disposable-platform.sql"));
  for (const file of [
    "20261211000100_phase_01_foundation",
    "20261212050100_provider_business",
    "20261212050200_verification",
    "20261212080100_catalog_foundation",
    "20261212080200_provider_catalog",
  ]) {
    await db.exec(read("supabase/migrations/"+file+".sql"));
  }
  await db.exec(read("docs/migration-candidates/20261214090100_geography_foundation.sql"));
  console.log("PASS migration order through geography foundation");

  const admin=randomUUID(), reviewer=randomUUID();
  await run("insert into auth.users(id) values ($1),($2)",[admin,reviewer]);
  await run(`insert into lokal_private.admin_role_assignments(profile_id,role_id)
    select $1,id from lokal_private.admin_roles where code='super_admin'`,[admin]);
  await run(`insert into lokal_private.admin_role_assignments(profile_id,role_id)
    select $1,id from lokal_private.admin_roles where code='verification_admin'`,[reviewer]);
  const login=async(user,aal=2)=>{
    await db.exec("reset role; set role authenticated");
    await run("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,aal:"aal"+aal})]);
  };
  const hasRows=async(sql)=>assert.equal(Number(await value("select count(*) from ("+sql+") q")),1,sql);

  await run("set role anon");
  await denied("select * from public.cities");
  await login(admin,1);
  await assert.equal(Number(await value("select count(*) from public.states")),0);
  await denied("insert into public.states(name) values ('Gujarat')");
  await login(reviewer);
  await assert.equal(Number(await value("select count(*) from public.states")),0);
  await denied("insert into public.states(name) values ('Gujarat')");

  await login(admin);
  const state=await value("insert into public.states(name) values ('Gujarat') returning id");
  const city=await value("insert into public.cities(state_id,name) values ($1,'Ahmedabad') returning id",[state]);
  const zone=await value("insert into public.service_zones(city_id,name) values ($1,'West') returning id",[city]);
  const locality=await value("insert into public.localities(city_id,zone_id,name) values ($1,$2,'Navrangpura') returning id",[city,zone]);
  await run("insert into public.pincodes(code) values ('380009')");
  const mapping=await value("insert into public.locality_pincodes(city_id,locality_id,pincode) values ($1,$2,'380009') returning id",[city,locality]);
  await denied("insert into public.pincodes(code) values ('012345')","23514");
  await denied("insert into public.locality_pincodes(city_id,locality_id,pincode) values ('"+city+"','"+locality+"','380009')","23505");
  await denied("insert into public.localities(city_id,zone_id,name) values ('"+city+"','"+randomUUID()+"','Other')","23514");
  await db.exec("reset role; reset request.jwt.claims");
  await hasRows("select 1 from lokal_private.audit_events where entity='locality_pincodes' and new_value->>'id'='"+mapping+"'");
  await login(admin);
  await run("update public.cities set archived_at=clock_timestamp() where id=$1",[city]);
  await denied("insert into public.service_zones(city_id,name) values ('"+city+"','Blocked')","23514");
  console.log("PASS staff/AAL2 isolation, hierarchy FKs, normalized duplicates, pincode checks, archive guard and audit");
} finally {
  await db.close();
}
