// Verify a Vercel-style runtime exposes Supabase login and gates admin routes,
// without the HTTP Basic preview password or hosted credentials.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import { createServer } from "node:net";
import test from "node:test";

test("Vercel runtime uses Super Admin auth instead of Basic preview mode", async () => {
  const socket = createServer().listen(0, "127.0.0.1");
  await once(socket, "listening");
  const { port } = socket.address();
  socket.close();
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start",
    "--hostname", "127.0.0.1", "--port", String(port)], {
    windowsHide: true, stdio: "ignore",
    env: { ...process.env, VERCEL: "1", LOKAL_PREVIEW_REQUIRED: "", LOKAL_ADMIN_AUTH_ENABLED: "false",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-publishable-key" },
  });
  try {
    const request = (path) => fetch(`http://127.0.0.1:${port}${path}`, { redirect: "manual" });
    let ready = false;
    for (let i = 0; i < 120; i++) {
      assert.equal(server.exitCode, null);
      try { await request("/admin/login"); ready = true; break; } catch { await wait(500); }
    }
    assert.ok(ready, "production server did not become ready");
    const login = await request("/admin/login");
    assert.equal(login.status, 200);
    assert.match(await login.text(), /type="password"/);
    const protectedPage = await request("/");
    assert.equal(protectedPage.status, 307);
    assert.equal(new URL(protectedPage.headers.get("location"), `http://127.0.0.1:${port}`).pathname, "/admin/login");
    assert.match(protectedPage.headers.get("cache-control"), /no-store/);
  } finally {
    if (server.exitCode === null) {
      const done = once(server, "exit");
      server.kill();
      await done;
    }
  }
});
