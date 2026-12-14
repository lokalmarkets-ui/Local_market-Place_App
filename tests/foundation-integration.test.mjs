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
const isolatedProject = "sevctykxyfeojtmcqska";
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

test("Supabase Auth provisioning, MFA, Data API scope, and private Storage", async (t) => {
  assert.ok(publicKey && secretKey, "Set publishable and secret keys for the test project");
  if (testProject) {
    assert.ok(!process.env.SUPABASE_ACCESS_TOKEN, "Remove ambient CLI token overrides from the test shell");
    assert.ok(process.env.LOKAL_TEST_APPROVED_REF === testProject,
      "Explicitly confirm the approved disposable target in LOKAL_TEST_APPROVED_REF");
    const { projects } = cloudCli(["projects", "list"]);
    assert.ok(projects.some(project => project.ref === testProject && project.name === "Lokal-Market-Testing"
      && project.organization_id === "cwxttbzcxviumucuyrjy" && project.region === "ap-southeast-1"
      && project.status === "ACTIVE_HEALTHY"),
      "Expected the approved healthy Singapore testing project in the Lokal Market organization");
    const ledger = phaseSeven
      ? "string_agg(version,',' order by version)='20261211000100,20261212050100,20261212050200'"
      : "count(*)=1 and min(version)='20261211000100'";
    const { rows } = testDatabase(`select
      pg_database_size(current_database())::int as bytes,
      (select count(*)::int from auth.users) as users,
      (select count(*)::int from storage.objects) as objects,
      not exists(select from storage.buckets where id<>'provider-kyc' or public) as safe_buckets,
      (select count(*)=2 from pg_policies where schemaname='storage' and permissive='RESTRICTIVE'
        and policyname in ('restrict_direct_kyc_bucket_access','restrict_direct_kyc_object_access')) as protected,
      (select ${ledger} from supabase_migrations.schema_migrations) as foundation`, "--read-only");
    console.log("CHECK database bytes",rows[0].bytes);
    assert.ok(rows?.length===1 && rows[0].bytes<500000000 && rows[0].users===0 && rows[0].objects===0 && rows[0].safe_buckets
      && rows[0].protected && rows[0].foundation,
      "Expected empty fixtures, restrictive KYC policies and exact approved ledger");
  }
  const client = (key) => createClient(testUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const service = client(secretKey);
  const buckets = await service.storage.listBuckets();
  assert.ok(!buckets.error && buckets.data, "Storage inventory failed");
  const limit=1024*1024;
  if (!buckets.data.some(b=>b.id===bucket)) {
    assert.ok(!phaseSeven,"Phase 07 requires an existing private bucket");
    assert.ok(!testProject || process.env.LOKAL_TEST_PROVISION_PRIVATE_KYC === "true",
      "Separate private bucket provisioning approval is required");
    const result = await service.storage.createBucket(bucket,{public:false,fileSizeLimit:limit,allowedMimeTypes:["image/png"]});
    assert.ok(!result.error,"Private bucket provisioning failed");
  }
  const checkedBucket=await service.storage.getBucket(bucket);
  assert.ok(!checkedBucket.error && checkedBucket.data?.public===false,"KYC must remain private");
  assert.equal(Number(checkedBucket.data.file_size_limit),limit);
  assert.deepEqual(checkedBucket.data.allowed_mime_types,["image/png"]);
  console.log("PASS private bucket PNG 1 MiB");
  const anonymous = client(publicKey);
  const customer = client(publicKey);
  const otherCustomer = client(publicKey);
  const objectPath = `foundation-test/${randomUUID()}.png`;
  assert.match(objectPath,/^foundation-test\/[a-f0-9-]{36}\.png$/);
  const userIds = [];
  t.after(async () => {
    const failures = [];
    {
      const { error } = await service.storage.from(bucket).remove([objectPath,"mime-"+objectPath,"size-"+objectPath,"deny-"+objectPath]);
      if (error) failures.push(error);
    }
    for (const id of userIds) {
      const { error } = await service.auth.admin.deleteUser(id);
      if (error) failures.push(error);
    }
    // Preserve audit evidence. Only synthetic users and the test object are removed.
    assert.equal(failures.length, 0, "Synthetic test cleanup failed");
    console.log("PASS cleanup via Storage and Auth APIs",userIds.length);
  });

  async function signUp(api) {
    const credentials = { email: `foundation-${randomUUID()}@example.com`, password: randomUUID()+"aA1!" };
    if (testProject) {
      if(!phaseSeven && !userIds.length){
        const attempt=await api.auth.signUp(credentials);
        if(attempt.data.user) userIds.push(attempt.data.user.id);
        console.log("BLOCKED inbox verification",attempt.error?.code??"no synthetic inbox",attempt.error?.status);
        if(attempt.data.user){
          assert.ok(!attempt.data.session);
          assert.ifError((await service.auth.admin.deleteUser(attempt.data.user.id)).error);
          userIds.pop();
        }
      }
      // Generated verification is distinct from email delivery.
      const signup = await service.auth.admin.generateLink({
        type:"signup", ...credentials, options:{data:{role:"super_admin",display_name:"Untrusted"}},
      });
      assert.ok(!signup.error && signup.data.user, "Synthetic signup generation failed "+signup.error?.code);
      const id = signup.data.user.id;
      userIds.push(id);
      assert.ok(!signup.data.user.email_confirmed_at, "Enable email confirmation on the disposable target");
      const before = await api.auth.signInWithPassword(credentials);
      console.log("CHECK unconfirmed login",before.error?.code);
      assert.ok(before.error?.code==="email_not_confirmed" && !before.data.session, "Unconfirmed login must be denied");
      const confirmed = await api.auth.verifyOtp({type:"signup", token_hash:signup.data.properties.hashed_token});
      assert.ok(!confirmed.error && confirmed.data.user?.id===id && confirmed.data.user.email_confirmed_at
        && confirmed.data.session, "Email verification did not establish the expected session");
      return {id,credentials};
    }
    const { data, error } = await api.auth.signUp({
      ...credentials,
      options: { data: { role: "super_admin", display_name: "Untrusted" } },
    });
    if (data.user) userIds.push(data.user.id);
    assert.ifError(error);
    assert.ok(data.session, "Enable immediate email signup on the isolated test project");
    return { id: data.user.id, credentials };
  }

  const { id: customerId, credentials } = await signUp(customer);
  const { id: otherId, credentials: otherCredentials } = await signUp(otherCustomer);
  const wrong=await client(publicKey).auth.signInWithPassword({...credentials,password:randomUUID()});
  assert.equal(wrong.error?.code,"invalid_credentials");
  console.log("PASS synthetic confirmation and invalid password");
  const profile = await customer.from("profiles").select("id,display_name,status").single();
  assert.ifError(profile.error);
  assert.deepEqual(profile.data, { id: customerId, display_name: "Customer", status: "active" });
  const directory = await customer.from("customers").select("id");
  assert.ifError(directory.error);
  assert.deepEqual(directory.data, [{ id: customerId }]);
  const crossRead = await customer.from("profiles").select("id").eq("id",otherId);
  assert.ifError(crossRead.error);
  assert.equal(crossRead.data.length,0);
  const crossWrite = await customer.from("profiles").update({display_name:"Forbidden"}).eq("id",otherId).select("id");
  assert.ifError(crossWrite.error);
  assert.equal(crossWrite.data.length,0);
  assert.ok((await anonymous.from("customers").select("id")).error);

  console.log("PASS profiles customers and cross-user isolation");
  const enrolled = await customer.auth.mfa.enroll({ factorType: "totp" });
  assert.ifError(enrolled.error);
  const invalid=await customer.auth.mfa.challengeAndVerify({factorId:enrolled.data.id,
    code:String((Number(totpCode(enrolled.data.totp.secret))+1)%1000000).padStart(6,"0")});
  assert.ok(invalid.error&&!invalid.data);
  console.log("PASS invalid TOTP rejected",invalid.error.code);
  const verified = await customer.auth.mfa.challengeAndVerify({
    factorId: enrolled.data.id,
    code: totpCode(enrolled.data.totp.secret),
  });
  assert.ifError(verified.error);
  const assurance = await customer.auth.mfa.getAuthenticatorAssuranceLevel();
  assert.ifError(assurance.error);
  assert.equal(assurance.data.currentLevel, "aal2");
  const adminAccess = await customer.rpc("can_access_super_admin");
  assert.ifError(adminAccess.error);
  assert.equal(adminAccess.data, false);
  const grant = await customer.rpc("set_admin_role", {
    target_profile_id: otherId, target_role_code: "operations_admin", assigned: true,
  });
  assert.equal(grant.error?.code, "42501");

  console.log("PASS TOTP AAL2 unprivileged role denial");
  const fileContents=await sharp(Buffer.from('<svg width="400" height="120" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="120" fill="white"/><text x="20" y="65" fill="red" font-size="24">DEMO - SYNTHETIC ONLY</text></svg>')).png().toBuffer();
  const png={contentType:"image/png",cacheControl:"0"};
  const storage=service.storage.from(bucket);
  const mime=await storage.upload("mime-"+objectPath,fileContents,{contentType:"text/plain"});
  const size=await storage.upload("size-"+objectPath,Buffer.concat([fileContents,Buffer.alloc(limit)]),png);
  console.log("CHECK MIME and size",mime.error?.statusCode,size.error?.statusCode);
  assert.ok(mime.error&&size.error);
  const upload = await storage.upload(objectPath,fileContents,png);
  assert.ifError(upload.error);
  for (const unprivileged of [anonymous, customer]) {
    assert.ok((await unprivileged.storage.from(bucket).download(objectPath)).error);
    assert.ok((await unprivileged.storage.from(bucket).createSignedUrl(objectPath, 30)).error);
    assert.ok((await unprivileged.storage.from(bucket).upload("deny-"+objectPath,fileContents,png)).error);
    const deletion=await unprivileged.storage.from(bucket).remove([objectPath]);
    assert.ok(deletion.error||deletion.data.length===0);
    assert.ok(!(await storage.download(objectPath)).error);
  }
  const publicUrl = anonymous.storage.from(bucket).getPublicUrl(objectPath).data.publicUrl;
  assert.equal((await fetch(publicUrl)).ok, false);
  if (testProject) {
    const customerSqlId = sqlId(customerId);
    const otherSqlId = sqlId(otherId);
    console.log("PASS private direct access upload deletion public URL");
    testDatabase(`select lokal_private.bootstrap_super_admin(${customerSqlId})`, "--yes");
    console.log("PASS bootstrap");

    const passwordOnly = client(publicKey);
    assert.ifError((await passwordOnly.auth.signInWithPassword(credentials)).error);
    const aal1 = await passwordOnly.auth.mfa.getAuthenticatorAssuranceLevel();
    assert.ifError(aal1.error);
    assert.equal(aal1.data.currentLevel, "aal1");
    const denied = await passwordOnly.rpc("can_access_super_admin");
    assert.ifError(denied.error);
    assert.equal(denied.data, false);
    assert.ok((await passwordOnly.storage.from(bucket).download(objectPath)).error);
    assert.equal((await passwordOnly.rpc("set_admin_role",{target_profile_id:otherId,target_role_code:"support_admin",assigned:true})).error?.code,"42501");
    const refreshed = await passwordOnly.auth.refreshSession();
    assert.ok(!refreshed.error && refreshed.data.user?.id===customerId && refreshed.data.session,
      "Session refresh failed");
    assert.ifError((await passwordOnly.auth.signOut({ scope: "local" })).error);
    assert.ok(!(await passwordOnly.auth.getSession()).data.session, "Logout left a local session");
    const afterLogout = await client(publicKey).auth.refreshSession({refresh_token:refreshed.data.session.refresh_token});
    assert.ok(afterLogout.error && !afterLogout.data.session, "Logged-out session refreshed");
    console.log("PASS AAL1 denial refresh logout reuse denial JWT seconds",refreshed.data.session.expires_in);

    const allowed = await customer.rpc("can_access_super_admin");
    assert.ifError(allowed.error);
    assert.equal(allowed.data, true);
    const staffDirectory = await customer.from("customers").select("id");
    assert.ifError(staffDirectory.error);
    assert.equal(staffDirectory.data.length,2);
    assert.ok((await customer.storage.from(bucket).download(objectPath)).error);
    // Only this known synthetic version and its assigned reviewer can exercise the signer.
    // No client-supplied path, no raw URL or credentials in assertions or logs.
    const version=randomUUID();
    async function preview(reviewer) {
      const identity=await reviewer.auth.getUser();
      assert.ok(!identity.error && identity.data.user);
      const actor=identity.data.user.id;
      async function log(decision) {
        const event=await service.rpc("record_kyc_access",{
          actor,document_version:version,purpose:"verification",decision,
        });
        assert.ok(!event.error,"Required document audit failed");
      }
      const access=await reviewer.rpc("can_access_super_admin");
      if(access.error || access.data!==true || actor!==customerId){
        await log("denied");
        return false;
      }
      await log("authorized");
      try {
        const signed=await service.storage.from(bucket).createSignedUrl(objectPath,30);
        assert.ok(!signed.error && signed.data?.signedUrl,"Synthetic signing failed");
        const url=new URL(signed.data.signedUrl);
        assert.ok(url.origin===testUrl && url.searchParams.has("token"),"Unexpected signer origin");
        const invalid=new URL(url);
        invalid.searchParams.set("token","invalid-demo-token");
        const read=target=>fetch(target,{redirect:"error",cache:"no-store"}).catch(()=>{throw new Error("Storage request failed");});
        assert.ok([400,401,403].includes((await read(invalid)).status),"Invalid token accepted");
        const response=await read(url);
        assert.ok(response.ok && Buffer.from(await response.arrayBuffer()).equals(fileContents),"Unexpected synthetic preview");
        console.log("PASS invalid signature rejected valid preview delivered");
        await log("delivered");
        await new Promise(resolve=>setTimeout(resolve,33000));
        url.searchParams.set("cacheBust",randomUUID());
        assert.ok([400,401,403].includes((await read(url)).status),"Expired token accepted");
        return true;
      } catch {
        await log("failed");
        throw new Error("Private preview or expiry verification failed");
      }
    }
    assert.equal(await preview(otherCustomer),false);
    assert.equal(await preview(customer),true);
    console.log("PASS expiry and synthetic reviewer gate");
    assert.equal((await customer.rpc("set_admin_role",{target_profile_id:customerId,target_role_code:"super_admin",assigned:true})).error?.code,"42501");
    for(const state of ["suspended","active"]){
      testDatabase(`update public.profiles set status='${state}' where id=${customerSqlId}`,"--yes");
      const gate=await customer.rpc("can_access_super_admin");
      assert.ifError(gate.error);
      assert.equal(gate.data,state==="active");
      if(state==="suspended"){
        const scoped=await customer.from("customers").select("id");
        assert.ifError(scoped.error);
        assert.equal(scoped.data.length,0);
      }
    }
    console.log("PASS suspended admin denial and restoration on existing JWT");

    for (const assigned of [true, false]) {
      const changed = await customer.rpc("set_admin_role", {
        target_profile_id: otherId, target_role_code: "support_admin", assigned,
      });
      assert.ifError(changed.error);
    }
    const previous=(await otherCustomer.auth.getSession()).data.session;
    assert.ok(previous,"Missing pre-suspension fixture session");
    const suspended = await customer.rpc("set_account_status", { target_profile_id: otherId, new_status: "suspended" });
    assert.ifError(suspended.error);
    // Existing valid JWT must lose application data access before Auth revocation.
    for(const table of ["profiles","customers"]){
      const prior=await otherCustomer.from(table).select("id");
      assert.ifError(prior.error);
      assert.equal(prior.data.length,0);
    }
    const blocked = await otherCustomer.from("profiles").update({display_name:"Blocked"}).eq("id",otherId).select("id");
    assert.ifError(blocked.error);
    assert.equal(blocked.data.length,0);
    const revokedSessions=await service.auth.admin.signOut(previous.access_token,"global");
    assert.ok(!revokedSessions.error,"Global logout failed");
    const ban=await service.auth.admin.updateUserById(otherId,{ban_duration:"1h"});
    assert.ok(!ban.error,"Synthetic Auth ban failed");
    const reuse=await client(publicKey).auth.refreshSession({refresh_token:previous.refresh_token});
    assert.ok(reuse.error && !reuse.data.session,"Suspended refresh token accepted");
    const retry=await client(publicKey).auth.signInWithPassword(otherCredentials);
    assert.ok(retry.error && !retry.data.session,"Banned identity could log in");
    console.log("PASS suspended customer denial global logout ban refresh rejection");
    assert.ifError((await service.auth.admin.updateUserById(otherId,{ban_duration:"none"})).error);
    assert.ifError((await customer.rpc("set_account_status",{target_profile_id:otherId,new_status:"active"})).error);
    assert.ifError((await otherCustomer.auth.signInWithPassword(otherCredentials)).error);
    assert.deepEqual((await otherCustomer.from("customers").select("id")).data,[{id:otherId}]);
    console.log("PASS customer restored");
    testDatabase(`delete from lokal_private.admin_role_assignments where profile_id=${customerSqlId}
      and role_id=(select id from lokal_private.admin_roles where code='super_admin')`, "--yes");
    const revoked = await customer.rpc("can_access_super_admin");
    assert.ifError(revoked.error);
    assert.equal(revoked.data,false);
    assert.equal(await preview(customer),false);
    const afterRevocation = await customer.from("customers").select("id");
    assert.ifError(afterRevocation.error);
    assert.deepEqual(afterRevocation.data,[{id:customerId}]);

    console.log("PASS existing admin JWT privilege revocation");
    for(const operation of ["update","delete"]){
      const audit=customer.schema("lokal_private").from("audit_events");
      const denied=await (operation==="update"?audit.update({operation:"DELETE"}):audit.delete()).eq("actor_id",customerId);
      assert.ok(["PGRST106","42501"].includes(denied.error?.code));
    }
    console.log("PASS audit update and delete denied");
    const { rows } = testDatabase(`select
      (select count(*)::int from lokal_private.audit_events where entity='kyc_access'
        and new_value->>'version_id'=${sqlId(version)} and new_value->>'decision'='denied') as denials,
      (select count(*)::int from lokal_private.audit_events where entity='kyc_access'
        and actor_id=${customerSqlId} and new_value->>'version_id'=${sqlId(version)}
        and new_value->>'decision' in ('authorized','delivered')) as preview_events,
      (select count(*)::int from lokal_private.audit_events
        where entity = 'admin_role_assignments' and actor_id = ${customerSqlId}
          and coalesce(new_value->>'profile_id', previous_value->>'profile_id') = ${otherSqlId}) as role_events,
      (select count(*)::int from lokal_private.audit_events
        where entity = 'profiles' and actor_id = ${customerSqlId}
          and new_value->>'id' = ${otherSqlId} and new_value->>'status' = 'suspended') as suspension_events,
      (select count(*)::int from lokal_private.admin_role_assignments
        where profile_id = ${otherSqlId}) as remaining_roles`, "--read-only");
    assert.deepEqual(rows, [{ denials:2, preview_events:2, role_events: 2, suspension_events: 1, remaining_roles: 0 }]);
  }
});
