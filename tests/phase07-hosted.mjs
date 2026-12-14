import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

// Keep fixture writes away from the original development project.
const originalProject = "upzkgzhhumieymhxsaeo";
const isolatedProject = "xohrzvjhtqdxfqvdzomx";
const testProject = process.env.LOKAL_TEST_SUPABASE_PROJECT_REF;
const phaseSeven = process.env.LOKAL_TEST_PHASE === "07";
if (phaseSeven && testProject !== isolatedProject) throw new Error("Isolated Phase 07 target required");
if (testProject !== undefined && (testProject === originalProject || testProject !== isolatedProject)) {
  throw new Error("Specify an approved, separate Supabase test project reference");
}
const testUrl = testProject ? `https://${testProject}.supabase.co` : "http://127.0.0.1:54321";
const bucket = "provider-kyc";
const secretKey = process.env.LOKAL_TEST_SUPABASE_SECRET_KEY;
const publicKey = process.env.LOKAL_TEST_SUPABASE_PUBLISHABLE_KEY;
const cli = fileURLToPath(new URL("../node_modules/supabase/dist/supabase.js", import.meta.url));
const profile = fileURLToPath(new URL("../docs/lokal-market.json", import.meta.url));

function cloudCli(args) {
  try {
    return JSON.parse(execFileSync(process.execPath, [cli, ...args, "--profile", profile, "--output-format", "json"], {
      env: {...process.env, SUPABASE_HOME:join(homedir(),".supabase-lokal-market"), DO_NOT_TRACK:"1"},
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }));
  } catch {
    throw new Error(`Supabase CLI failed during ${args.slice(0, 2).join(" ")} on the isolated test project`);
  }
}

function testDatabase(sql, mode) {
  assert.ok(testProject === isolatedProject && testProject !== originalProject);
  return cloudCli(["db", "query", sql, `--remote=${testProject}`, mode]);
}

function sqlId(id) {
  assert.match(id, /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i);
  return `'${id}'`;
}

