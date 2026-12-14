import assert from "node:assert/strict";
import test from "node:test";

test("Auth-enabled login and anonymous admin redirects", async () => {
  const base = process.env.AUTH_TEST_URL ?? "http://127.0.0.1:3015";
  const login = await fetch(base + "/admin/login", { redirect: "manual" });
  assert.equal(login.status, 200);
  const form = await login.text();
  assert.match(form, /type="password"/);
  assert.match(form, /type="email"/);
  for (const path of ["/", "/admin/customers", "/admin/providers", "/admin/businesses", "/admin/verification", "/admin/verification/KYC-4489/documents", "/admin/categories", "/admin/skills", "/admin/locations", "/admin/booking-configuration", "/admin/mfa"]) {
    const res = await fetch(base + path, { redirect: "manual" });
    assert.equal(res.status, 307, path);
    assert.equal(new URL(res.headers.get("location"), base).pathname, "/admin/login");
    assert.match(res.headers.get("cache-control"), /no-store/);
  }
});
