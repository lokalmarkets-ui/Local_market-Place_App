"use client";

import { AdminLayout } from "./admin-layout";
import type { Zone } from "../data/dashboard";

export function AdminUnavailable({ title, detail, activePage = "operations" }: {
  title: string;
  detail: string;
  activePage?: "verification" | "booking" | "operations";
}) {
  const zone: Zone = "All Zones";
  return <AdminLayout secured activePage={activePage} zone={zone} onZoneChange={() => undefined} pending={0} titleOverride={title}>
    <section aria-labelledby="admin-unavailable-title" style={{ padding: "2rem", maxWidth: "48rem" }}>
      <p style={{ color: "#8a5b14", fontWeight: 600 }}>Live data unavailable</p>
      <h1 id="admin-unavailable-title">{title}</h1>
      <p>{detail}</p>
      <p>No preview records were loaded and no changes were made.</p>
    </section>
  </AdminLayout>;
}
