// Disposable security and aggregate checks for the ADM-01 overview RPC.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";

const {PGlite}=createRequire(import.meta.url)("../.local/supabase-validation/node_modules/@electric-sql/pglite");
const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const db=new PGlite(),query=(sql,params)=>db.query(sql,params),id=()=>randomUUID();
try {
  await db.exec(read("tests/disposable-platform.sql"));
  for(const file of ["20261211000100_phase_01_foundation","20261212050100_provider_business","20261212050200_verification"])
    await db.exec(read("supabase/migrations/"+file+".sql"));
  await db.exec(read("docs/migration-candidates/20261214090400_admin_overview_metrics.sql"));
  const admin=id(),outsider=id(),owners=[id(),id(),id()];
  await query("insert into auth.users(id,raw_user_meta_data) values ($1,'{}'),($2,'{}'),($3,'{}'),($4,'{}'),($5,'{}')",[admin,outsider,...owners]);
  await query("insert into lokal_private.admin_role_assignments(profile_id,role_id) select $1,id from lokal_private.admin_roles where code='super_admin'",[admin]);
  const providers=owners.map(()=>id());
  await query("insert into public.providers(id,owner_id,kind) values ($1,$2,'worker'),($3,$4,'professional'),($5,$6,'business')",[providers[0],owners[0],providers[1],owners[1],providers[2],owners[2]]);
  await query("insert into public.businesses(provider_id,name) values ($1,'Demo Business')",[providers[2]]);
  const cases=[id(),id(),id()];
  await query("insert into lokal_private.verification_requests(id,provider_id,status) values ($1,$2,'pending'),($3,$4,'reviewing'),($5,$6,'resubmission')",[cases[0],providers[0],cases[1],providers[1],cases[2],providers[2]]);
  const login=async(user,aal=2)=>{await db.exec("reset role; set role authenticated");await query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,aal:"aal"+aal})]);};
  await db.exec("set role anon");
  await assert.rejects(query("select * from public.admin_overview_metrics()"),e=>e.code==="42501");
  await login(outsider);
  await assert.rejects(query("select * from public.admin_overview_metrics()"),e=>e.code==="42501");
  await login(admin,1);
  await assert.rejects(query("select * from public.admin_overview_metrics()"),e=>e.code==="42501");
  await login(admin);
  const result=await query("select * from public.admin_overview_metrics()");
  assert.equal(result.rows.length,1);
  assert.equal(result.rows[0].customer_count,5);
  assert.equal(result.rows[0].individual_provider_count,2);
  assert.equal(result.rows[0].business_count,1);
  assert.equal(result.rows[0].verification_pending_count,2);
  assert.equal(result.rows[0].verification_reviewing_count,1);
  assert.equal(result.rows[0].verification_resubmission_count,1);
  console.log("PASS ADM-01 AAL2 Super Admin authorization and identity/provider/verification aggregates");
} finally { await db.close(); }
