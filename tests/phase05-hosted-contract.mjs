// Future hosted test cases only. No connection, credentials, fixtures or auto-run.
import assert from "node:assert/strict";

export async function verifyOwnership(fixture) {
  const ref="xohrzvjhtqdxfqvdzomx";
  assert.equal(fixture.approvedRef,ref);
  const {anonymous,owner,outsider,staff,aal1,unassigned,reviewer}=fixture.clients;
  const clients=[anonymous,owner,outsider,staff,aal1,unassigned,reviewer];
  for(const client of clients) assert.equal(client.supabaseUrl,"https://"+ref+".supabase.co");
  for(const item of [fixture.personal,fixture.business]){
    for(const client of clients){
      const bucket=client.storage.from("provider-kyc");
      assert.ok((await bucket.download(item.serverKey)).error);
      assert.ok((await bucket.createSignedUrl(item.serverKey,30)).error);
    }
    for(const client of [outsider,staff]){
      const reservation=await client.rpc("reserve_document",{document:item.document});
      assert.equal(reservation.error?.code,"42501");
    }
    for(const client of [owner,outsider,staff,aal1,unassigned,reviewer]){
      const gate=await client.rpc("authorize_preview",{case_id:item.request,version:item.version});
      assert.ifError(gate.error);
      assert.equal(gate.data,client===reviewer);
    }
    const mismatch=await reviewer.rpc("authorize_preview",{
      case_id:item.request,version:item===fixture.business?fixture.personal.version:fixture.business.version,
    });
    assert.ifError(mismatch.error);
    assert.equal(mismatch.data,false);
  }
}
