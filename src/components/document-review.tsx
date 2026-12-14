"use client";

import { ArrowLeft, EyeOff, FileBadge, LockKeyhole, RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { ready, type DocumentStatus, type Verification } from "../data/verification";
import { AdminLayout } from "./admin-layout";
import { AdminUnavailable } from "./admin-unavailable";
import { EmptyState } from "./dashboard-ui";
import { useVerification } from "./verification-session";

type Action = "Preview" | "Approve" | "Reject" | "Request Resubmission" | "Simulate replacement" | "Internal remark" | "Final approval";

function Preview({title, id}: {title:string; id:string}) {
  const [zoom, scale] = useState(100);
  const [angle, rotate] = useState(0);
  return <>
    <div className="dr-canvas" tabIndex={0} aria-label="Synthetic preview">
      <div style={{width:zoom+"%", aspectRatio:"1", display:"grid", placeItems:"center"}}>
        <div className="dr-paper" style={{transform:"rotate("+angle+"deg)"}}>
          <strong>DEMO · SYNTHETIC</strong>
          <FileBadge size={32}/><b>{title}</b>
          <span>{id} · •••• 48XX</span>
          <small>Sample only · No legal validity</small>
        </div>
      </div>
    </div>
    <div className="dr-tools">
      <button aria-label="Zoom out" disabled={zoom===50} onClick={() => scale(zoom-25)}><ZoomOut size={17}/></button>
      <output>{zoom}%</output>
      <button aria-label="Zoom in" disabled={zoom===200} onClick={() => scale(zoom+25)}><ZoomIn size={17}/></button>
      <button aria-label="Rotate clockwise" onClick={() => rotate((angle+90)%360)}><RotateCw size={17}/></button>
      <output>{angle}°</output>
    </div>
  </>;
}

export function DocumentReview({requestId, secured}: {requestId:string; secured:boolean}) {
  if (secured) return <AdminUnavailable activePage="verification" title="Private Document Review"
    detail="Private document access and persisted review decisions are disabled until the signed Storage access and audit workflow is configured." />;
  return <DocumentReviewPreview requestId={requestId} />;
}

function DocumentReviewPreview({requestId}: {requestId:string}) {
  const {rows, setRows, zone, setZone, setStatus, setGroup, setPage} = useVerification();
  const row = rows.find(r => r.requestId === requestId)!;
  const [action, setAction] = useState<Action | null>(null);
  const [index, select] = useState(0);
  const [error, warn] = useState("");
  const [message, notify] = useState("");
  const modal = useRef<HTMLDialogElement>(null);
  const locked = row.status === "Approved" || row.status === "Rejected";
  const file = row.files[index];
  const final = row.submission === "Tier 2 Upgrade" ? "Approve Tier 2" : "Approve Branch";
  const needsNote = action === "Reject" || action === "Request Resubmission" || action === "Internal remark";
  const pending = rows.filter(r => r.status === "Pending" && (zone === "All Zones" || zone === r.zone)).length;

  function record(next: Verification, event: string) {
    const time = new Date().toLocaleString("en-IN", {timeZone:"Asia/Kolkata"});
    const entry = time + " IST · Demo admin · " + event;
    setRows(previous => previous.map(r => r.requestId === requestId ?
      {...next, history:[entry, ...r.history]} : r));
  }

  function open(kind:Action, i=0) {
    select(i);
    setAction(kind);
    warn("");
    notify("");
    if (kind === "Preview") record(row, row.files[i].title + " · Opened masked preview");
    modal.current?.showModal();
  }

  function confirmAction(note:string) {
    if (!action || action === "Preview" || locked) return;
    if (needsNote && !note) {
      warn(action === "Reject" ? "Enter a rejection reason." : "Enter a remark or resubmission instructions.");
      return;
    }
    let next = {...row};
    let event: string = action;
    if (action === "Final approval") {
      if (!ready(row)) return;
      next.status = "Approved";
    } else if (action !== "Internal remark") {
      if (action === "Approve" && file.status !== "Pending") return;
      const status: DocumentStatus = action === "Simulate replacement" ? "Pending" : action === "Approve" ? "Approved" :
        action === "Reject" ? "Rejected" : "Resubmission requested";
      next.files = row.files.map((f,i) => i === index ? {...f, status} : f);
      next.missing = next.files.some(f => f.status === "Resubmission requested");
      next.status = next.missing ? "Pending" : "Under review";
      event = file.title + " · " + (action === "Simulate replacement" ? "Replacement submitted" : status);
    }
    if (note) event += " — " + note;
    next = {...next, remarks:[...row.remarks,event]};
    record(next,event);
    if (next.status !== row.status) {
      setStatus(next.status);
      setGroup("");
      setPage(1);
    }
    notify("Demo saved · " + event);
    modal.current?.close();
  }

  return <AdminLayout activePage="verification" secured={false} zone={zone} onZoneChange={setZone} pending={pending}>
    <section className="dr">
      <header>
        <div>
          <Link href="/admin/verification"><ArrowLeft size={15}/> Back to Verification Queue</Link>
          <h1>Private Document Review — {row.name}</h1>
          <p>#{requestId} · {row.id} · {row.type} · {row.category} · {row.status}</p>
        </div>
        {!locked && <div className="dr-tools">
          <button onClick={() => open("Request Resubmission")}>Request Resubmission</button>
          <button className="dr-red" disabled={!ready(row)} onClick={() => open("Final approval")}>{final}</button>
        </div>}
      </header>
      <aside><LockKeyhole size={18}/><span>Demo only · Identifiers stay masked. Preview events and decisions reset on refresh.
        {!locked && !ready(row) && " Approve both documents before final approval."}</span><b>Simulated audit</b></aside>
      {message && <p role="status">{message}</p>}
      {row.files.length ? <div className="dr-grid">
        {row.files.map((f,i) => <article key={f.title}>
          <div className="dr-heading"><h2>{f.title}</h2><span data-status={f.status}>{f.status}</span></div>
          <p>Submitted {row.submitted} · {i ? "Readable sample" : "Masked"}</p>
          <div className="dr-sample">
            {i ? <FileBadge size={30}/> : <EyeOff size={30}/>}
            <strong>DEMO · SYNTHETIC</strong>
            {i ? row.category + " · Sample certificate" : "ID: •••• •••• 48XX"}
            <button onClick={() => open("Preview",i)}>Preview &amp; log access</button>
          </div>
          {!locked && <div className="dr-tools">
            {f.status === "Resubmission requested" ?
              <button onClick={() => open("Simulate replacement",i)}>Simulate replacement</button> :
              <button className="dr-red" disabled={f.status!=="Pending"} onClick={() => open("Approve",i)}>Approve</button>}
            <button disabled={f.status==="Rejected"} onClick={() => open("Reject",i)}>Reject</button>
            <button onClick={() => open("Request Resubmission",i)}>Resubmit</button>
          </div>}
        </article>)}
      </div> : <EmptyState title="No documents submitted" detail="Awaiting provider submission."/>}
      <article>
        <div className="dr-heading"><h2>Recent Audit Trail</h2>
          {!locked && <button onClick={() => open("Internal remark")}>Add internal remark</button>}</div>
        {row.history.length ? row.history.map((event,i) => <p key={i}>{event}</p>) :
          <p>No preview or review events for #{requestId} yet.</p>}
        <details><summary>Verification remarks ({row.remarks.length})</summary>
          {row.remarks.map((text,i) => <p key={i}>{text}</p>)}</details>
      </article>
      <dialog ref={modal} aria-labelledby="dr-action" onClose={() => setAction(null)}>
        <div className="dr-heading"><h2 id="dr-action">{action}</h2>
          <button aria-label="Close" onClick={() => modal.current?.close()}><X size={16}/></button></div>
        {action && <p>{row.name} · {requestId} · Demo only</p>}
        {action === "Preview" ? <Preview title={file.title} id={requestId}/> : action && <form onSubmit={e => {
          e.preventDefault();
          confirmAction(String(new FormData(e.currentTarget).get("note")).trim());
        }}>
          {action === "Request Resubmission" ? <label>Document<select value={index} onChange={e => select(Number(e.target.value))}>
            {row.files.map((f,i) => <option key={i} value={i}>{f.title}</option>)}</select></label> :
            action === "Final approval" ? <b>{final}?</b> : action !== "Internal remark" && <b>{file.title}</b>}
          <label>{action === "Reject" ? "Rejection reason" : action === "Request Resubmission" ? "Resubmission instructions" : "Internal remark"}
            {needsNote ? " (required)" : " (optional)"}
            <textarea name="note" maxLength={400} placeholder="Use fictional information only" onChange={() => warn("")}/></label>
          {error && <div role="alert">{error}</div>}
          <div className="dr-tools"><button type="button" onClick={() => modal.current?.close()}>Cancel</button>
            <button className="dr-red">Confirm simulation</button></div>
        </form>}
      </dialog>
    </section>
  </AdminLayout>;
}
