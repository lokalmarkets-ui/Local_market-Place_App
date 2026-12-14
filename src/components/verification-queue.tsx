"use client";

import { useRef, useState } from "react";
import { Building2, UserRound, X } from "lucide-react";
import Link from "next/link";
import { city } from "../data/dashboard";
import { business, freelance, overdue, ready, statuses, type Verification } from "../data/verification";
import { useVerification } from "./verification-session";
import { AdminLayout } from "./admin-layout";
import { AdminUnavailable } from "./admin-unavailable";
import { DataTable, EmptyState } from "./dashboard-ui";

const transitions = {
  "Start review": "Under review",
  "Approve": "Approved",
  "Reject": "Rejected",
  "Request additional documents": "Pending",
  "Add remark": null,
} as const;
type Action = keyof typeof transitions;
const pageSize = 6;

function Inspection({ row, save, close }: {
  row: Verification; save: (next: Verification, action: Action) => void; close: () => void;
}) {
  const [action, setAction] = useState<Action | null>(null);
  const [error, setError] = useState("");
  const open = row.status === "Pending" || row.status === "Under review";
  const details = {
    "Provider ID": row.id, "Provider type": row.type, Service: row.category, Mobile: row.mobile,
    Location: [city, row.locality, row.zone].join(" · "), Registered: row.registered,
    Submitted: row.submitted, Status: row.status,
    Documents: row.files.map(f => f.title + " · " + f.status).join(" / "),
  };
  return <>
    <header className="dialog-heading"><h2 id="inspection">{row.name}</h2>
      <button aria-label="Close" onClick={close}><X size={18}/></button></header>
    <p>Demo only · No private files or real notifications.</p>
    {action ? <form onSubmit={event => {
      event.preventDefault();
      const note = String(new FormData(event.currentTarget).get("note")).trim();
      if (!note && ["Reject", "Add remark", "Request additional documents"].includes(action)) {
        setError(action === "Reject" ? "Enter a rejection reason." : "Enter a remark or document request.");
        return;
      }
      if (action === "Approve" && !ready(row)) return;
      save({ ...row, status: transitions[action] ?? row.status,
        files: action === "Request additional documents" ? row.files.map(f => ({...f, status:"Resubmission requested"})) : row.files,
        missing: action === "Add remark" ? row.missing : action === "Request additional documents",
        remarks: [...row.remarks, note ? action + " — " + note : action] }, action);
    }}>
      <h3>{action}?</h3>
      <label>{action === "Reject" ? "Rejection reason (required)" : action === "Request additional documents" ?
        "Documents needed (required)" : action === "Add remark" ? "Remark (required)" : "Remark (optional)"}
        <textarea name="note" maxLength={400} onChange={() => setError("")}/></label>
      {error && <div role="alert">{error}</div>}
      <div className="vq-line"><button type="button" onClick={() => { setAction(null); setError(""); }}>Cancel</button>
        <button className="solid">Confirm simulation</button></div>
    </form> : <>
      <dl>{Object.entries(details).map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
      <Link className="text-button" href={"/admin/verification/" + row.requestId + "/documents"}>Review documents · {row.requestId}</Link>
      <h3>Previous remarks</h3>
      {row.remarks.map((note, i) => <div key={i}>{note}</div>)}
      <div className="vq-line">
        {row.status === "Pending" && !row.missing && <button className="solid" onClick={() => setAction("Start review")}>Start review</button>}
        {open && <>
          <button disabled={!ready(row)} onClick={() => setAction("Approve")}>Approve</button>
          <button onClick={() => setAction("Reject")}>Reject</button>
          <button onClick={() => setAction("Request additional documents")}>Request additional documents</button>
        </>}
        <button onClick={() => setAction("Add remark")}>Add remark</button>
      </div>
    </>}
  </>;
}

export function VerificationQueue({ secured }: { secured: boolean }) {
  if (secured) return <AdminUnavailable activePage="verification" title="Verification Queue"
    detail="Production KYC review is disabled until the private Storage signer, persisted review workflow, and audit integration are ready." />;
  return <VerificationQueuePreview />;
}

function VerificationQueuePreview() {
  const {rows, setRows, zone, setZone, status, setStatus, group, setGroup, query, setQuery,
    date, setDate, sort, setSort, page, setPage} = useVerification();
  const [selected, select] = useState<Verification | null>(null);
  const [message, notify] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const scoped = rows.filter(r => zone === "All Zones" || zone === r.zone);
  const counts = (s: string) => scoped.filter(r => s === "Total" || r.status === s).length;
  const matches = scoped.filter(r => (status === "Total" || r.status === status)
    && (!date || date === r.submitted)
    && [r.name, r.id, r.category, r.locality, city].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const inGroup = (r: Verification, g: string) => !g || (g === "SLA Breach" ? overdue(r) : r.type === g);
  const filtered = matches.filter(r => inGroup(r, group)).sort((a,b) =>
    sort === "Newest first" ? a.hours - b.hours : sort === "Oldest first" ? b.hours - a.hours :
    Number(overdue(b)) - Number(overdue(a)) || b.hours - a.hours);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(pages, page);
  const visible = filtered.slice((current-1)*pageSize, current*pageSize);
  function resetPage() { setPage(1); notify(""); }

  return <AdminLayout activePage="verification" secured={false} zone={zone}
    onZoneChange={z => { setZone(z); resetPage(); }} pending={counts("Pending")}>
    <section className="vq">
      <header className="vq-line">
        <div><h1>Verification Queue ({counts("Pending")})</h1>
          <p>Demo data · Simulated actions reset on refresh. Private documents are unavailable.</p></div>
        <select aria-label="Sort submissions" value={sort} onChange={e => { setSort(e.target.value); resetPage(); }}>
          {["Priority & SLA Age", "Newest first", "Oldest first"].map(s => <option key={s} value={s}>Sort: {s}</option>)}
        </select>
      </header>
      <div className="vq-line vq-counts">
        {(["Total", ...statuses] as const).map(s => <button key={s} aria-pressed={s === status}
          onClick={() => { setStatus(s); setGroup(""); resetPage(); }}>{s} <strong>{counts(s)}</strong></button>)}
      </div>
      <div className="vq-line">
        <input type="search" placeholder="Search provider, ID, service or locality" aria-label="Search providers"
          value={query} onChange={e => { setQuery(e.target.value); resetPage(); }}/>
        <label>Submitted <input type="date" value={date} onChange={e => { setDate(e.target.value); resetPage(); }}/></label>
        <button onClick={() => { setDate(""); setQuery(""); setZone("All Zones"); setGroup(""); setStatus("Pending"); resetPage(); }}>Reset filters</button>
      </div>
      <div className="vq-line vq-tabs">
        {["", business, freelance, "SLA Breach"].map(g => <button key={g} aria-pressed={group === g}
          onClick={() => { setGroup(g); resetPage(); }}>{g || (status === "Total" ? "All requests" : "All " + status)} ({matches.filter(r => inGroup(r,g)).length})</button>)}
        <span aria-live="polite">Showing {visible.length} of {filtered.length} submissions</span>
      </div>
      {message && <div role="status">{message}</div>}
      {visible.length ? <>
        <DataTable label="Verification requests" columns={["Provider", "Submission", "Wait Time", "Priority", "Action"]}>
          {visible.map(r => <tr key={r.id}>
            <th scope="row"><div className="vq-person"><span>{r.type === business ? <Building2 size={18}/> : <UserRound size={18}/>}</span>
              <div>{r.name}<small>{r.id} · {r.documents}</small></div></div></th>
            <td>{r.submission}<small>{r.missing ? "Documents requested" : r.status}</small>
              <Link className="text-button" href={"/admin/verification/" + r.requestId + "/documents"}>
                {r.files.filter(f => f.status === "Approved").length}/2 verified · {r.requestId}
              </Link></td>
            <td>{r.hours} hrs</td>
            <td><b data-high={overdue(r)}>{overdue(r) ? "High · SLA Breach" : ["Approved","Rejected"].includes(r.status) ? "Closed" : "Normal"}</b></td>
            <td><button className={overdue(r) ? "solid" : ""} onClick={() => {
              select(r); notify(""); dialog.current?.showModal();
            }}>Review Docs</button></td>
          </tr>)}
        </DataTable>
        <footer className="vq-line"><button disabled={current === 1} onClick={() => setPage(current-1)}>Previous</button>
          Page {current} of {pages}<button disabled={current === pages} onClick={() => setPage(current+1)}>Next</button></footer>
      </> : <EmptyState title="No verification requests" detail="Change your search or reset filters."/>}
      <dialog className="review-dialog" aria-labelledby="inspection" ref={dialog} onClose={() => select(null)}>
        {selected && <Inspection row={selected} close={() => dialog.current?.close()} save={(next, action) => {
          setRows(rows.map(r => r.id === next.id ? next : r));
          notify("Demo saved · " + next.name + " · " + action + " · " + next.status);
          dialog.current?.close();
        }}/>}
      </dialog>
    </section>
  </AdminLayout>;
}
