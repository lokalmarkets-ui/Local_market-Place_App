import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

export function hostedPreview() {
  return process.env.VERCEL === "1" || process.env.LOKAL_PREVIEW_REQUIRED === "1";
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export function previewAccess(authorization: string | null) {
  const password = process.env.LOKAL_PREVIEW_PASSWORD;
  if (!password || password.length < 32 || process.env.LOKAL_ADMIN_AUTH_ENABLED === "true") {
    return 503;
  }
  const expected = "Basic " + Buffer.from("preview:" + password).toString("base64");
  return timingSafeEqual(digest(authorization ?? ""), digest(expected)) ? 200 : 401;
}
