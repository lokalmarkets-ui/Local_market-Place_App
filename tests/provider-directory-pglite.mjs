// Disposable PGlite checks for the narrow ADM-03 server directory projection.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";

const {PGlite}=createRequire(import.meta.url)("../.local/supabase-validation/node_modules/@electric-sql/pglite");
const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const db=new PGlite();
const query=(sql,params)=>db.query(sql,params);
const id=()=>randomUUID();

try {
  await db.exec(read("tests/disposable-platform.sql"));
  for(const file of [
    "20261211000100_phase_01_foundation",
    "20261212050100_provider_business",
    "20261212050200_verification",
  ]) await db.exec(read("supabase/migrations/"+file+".sql"));
  await db.exec(read("docs/migration-candidates/20261214090200_provider_admin_directory.sql"));

  const admin=id(),outsider=id(),worker=id(),business=id();
  await query("insert into auth.users(id,raw_user_meta_data) values ($1,'{\"display_name\":\"Super Admin\"}'),($2,'{\"display_name\":\"Worker Owner\"}'),($3,'{\"display_name\":\"Business Owner\"}')",[admin,worker,business]);
  await query("update public.profiles set display_name=case id when $1 then 'Worker Owner' when $2 then 'Business Owner' else display_name end",[worker,business]);
  await query(`insert into lokal_private.admin_role_assignments(profile_id,role_id)
    select $1,id from lokal_private.admin_roles where code='super_admin'`,[admin]);
  const workerProvider=id(),businessProvider=id();
  await query("insert into public.providers(id,owner_id,kind) values ($1,$2,'worker'),($3,$4,'business')",[workerProvider,worker,businessProvider,business]);
  await query("insert into public.individual_profiles(provider_id,kind) values ($1,'worker')",[workerProvider]);
  await query("insert into public.businesses(provider_id,name) values ($1,'Lokal Electrical Services')",[businessProvider]);

  const login=async(user,aal=2)=>{
    await db.exec("reset role; set role authenticated");
    await query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,aal:"aal"+aal})]);
  };
  const denied=async(sql,code="42501")=>assert.rejects(query(sql),error=>error.code===code,sql);

  await db.exec("set role anon");
  await denied("select * from public.admin_provider_directory()");
  await login(admin,1);
  await denied("select * from public.admin_provider_directory()");
  await login(outsider);
  await denied("select * from public.admin_provider_directory()");
  await login(admin);
  let result=await query("select * from public.admin_provider_directory(null,null,100,null,null)");
  assert.equal(result.rows.length,2);
  assert.ok(result.rows.some(row=>row.display_name==="Worker Owner"&&row.kind==="worker"));
  assert.ok(result.rows.some(row=>row.display_name==="Lokal Electrical Services"&&row.kind==="business"));
  result=await query("select * from public.admin_provider_directory($1,'business',100,null,null)",["electrical"]);
  assert.equal(result.rows.length,1);
  assert.equal(result.rows[0].provider_id,businessProvider);
  await assert.rejects(query("select * from public.admin_provider_directory(null,'invalid',100,null,null)"),error=>error.code==="23514");
  await assert.rejects(query("select * from public.admin_provider_directory(null,null,100,'2026-01-01',null)"),error=>error.code==="23514");
  console.log("PASS ADM-03 AAL2 permissions, narrow personal/business projections, search, filters and cursor validation");
} finally { await db.close(); }