function totpCode(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...secret.replace(/=+$/, "").toUpperCase()]
    .map((character) => alphabet.indexOf(character).toString(2).padStart(5, "0"))
    .join("");
  const key = Buffer.from((bits.match(/[01]{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", key).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

import {verifyOwnership} from "./phase05-hosted-contract.mjs";
import {execFile} from "node:child_process";
import {promisify} from "node:util";

const run=promisify(execFile);
const read=sql=>testDatabase(sql,"--read-only").rows[0];
const write=sql=>testDatabase(sql,"--yes");
const operator=async sql=>{
  assert.equal(testProject,isolatedProject);
  try{
    await run(process.execPath,[cli,"db","query",sql,"--remote="+isolatedProject,"--yes","--profile",profile,"--output-format","json"],
      {env:{...process.env,SUPABASE_HOME:join(homedir(),".supabase-lokal-market"),DO_NOT_TRACK:"1"}});
    return "ok";
  }catch(e){return /23505|duplicate key|open_verification/i.test(String(e.stderr)+String(e.stdout))?"duplicate":"error"}
};
function ok(result){
  if(result.error) throw Error("Request failed "+(result.error.code??result.error.statusCode??result.error.status));
  return result.data;
}
const fail=result=>assert.ok(result.error,"expected denial");
const race=async(...operations)=>{
 const results=await Promise.all(operations);
 assert.equal(results.filter(r=>!r.error).length,1);
 assert.ok(results.some(r=>["P0001","23505","42501"].includes(r.error?.code)));
 return results.find(r=>!r.error).data;
};
const client=key=>createClient(testUrl,key,{auth:{persistSession:false,autoRefreshToken:false}});
const clients=[],objects=new Set();
const q=sqlId;
const [worker,professional,a,b,personal,business,doc,trade,branch]=Array.from({length:9},()=>randomUUID());
const request=(api,id,action,version=null,note=null)=>api.rpc("review_case",{case_id:id,action,version,note});
const reserve=(api,document)=>api.rpc("reserve_document",{document});
const preview=(api,id,version)=>api.rpc("authorize_preview",{case_id:id,version});
const allowedUpload=(api,version)=>api.rpc("may_upload",{version});
const list=async(api,table)=>ok(await api.from(table).select("*"));
const makePath=version=>{
 assert.match(version,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
 return "versions/"+version+"/masked";
};
test("Phase 07 isolated security",async t=>{
 assert.ok(phaseSeven&&testProject===isolatedProject&&process.env.LOKAL_TEST_APPROVED_REF===isolatedProject&&!process.env.SUPABASE_ACCESS_TOKEN);
 const p=cloudCli(["projects","list"]).projects.find(x=>x.ref===isolatedProject);
 assert.ok(p?.organization_id==="cwxttbzcxviumucuyrjy"&&p.region==="ap-southeast-1"&&p.status==="ACTIVE_HEALTHY"&&p.name==="Lokal-Market-Testing");
 const state=read(`select (select count(*) from auth.users) users,(select count(*) from storage.objects) objects,
 (select count(*) from public.providers) providers,(select count(*) from pg_tables where schemaname in ('public','lokal_private') and rowsecurity) secured,
 (select string_agg(version,',' order by version) from supabase_migrations.schema_migrations) ledger`);
 assert.deepEqual(state,{users:0,objects:0,providers:0,secured:18,ledger:"20261211000100,20261212050100,20261212050200"});
 const service=client(secretKey),anonymous=client(publicKey),storage=service.storage.from(bucket);
 const meta=ok(await service.storage.getBucket(bucket));
 assert.ok(meta.public===false&&Number(meta.file_size_limit)===1048576);
 assert.deepEqual(meta.allowed_mime_types,["image/png"]);
 console.log("PASS target and private bucket");
 let seeded=false;
 t.after(async()=>{
   const errors=[];
   if(objects.size&&(await storage.remove([...objects])).error)errors.push("objects");
   const ids=clients.map(c=>q(c.id)).join(",");
   if(ids){
     try{
       write(`delete from lokal_private.admin_role_assignments where profile_id in (${ids});
       delete from public.business_memberships where provider_id in (${q(a)},${q(b)}) and profile_id in (${ids});
       delete from public.business_branches where id=${q(branch)};
       delete from public.businesses x where provider_id in (${q(a)},${q(b)}) and not exists(select from lokal_private.verification_requests where provider_id=x.provider_id);
       delete from public.individual_profiles x where provider_id in (${q(worker)},${q(professional)}) and not exists(select from lokal_private.verification_requests where provider_id=x.provider_id);
       delete from public.providers x where id in (${[a,b,worker,professional].map(q).join(",")}) and not exists(select from lokal_private.verification_requests where provider_id=x.id);
       update public.profiles set status='suspended' where id in (${ids})`);
     }catch{errors.push("operator cleanup")}
   }
   let retained=0;
   for(const c of clients){
     const session=(await c.api.auth.getSession()).data.session;
     if(session)await service.auth.admin.signOut(session.access_token,"global");
     if(c.factor)await service.auth.admin.mfa.deleteFactor({userId:c.id,id:c.factor});
     const banned=await service.auth.admin.updateUserById(c.id,{ban_duration:"876000h"});
     const deletion=await service.auth.admin.deleteUser(c.id);
     if(deletion.error){
       retained++;
       if(banned.error||!seeded)errors.push("identity");
       console.log("CHECK retained identity",deletion.error.code);
     }
   }
   console.log("CHECK cleanup",clients.length,"created",retained,"retained",errors.join(","));
   assert.equal(errors.length,0);
 });
 async function signup(mfa=false){
   const api=client(publicKey),credentials={email:"lm07-"+randomUUID()+"@example.com",password:randomUUID()+"aA1!"};
   const link=ok(await service.auth.admin.generateLink({type:"signup",...credentials}));
   const user={api,id:link.user.id,credentials};
   clients.push(user);
   ok(await api.auth.verifyOtp({type:"signup",token_hash:link.properties.hashed_token}));
   if(mfa){
    const factor=ok(await api.auth.mfa.enroll({factorType:"totp"}));
    user.factor=factor.id;
    ok(await api.auth.mfa.challengeAndVerify({factorId:factor.id,code:totpCode(factor.totp.secret)}));
    assert.equal(ok(await api.auth.mfa.getAuthenticatorAssuranceLevel()).currentLevel,"aal2");
   }
   return user;
 }
 const owner=await signup(),other=await signup(),member=await signup(),root=await signup(true),review=await signup(true);
 const [u,o,m,s,r]=clients.map(c=>c.api);
 const aal1=client(publicKey);
 ok(await aal1.auth.signInWithPassword(review.credentials));
 assert.equal(ok(await aal1.auth.mfa.getAuthenticatorAssuranceLevel()).currentLevel,"aal1");
 write(`select lokal_private.bootstrap_super_admin(${q(root.id)})`);
 const role=assigned=>s.rpc("set_admin_role",{target_profile_id:review.id,target_role_code:"verification_admin",assigned});
 ok(await role(true));
 assert.equal(ok(await s.rpc("can_access_super_admin")),true);
 fail(await u.rpc("set_admin_role",{target_profile_id:owner.id,target_role_code:"super_admin",assigned:true}));
 fail(await r.rpc("set_admin_role",{target_profile_id:member.id,target_role_code:"support_admin",assigned:true}));
 console.log("PASS verified bootstrap AAL2 restricted role no escalation");
 const membership=`insert into public.business_memberships(provider_id,profile_id,staff_role) values(${q(a)},${q(member.id)},'manager')`;
 write(`insert into public.providers(id,owner_id,kind) values
 (${q(worker)},${q(owner.id)},'worker'),(${q(professional)},${q(other.id)},'professional'),
 (${q(a)},${q(owner.id)},'business'),(${q(b)},${q(other.id)},'business');
 insert into public.individual_profiles values(${q(worker)},'worker',10),(${q(professional)},'professional',22);
 update public.providers set onboarding=100 where id in (${q(worker)},${q(professional)});
 insert into public.businesses(provider_id,name) values(${q(a)},'Demo A'),(${q(b)},'Demo B');
 insert into public.business_branches(id,provider_id,name) values(${q(branch)},${q(a)},'Synthetic');
 ${membership}`);
 seeded=true;
 assert.equal(ok(await u.from("profiles").update({display_name:"Demo worker"}).eq("id",owner.id).select("id")).length,1);
 assert.deepEqual((await list(u,"individual_profiles")).map(x=>x.provider_id),[worker]);
 assert.equal((await list(o,"providers")).find(x=>x.id===professional).onboarding,100);
 fail(await u.from("providers").update({visible:true}).eq("id",professional));
 fail(await u.from("providers").update({owner_id:other.id}).eq("id",a));
 fail(await u.rpc("set_provider_visibility",{subject:worker,desired:true}));
 ok(await s.rpc("set_provider_visibility",{subject:worker,desired:true}));
 assert.ok((await list(u,"providers")).find(x=>x.id===worker).visible);
 ok(await s.rpc("set_provider_visibility",{subject:worker,desired:false}));
 const status=(id,new_status)=>s.rpc("set_account_status",{target_profile_id:id,new_status});
 ok(await status(owner.id,"suspended"));
 assert.equal((await list(u,"providers")).length,0);
 ok(await status(owner.id,"active"));
 console.log("PASS provider ownership onboarding profile updates suspension visibility");
 for(const api of [u,m]){
   assert.deepEqual((await list(api,"businesses")).map(x=>x.provider_id),[a]);
   assert.equal((await list(api,"business_branches")).length,1);
 }
 assert.equal((await list(o,"business_branches")).length,0);
 fail(await m.from("business_memberships").update({staff_role:"manager"}).eq("profile_id",member.id));
 fail(await m.from("business_memberships").insert({provider_id:b,profile_id:member.id,staff_role:"manager"}));
 ok(await status(member.id,"suspended"));
 assert.equal((await list(m,"businesses")).length,0);
 ok(await status(member.id,"active"));
 console.log("PASS business scope branches membership escalation suspension");

 const insertCase=id=>`insert into lokal_private.verification_requests(id,provider_id,reviewer_id)
 values(${q(id)},${q(worker)},${q(review.id)}) on conflict do nothing returning id`;
 const duplicates=await Promise.all([operator(insertCase(personal)),operator(insertCase(randomUUID()))]);
 assert.deepEqual(duplicates,["ok","ok"]);
 const picked=read(`select count(*) n,min(id::text) chosen from lokal_private.verification_requests where provider_id=${q(worker)}`);
 assert.equal(picked.n,1);
 const person=picked.chosen;
 console.log("PASS concurrent duplicate requests one open case");
 write(`insert into lokal_private.verification_requests(id,provider_id,reviewer_id) values(${q(business)},${q(a)},${q(review.id)});
 insert into lokal_private.verification_documents(id,request_id,requirement) values
 (${q(doc)},${q(person)},'demo_worker'),(${q(trade)},${q(business)},'demo_business')`);
 fail(await reserve(o,doc));fail(await reserve(o,trade));
 fail(await request(u,person,"approve"));
 fail(await request(s,person,"start"));
 fail(await request(aal1,person,"start"));
 const png=await sharp(Buffer.from('<svg width="480" height="170" xmlns="http://www.w3.org/2000/svg"><rect width="480" height="170" fill="white"/><text x="20" y="85" font-size="27" fill="red">SYNTHETIC DEMO ONLY</text></svg>')).png().toBuffer();
 const options={contentType:"image/png",cacheControl:"0"};
 async function upload(api,version){
  const key=makePath(version);
  assert.equal(ok(await allowedUpload(api,version)),true);
  assert.equal(ok(await allowedUpload(o,version)),false);
  objects.add(key);
  ok(await storage.upload(key,png,options));
 }
 const scan=(...versions)=>write("insert into lokal_private.clean_versions(version_id) values "+versions.map(v=>"("+q(v)+")").join(","));
 const v=await race(reserve(u,doc),reserve(u,doc));
 const vb=ok(await reserve(m,trade));
 console.log("PASS concurrent document reservations and manager submission");
 await upload(u,v);
 await upload(m,vb);
 const [removal,access]=await Promise.all([operator(`delete from public.business_memberships where profile_id=${q(member.id)} and provider_id=${q(a)}`),allowedUpload(m,vb)]);
 assert.equal(removal,"ok");ok(access);
 assert.equal(ok(await allowedUpload(m,vb)),false);
 assert.equal((await list(m,"businesses")).length,0);
 write(membership.replace("'manager'","'staff'"));
 assert.equal((await list(m,"business_branches")).length,1);
 assert.equal(ok(await allowedUpload(m,vb)),false);
 console.log("PASS concurrent membership removal and staff restrictions");
 assert.throws(()=>makePath("../"+v));
 for(const api of [anonymous,u,o,m]){
  const userStorage=api.storage.from(bucket);
  const forbidden="versions/"+randomUUID()+"/masked";
  objects.add(forbidden);
  fail(await userStorage.upload(forbidden,png,options));
  const attempt=await userStorage.remove([makePath(v)]);
  assert.ok(attempt.error||attempt.data.length===0);
 }
 ok(await storage.download(makePath(v)));
 for(const api of [u,r]){
  const table=()=>api.schema("lokal_private").from("clean_versions");
  fail(await table().insert({version_id:v}));
  fail(await api.schema("lokal_private").from("verification_requests").update({status:"approved"}).eq("id",person));
 }
 ok(await request(r,person,"start"));ok(await request(r,business,"start"));
 assert.equal(ok(await preview(r,person,v)),false);
 fail(await request(r,person,"approved",v));
 const assign=(id,target)=>write(`update lokal_private.verification_requests set reviewer_id=${q(target)} where id=${q(id)}`);
 assign(person,root.id);
 fail(await request(s,person,"approve"));
 fail(await request(s,person,"approved",v));
 assign(person,review.id);
 console.log("PASS private object denial and unscanned version gates");
 scan(v,vb);
 fail(await r.schema("lokal_private").from("clean_versions").delete().eq("version_id",v));
 await verifyOwnership({approvedRef:isolatedProject,clients:{anonymous,owner:u,outsider:o,staff:m,aal1,unassigned:s,reviewer:r},
 personal:{request:person,version:v,document:doc,serverKey:makePath(v)},
 business:{request:business,version:vb,document:trade,serverKey:makePath(vb)}});
 console.log("PASS private cross-case ownership clean fixtures AAL1 and assignment restrictions");
 const sign=async(api,id,version)=>{
   if(!ok(await preview(api,id,version)))return null;
   const url=new URL(ok(await storage.createSignedUrl(makePath(version),30)).signedUrl);
   assert.ok(url.origin===testUrl);
   return url;
 };
 assert.ok(!await sign(aal1,person,v));
 const signed=await sign(r,person,v);
 const fetchPrivate=url=>fetch(url,{cache:"no-store",redirect:"error"});
 const invalid=new URL(signed);
 invalid.searchParams.set("token","invalid-test");
 assert.ok([400,401,403].includes((await fetchPrivate(invalid)).status));
 const response=await fetchPrivate(signed);
 assert.ok(response.ok&&Buffer.from(await response.arrayBuffer()).equals(png));
 ok(await service.rpc("record_kyc_access",{actor:review.id,document_version:v,purpose:"verification",decision:"delivered"}));
 const expiration=Date.now()+34000;
 ok(await role(false));
 assert.ok(!await sign(r,person,v));
 fail(await request(r,person,"approved",v));
 ok(await role(true));
 const suspendReviewer=state=>write(`update public.profiles set status='${state}' where id=${q(review.id)}`);
 suspendReviewer("suspended");
 assert.ok(!await sign(r,business,vb));
 fail(await request(r,business,"approved",vb));
 suspendReviewer("active");
 assert.ok(ok(await preview(r,person,v)));
 await new Promise(resolve=>setTimeout(resolve,Math.max(0,expiration-Date.now())));
 signed.searchParams.set("cacheBust",randomUUID());
 assert.ok([400,401,403].includes((await fetchPrivate(signed)).status));
 console.log("PASS gated signed preview tamper expiry revocation suspension restoration");
 fail(await request(r,person,"rejected",v));
 fail(await request(r,person,"reject",null,"demo"));
 fail(await request(r,person,"approve"));
 ok(await request(r,person,"rejected",v,"Demo replacement"));
 ok(await request(r,business,"resubmission",vb,"Demo resubmit"));
 const [replacement,invalidApproval]=await Promise.all([reserve(u,doc),request(r,person,"approve")]);
 const v2=ok(replacement);fail(invalidApproval);
 const vb2=ok(await reserve(u,trade));
 await upload(u,v2);await upload(u,vb2);
 assign(person,root.id);
 ok(await request(s,person,"start"));
 const [badReplace,early]=await Promise.all([reserve(u,doc),request(s,person,"approve")]);
 fail(badReplace);fail(early);
 fail(await request(s,person,"approved",v2));
 assert.equal(ok(await preview(s,person,v)),false);
 scan(v2,vb2);
 fail(await request(s,person,"approved",v));
 fail(await request(s,person,"approve"));
 await race(request(s,person,"approved",v2),request(s,person,"approved",v2));
 await race(request(s,person,"approve"),reserve(u,doc));
 fail(await request(s,person,"start"));
 console.log("PASS version replacement and competing submissions reviews and final approval");
 ok(await request(r,business,"start"));
 ok(await request(r,business,"approved",vb2));
 fail(await request(r,business,"approve"));
 assign(business,root.id);
 fail(await request(s,business,"reject"));
 await race(request(s,business,"reject",null,"Demo terminal reason"),request(s,business,"approve"));
 const terminal=read(`select status from lokal_private.verification_requests where id=${q(business)}`).status;
 assert.ok(["approved","rejected"].includes(terminal));
 console.log("PASS competing final decisions",terminal);
 if(terminal==="approved"){
  const another=randomUUID();
  write(`insert into lokal_private.verification_requests(id,provider_id,reviewer_id) values(${q(another)},${q(a)},${q(root.id)})`);
  ok(await request(s,another,"start"));
  ok(await request(s,another,"reject",null,"Demo terminal reason"));
 }
 for(const table of ["audit_events","document_reviews","verification_history"]){
  const field=table==="document_reviews"?"version_id":"id";
  const val=field==="version_id"?v:randomUUID();
  const resource=()=>s.schema("lokal_private").from(table);
  fail(await resource().delete().eq(field,val));
  fail(await resource().update({[field]:val}).eq(field,val));
 }
 const evidence=read(`select (select count(*) from lokal_private.document_reviews where version_id in (${[v,vb,v2,vb2].map(q).join(",")})) reviews,
 (select count(*) from lokal_private.verification_history where request_id=${q(business)} and status in ('approved','rejected') and remark is null) terminal,
 (select status from lokal_private.verification_requests where id=${q(person)}) worker,
 (select count(*) from lokal_private.audit_events where entity='kyc_access' and new_value->>'version_id'=${q(v)} and new_value->>'decision'='delivered') delivered`);
 assert.deepEqual(evidence,{reviews:4,terminal:1,worker:"approved",delivered:1});
 ok(await role(false));
 console.log("PASS preserved version decisions terminal state and audit protection");
});
