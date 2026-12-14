// Disposable checks for existing Phase 01 customer RLS and account status RPC.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";

const {PGlite}=createRequire(import.meta.url)("../.local/supabase-validation/node_modules/@electric-sql/pglite");
const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const db=new PGlite(),query=(sql,params)=>db.query(sql,params),id=()=>randomUUID();
try {
  await db.exec(read("tests/disposable-platform.sql"));
  await db.exec(read("supabase/migrations/20261211000100_phase_01_foundation.sql"));
  const admin=id(),customer=id(),other=id();
  await query(`insert into auth.users(id,raw_user_meta_data) values
    ($1,'{"display_name":"Admin"}'),($2,'{"display_name":"Customer"}'),($3,'{"display_name":"Other"}')`,[admin,customer,other]);
  await query("insert into lokal_private.admin_role_assignments(profile_id,role_id) select $1,id from lokal_private.admin_roles where code='super_admin'",[admin]);
  const login=async(user,aal=2)=>{await db.exec("reset role; set role authenticated");await query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,aal:"aal"+aal})]);};
  await db.exec("set role anon");
  await assert.rejects(query("select * from public.customers"),e=>e.code==="42501");
  await login(other);
  let result=await query("select id from public.customers");
  assert.deepEqual(result.rows.map(row=>row.id),[other]);
  await login(admin,1);
  result=await query("select id from public.customers");
  assert.deepEqual(result.rows.map(row=>row.id),[admin]);
  await login(admin);
  result=await query("select c.id,p.display_name,p.status from public.customers c join public.profiles p on p.id=c.id");
  assert.equal(result.rows.length,3);
  await query("select public.set_account_status($1,'suspended')",[customer]);
  result=await query("select status from public.profiles where id=$1",[customer]);
  assert.equal(result.rows[0].status,"suspended");
  await query("select public.set_account_status($1,'closed')",[customer]);
  await assert.rejects(query("select public.set_account_status($1,'active')",[customer]),e=>e.code==="22023");
  await assert.rejects(query("select public.set_account_status($1,'suspended')",[admin]),e=>e.code==="42501");
  await db.exec("reset role");
  const audit=await query("select count(*)::int as count from lokal_private.audit_events where entity='profiles' and operation='UPDATE'");
  assert.equal(audit.rows[0].count,2);
  console.log("PASS ADM-02 AAL2 customer read, account mutation, closed-state guards and audit");
} finally { await db.close(); }
