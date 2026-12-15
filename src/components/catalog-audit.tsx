import { AdminLayout } from "./admin-layout";
import type { Zone } from "../data/dashboard";

export type CatalogAuditEvent = {
  event_id: string;
  entity: string;
  operation: string;
  actor_id: string | null;
  created_at: string;
};

export function CatalogAudit({ rows }: { rows: CatalogAuditEvent[] }) {
  const zone: Zone = "All Zones";
  return <AdminLayout secured activePage="operations" zone={zone} onZoneChange={() => undefined}
    pending={0} titleOverride="Audit Logs">
    <section className="catalog-audit" aria-labelledby="catalog-audit-title">
      <p className="catalog-audit-scope">Live history · catalog administration</p>
      <h1 id="catalog-audit-title">Audit Logs</h1>
      <p>Latest {rows.length} catalog changes. Actor identifiers are shown without personal account details.</p>
      <div className="catalog-audit-table-wrap">
        <table>
          <thead><tr><th>Time</th><th>Actor ID</th><th>Operation</th><th>Entity</th><th>Event ID</th></tr></thead>
          <tbody>{rows.map((event) => <tr key={event.event_id}>
            <td>{new Date(event.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}</td>
            <td>{event.actor_id ?? "System"}</td><td>{event.operation}</td><td>{event.entity}</td><td><code>{event.event_id}</code></td>
          </tr>)}</tbody>
        </table>
        {rows.length===0&&<p className="catalog-audit-empty">No catalog events are recorded.</p>}
      </div>
      <p className="catalog-audit-note">This view includes service categories, skills, attribute definitions and provider catalog assignments. Other audit domains are not included in this database function.</p>
    </section>
  </AdminLayout>;
}
