// Disposable checks for ADM-04 live business directory and operating status.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";

const {PGlite}=createRequire(import.meta.url)("../.local/supabase-validation/node_modules/@electric-sql/pglite");
const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const db=new PGlite(),query=(sql,params)=>db.query(sql,params),id=()=>randomUUID();
try {
  await db.exec(read("tests/disposable-platform.sql"));
  for(const file of ["20261211000100_phase_01_foundation","20261212050100_provider_business"])
    await db.exec(read("supabase/migrations/"+file+".sql"));
  await db.exec(read("docs/migration-candidates/20261214090300_business_admin_directory.sql"));
  const admin=id(),owner=id(),outsider=id(),provider=id();
  await query("insert into auth.users(id,raw_user_meta_data) values ($1,'{}'),($2,'{}'),($3,'{}')",[admin,owner,outsider]);
  await query("update public.profiles set display_name='Demo Business' where id=$1",[owner]);
  await query("insert into lokal_private.admin_role_assignments(profile_id,role_id) select $1,id from lokal_private.admin_roles where code='super_admin'",[admin]);
  await query("insert into public.providers(id,owner_id,kind) values ($1,$2,'business')",[provider,owner]);
  await query("insert into public.businesses(provider_id,name) values ($1,'Lokal Electrical')",[provider]);
  await query("insert into public.business_memberships(provider_id,profile_id,staff_role) values ($1,$2,'staff')",[provider,outsider]);
  await query("insert into public.business_branches(provider_id,name,approved) values ($1,'HQ',true),($1,'North',false)",[provider]);
  const login=async(user,aal=2)=>{await db.exec("reset role; set role authenticated");await query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,aal:"aal"+aal})]);};
  await db.exec("set role anon");
  await assert.rejects(query("select * from public.admin_business_directory()"),e=>e.code==="42501");
  await login(admin,1);
  await assert.rejects(query("select * from public.admin_business_directory()"),e=>e.code==="42501");
  await login(outsider);
  await assert.rejects(query("select * from public.admin_business_directory()"),e=>e.code==="42501");
  await assert.rejects(query("select public.set_business_operating_status($1,'open')",[provider]),e=>e.code==="42501");
  await login(admin);
  let result=await query("select * from public.admin_business_directory(null,100,null,null)");
  assert.equal(result.rows.length,1);
  assert.equal(result.rows[0].staff_count,1);
  assert.equal(result.rows[0].approved_branches,1);
  assert.equal(result.rows[0].pending_branches,1);
  await assert.rejects(query("select public.set_business_operating_status($1,'invalid')",[provider]),e=>e.code==="23514");
  await query("select public.set_business_operating_status($1,'paused')",[provider]);
  result=await query("select operating_status from public.businesses where provider_id=$1",[provider]);
  assert.equal(result.rows[0].operating_status,"paused");
  await db.exec("reset role");
  const audit=await query("select count(*)::int as count from lokal_private.audit_events where entity='businesses' and operation='UPDATE'");
  assert.equal(audit.rows[0].count,1);
  console.log("PASS ADM-04 AAL2 permission boundaries, aggregated business data, guarded state mutation and audit");
} finally { await db.close(); }
