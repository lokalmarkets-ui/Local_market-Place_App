// Run after next build. Loopback only, no real preview credentials or Supabase session.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import { createServer } from "node:net";
import test from "node:test";

const paths = ["/", "/admin/customers", "/admin/providers", "/admin/businesses",
  "/admin/verification", "/admin/verification/KYC-4489/documents", "/admin/categories",
  "/admin/skills", "/admin/locations", "/admin/booking-configuration"];

async function withPreview(password, check) {
  const socket = createServer().listen(0, "127.0.0.1");
  await once(socket, "listening");
  const { port } = socket.address();
  socket.close();
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start",
    "--hostname", "127.0.0.1", "--port", String(port)], {
    windowsHide: true, stdio: "ignore",
    env: { ...process.env, LOKAL_PREVIEW_REQUIRED: "1", LOKAL_ADMIN_AUTH_ENABLED: "false",
      LOKAL_PREVIEW_PASSWORD: password },
  });
  try {
    const request = (path, headers = {}) => fetch("http://127.0.0.1:" + port + path, { headers, redirect: "manual" });
    for (let i = 0; i < 120; i++) {
      assert.equal(server.exitCode, null);
      try { await request("/"); break; } catch { await wait(500); }
    }
    await check(request);
  } finally {
    if (server.exitCode === null) {
      const done = once(server, "exit");
      server.kill();
      await done;
    }
  }
}

test("Missing hosted preview password fails closed", async () => {
  await withPreview("", async request => {
    assert.equal((await request("/")).status, 503);
  });
});

test("Hosted preview challenges direct and RSC requests on all ten demo routes", async () => {
  const password = randomBytes(36).toString("hex");
  const authorization = "Basic " + Buffer.from("preview:" + password).toString("base64");
  await withPreview(password, async request => {
    for (const path of paths) {
      const challenge = await request(path);
      assert.equal(challenge.status, 401, path);
      assert.match(challenge.headers.get("www-authenticate"), /^Basic/);
      assert.equal((await request(path, { authorization: "Basic invalid", RSC: "1" })).status, 401);
      const page = await request(path, { authorization });
      assert.equal(page.status, 200, path);
      assert.match(page.headers.get("cache-control"), /no-store/);
      assert.equal((await page.text()).includes(password), false);
    }
    assert.equal((await request("/admin/login", { authorization })).status, 404);
    assert.equal((await request("/admin/mfa", { authorization })).status, 404);
  });
});
