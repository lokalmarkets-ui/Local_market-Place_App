"use client";

import { ChevronLeft, ChevronRight, FlaskConical, ImageIcon, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { businessStatuses, demoBusinesses, formatBranches, type Business, type BusinessStatus } from "../data/businesses";
import { statistics, type Zone } from "../data/dashboard";
import { AdminLayout } from "./admin-layout";
import { DataTable, EmptyState } from "./dashboard-ui";
import { setBusinessOperatingStatus } from "../app/admin/businesses/actions";

const columns = ["Organization", "Branches", "Staff Count", "Multi-Branch", "Status", "Action"];
const pageSize = 2;
type BranchFilter = "all" | "multi" | "single";

function BusinessBadge({ text, tone }: { text: string; tone: "green" | "pending" | "neutral" }) {
  return <span className={`business-badge business-badge-${tone}`}>{text}</span>;
}

export type LiveBusiness={id:string;name:string;accountStatus:string;operatingStatus:"open"|"closed"|"paused";
  staff:number;approvedBranches:number;pendingBranches:number;createdAt:string};

export function BusinessManagement({secured,initialBusinesses,loadError}:{secured:boolean;initialBusinesses?:LiveBusiness[];loadError?:string}) {
  if(secured) return <LiveBusinessManagement rows={initialBusinesses??[]} loadError={loadError}/>;
  return <BusinessDemo />;
}

function LiveBusinessManagement({rows,loadError}:{rows:LiveBusiness[];loadError?:string}) {
  const [businesses,setBusinesses]=useState(rows);
  const [query,setQuery]=useState("");
  const [state,setState]=useState("all");
  const [busy,setBusy]=useState("");
  const [error,setError]=useState(loadError??"");
  const [message,setMessage]=useState("");
  const router=useRouter();
  const filtered=businesses.filter(row=>(state==="all"||row.operatingStatus===state)&&
    (row.name.toLowerCase().includes(query.trim().toLowerCase())||row.id.toLowerCase().includes(query.trim().toLowerCase())));
  async function save(row:LiveBusiness,next:"open"|"closed"|"paused") {
    setBusy(row.id);setError("");
    try { await setBusinessOperatingStatus(row.id,next);setBusinesses(previous=>previous.map(item=>item.id===row.id?{...item,operatingStatus:next}:item));
      setMessage(`${row.name} operating status updated to ${next}.`);router.refresh(); }
    catch(e) { setError(e instanceof Error?e.message:"Business status could not be updated."); }
    finally { setBusy(""); }
  }
  return <AdminLayout activePage="businesses" secured zone="All Zones" onZoneChange={()=>{}} pending={0}
    locationSelector={<span className="city-control">All service areas</span>}>
    <div className="page-heading businesses-heading"><div><h1>Business Organizations ({businesses.length})</h1>
      <p>Live business providers, branch counts and operating status. GST evidence is not available in this database schema.</p></div>
      <label className="business-search"><Search size={16} aria-hidden="true"/><input type="search" aria-label="Search businesses" placeholder="Search business name or ID" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    </div>
    <div className="business-toolbar"><div className="business-filters" role="group" aria-label="Operating status">
      {["all","open","closed","paused"].map(value=><button type="button" key={value} aria-pressed={state===value} onClick={()=>setState(value)}>{value[0].toUpperCase()+value.slice(1)}</button>)}
    </div><span>{filtered.length} of {businesses.length} loaded records</span></div>
    {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
    {loadError?null:filtered.length?<DataTable columns={["Business","Owner account","Staff","Branches","Operating status","Action"]} label="Live business directory">
      {filtered.map(row=><tr key={row.id}><th scope="row"><div className="business-identity"><span className="business-avatar"><ImageIcon size={18}/></span><div>{row.name}<small>{row.id}</small></div></div></th>
        <td>{row.accountStatus}</td><td>{row.staff}</td><td>{row.approvedBranches} approved · {row.pendingBranches} pending</td><td>{row.operatingStatus}</td>
        <td><select aria-label={`Operating status for ${row.name}`} disabled={busy===row.id} value={row.operatingStatus}
          onChange={e=>void save(row,e.target.value as LiveBusiness["operatingStatus"])}><option value="open">Open</option><option value="closed">Closed</option><option value="paused">Paused</option></select></td></tr>)}
    </DataTable>:<EmptyState title="No businesses found" detail="Try another search or operating status."/>}
  </AdminLayout>;
}

function BusinessDemo() {
  const [businesses, setBusinesses] = useState(demoBusinesses);
  const [zone, setZone] = useState<Zone>("All Zones");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<BusinessStatus | "all">("all");
  const [branchType, setBranchType] = useState<BranchFilter>("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string>();
  const [announcement, setAnnouncement] = useState("");
  const drawer = useRef<HTMLDialogElement>(null);

  const inZone = businesses.filter(business => zone === "All Zones" || business.zone === zone);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = inZone.filter(business => {
    const identity = `${business.name} ${business.gstin} ${business.id} ${business.owner}`.toLowerCase();
    return (status === "all" || business.status === status)
      && (branchType === "all" || (business.approvedBranches > 1) === (branchType === "multi"))
      && terms.every(term => identity.includes(term));
  });
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * pageSize;
  const visible = filtered.slice(start, start + pageSize);
  const selected = businesses.find(business => business.id === selectedId);

  function updateBusiness(id: string, update: (business: Business) => Business, feedback: string) {
    setBusinesses(records => records.map(business => business.id === id ? update(business) : business));
    setAnnouncement(feedback);
  }

  return <AdminLayout activePage="businesses" secured={false} zone={zone}
    onZoneChange={value => { setZone(value); setPage(1); }} pending={statistics[zone].pending}>
    <div className="page-heading businesses-heading">
      <div>
        <h1>Business Organizations ({inZone.length})</h1>
        <p>Manage registered agencies, multi-branch approvals, and GST status.</p>
      </div>
      <label className="business-search">
        <Search size={16} aria-hidden="true" />
        <input type="search" aria-label="Search businesses" placeholder="Search business or GSTIN…" value={query}
          onChange={event => { setQuery(event.target.value); setPage(1); }} />
      </label>
    </div>
    <div className="business-toolbar">
      <div className="business-filters" role="group" aria-label="Business filters">
        <select aria-label="GST status" value={status} onChange={event => { setStatus(event.target.value as BusinessStatus | "all"); setPage(1); }}>
          <option value="all">All statuses</option>
          {businessStatuses.map(value => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Branch type" value={branchType} onChange={event => { setBranchType(event.target.value as BranchFilter); setPage(1); }}>
          <option value="all">All branch types</option>
          <option value="multi">Multi-branch</option>
          <option value="single">Single branch</option>
        </select>
      </div>
      <span className="preview-label"><FlaskConical size={14} aria-hidden="true" /> Local demo data</span>
    </div>
    <p className="sr-only" aria-live="polite">{announcement}</p>
    <section className="activity business-directory" aria-label="Business directory">
      {visible.length ? <>
        <p className="table-hint">Scroll for status and organization actions.</p>
        <DataTable columns={columns} label="Business organizations">
          {visible.map(business => <tr key={business.id}>
            <th scope="row"><div className="business-identity">
              <span className="business-avatar"><ImageIcon size={18} aria-hidden="true" /></span>
              <div>{business.name}<small className="provider-checks">{business.id} · Owner: {business.owner}</small></div>
            </div></th>
            <td>{formatBranches(business)}</td>
            <td>{business.staff}</td>
            <td><BusinessBadge text={business.approvedBranches > 1 ? "Enabled" : "Single Branch"}
              tone={business.approvedBranches > 1 ? "green" : "neutral"} /></td>
            <td><BusinessBadge text={business.status} tone={business.status === "GST Pending" ? "pending" : "green"} /></td>
            <td><button type="button" className="business-secondary" aria-label={`View organization ${business.name}`}
              onClick={() => { setSelectedId(business.id); drawer.current?.showModal(); }}>View Org</button></td>
          </tr>)}
        </DataTable>
        <div className="business-pagination">
          <p role="status">Showing {start + 1}–{start + visible.length} of {filtered.length} businesses</p>
          {pages > 1 && <nav aria-label="Business pagination">
            <button type="button" className="icon-button" aria-label="Previous page" disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}><ChevronLeft size={16} aria-hidden="true" /></button>
            <span>Page {currentPage} of {pages}</span>
            <button type="button" className="icon-button" aria-label="Next page" disabled={currentPage === pages}
              onClick={() => setPage(currentPage + 1)}><ChevronRight size={16} aria-hidden="true" /></button>
          </nav>}
        </div>
      </> : <div role="status"><EmptyState title="No businesses found" detail="Try another organization, GSTIN, zone, or filter." /></div>}
    </section>
    <dialog ref={drawer} className="business-drawer" aria-labelledby="business-drawer-title"
      onClose={() => setSelectedId(undefined)}>
      <header className="dialog-heading">
        <h2 id="business-drawer-title">Organization details</h2>
        <button type="button" className="icon-button" aria-label="Close organization details"
          onClick={() => drawer.current?.close()}><X size={19} aria-hidden="true" /></button>
      </header>
      {selected && <>
        <div className="business-inspection">
          <h3>{selected.name}</h3>
          <p>{selected.id} · Local demo organization</p>
        </div>
        <dl className="business-detail-list">
          <div><dt>Owner</dt><dd>{selected.owner}</dd></div>
          <div><dt>GSTIN</dt><dd>{selected.gstin}</dd></div>
          <div><dt>Zone</dt><dd>{selected.zone}</dd></div>
          <div><dt>Staff count</dt><dd>{selected.staff}</dd></div>
          <div><dt>Branches</dt><dd>{formatBranches(selected)}</dd></div>
        </dl>
        <label className="business-status-control">GST verification status
          <select value={selected.status} onChange={event => {
            const next = event.target.value as BusinessStatus;
            updateBusiness(selected.id, business => ({ ...business, status: next }), `${selected.name}: ${next}.`);
          }}>
            {businessStatuses.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        {selected.pendingBranches > 0 && <button type="button" className="primary-button"
          onClick={() => updateBusiness(selected.id, business => ({
            ...business,
            approvedBranches: business.approvedBranches + 1,
            pendingBranches: business.pendingBranches - 1,
          }), `One pending branch approved for ${selected.name}.`)}>Approve pending branch</button>}
      </>}
    </dialog>
  </AdminLayout>;
}
