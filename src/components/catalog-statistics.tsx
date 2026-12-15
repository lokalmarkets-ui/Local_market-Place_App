import { AdminLayout } from "./admin-layout";
import type { Zone } from "../data/dashboard";

export type CatalogStatistic = { category_id: string; subcategory_count: number; provider_count: number };

export function CatalogStatistics({ rows }: { rows: (CatalogStatistic & { name: string })[] }) {
  const zone: Zone = "All Zones";
  return <AdminLayout secured activePage="operations" zone={zone} onZoneChange={() => undefined}
    pending={0} titleOverride="Catalog Analytics">
    <section className="catalog-audit" aria-labelledby="catalog-statistics-title">
      <p className="catalog-audit-scope">Live metrics · service catalog</p>
      <h1 id="catalog-statistics-title">Catalog Analytics</h1>
      <p>Subcategory and distinct assigned provider counts by service category.</p>
      <div className="catalog-audit-table-wrap">
        <table><thead><tr><th>Category</th><th>Subcategories</th><th>Assigned providers</th></tr></thead>
          <tbody>{rows.map((row)=><tr key={row.category_id}><td>{row.name}</td><td>{row.subcategory_count}</td><td>{row.provider_count}</td></tr>)}</tbody>
        </table>
        {rows.length===0&&<p className="catalog-audit-empty">No categories are recorded.</p>}
      </div>
      <p className="catalog-audit-note">These are catalog counts only; booking, revenue, cancellation and marketplace trend metrics are not available from this database function.</p>
    </section>
  </AdminLayout>;
}
