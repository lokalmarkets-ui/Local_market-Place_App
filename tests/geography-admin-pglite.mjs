// Disposable checks for ADM-09's transactional geography RPCs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";

const {PGlite}=createRequire(import.meta.url)("../.local/supabase-validation/node_modules/@electric-sql/pglite");
const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const db=new PGlite(),query=(sql,params)=>db.query(sql,params),id=()=>randomUUID();
const value=async(sql,params)=>Object.values((await query(sql,params)).rows[0])[0];
try {
  await db.exec(read("tests/disposable-platform.sql"));
  for(const file of ["20261211000100_phase_01_foundation","20261212050100_provider_business","20261212050200_verification","20261212080100_catalog_foundation","20261212080200_provider_catalog"])
    await db.exec(read("supabase/migrations/"+file+".sql"));
  await db.exec(read("docs/migration-candidates/20261214090100_geography_foundation.sql"));
  const admin=id(),reviewer=id();
  await query("insert into auth.users(id) values ($1),($2)",[admin,reviewer]);
  await query("insert into lokal_private.admin_role_assignments(profile_id,role_id) select $1,id from lokal_private.admin_roles where code='super_admin'",[admin]);
  await query("insert into lokal_private.admin_role_assignments(profile_id,role_id) select $1,id from lokal_private.admin_roles where code='verification_admin'",[reviewer]);
  const login=async(user,aal=2)=>{await db.exec("reset role; set role authenticated");await query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,aal:"aal"+aal})]);};
  await db.exec("set role anon");
  await assert.rejects(query("select * from public.admin_geography_tree()"),e=>e.code==="42501");
  await login(reviewer);
  await assert.rejects(query("select * from public.admin_geography_tree()"),e=>e.code==="42501");
  await login(admin,1);
  await assert.rejects(query("select * from public.admin_geography_tree()"),e=>e.code==="42501");
  await assert.rejects(query("select public.save_admin_geography('City',null,null,'Gujarat','Ahmedabad',true,'Live',false)"),e=>e.code==="42501");
  await login(admin);
  const city=await value("select public.save_admin_geography('City',null,null,'Gujarat','Ahmedabad',true,'Live',false)");
  const zone=await value("select public.save_admin_geography('Service Zone',null,$1,null,'West',true,'Live',false)",[city]);
  const locality=await value("select public.save_admin_geography('Locality',null,$1,null,'Navrangpura',true,'Live',false)",[zone]);
  const pin=await value("select public.save_admin_geography('Pincode',null,$1,null,'380009',true,'Live',false)",[locality]);
  let tree=await query("select * from public.admin_geography_tree()");
  assert.equal(tree.rows.length,4);
  assert.ok(tree.rows.some(row=>row.place_id===pin&&row.level==="Pincode"));
  await assert.rejects(query("select public.save_admin_geography('Pincode',null,$1,null,'012345',true,'Live',false)",[locality]),e=>e.code==="23514");
  await query("select public.save_admin_geography('Pincode',$1,$2,null,'380009',false,'Disabled',false)",[pin,locality]);
  let state=await query("select active,availability from public.locality_pincodes where id=$1",[pin]);
  assert.equal(state.rows[0].active,false);
  assert.equal(state.rows[0].availability,"Disabled");
  await query("select public.save_admin_geography('City',$1,null,'ignored','Ahmedabad',true,'Live',true)",[city]);
  state=await query("select active,availability,archived_at from public.cities where id=$1",[city]);
  assert.equal(state.rows[0].active,false);
  assert.equal(state.rows[0].availability,"Disabled");
  assert.ok(state.rows[0].archived_at);
  await assert.rejects(query("select public.save_admin_geography('Service Zone',null,$1,null,'Blocked',false,'Disabled',false)",[city]),e=>e.code==="23514");
  await db.exec("reset role");
  const audit=await query("select count(*)::int as count from lokal_private.audit_events where entity in ('cities','service_zones','localities','pincodes','locality_pincodes')");
  assert.equal(audit.rows[0].count,7);
  console.log("PASS ADM-09 AAL2/permission boundaries, transactional hierarchy CRUD, pincode validation, archive guard and audit");
} finally { await db.close(); }
