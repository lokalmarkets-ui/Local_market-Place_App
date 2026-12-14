"use client";

import { ArrowRight, Check, FlaskConical, X } from "lucide-react";
import { useRef, useState } from "react";
import Link from "next/link";
import { demoProviders, formatCount, formatINR, statistics, type Provider, type Zone } from "../data/dashboard";
import { AdminLayout } from "./admin-layout";
import { DataTable, EmptyState, StatCard, StatusBadge } from "./dashboard-ui";

const columns = ["Provider", "Type", "Verification status", "Subscription plan", "Action"];

export type OverviewMetrics={customers:number;individuals:number;businesses:number;pending:number;reviewing:number;resubmission:number;generatedAt:string};

export function Dashboard({secured,liveMetrics,loadError}:{secured:boolean;liveMetrics?:OverviewMetrics;loadError?:string}) {
  if(secured) return <LiveDashboard metrics={liveMetrics} loadError={loadError}/>;
  return <DashboardDemo />;
}

function LiveDashboard({metrics,loadError}:{metrics?:OverviewMetrics;loadError?:string}) {
  if(loadError||!metrics) return <AdminLayout secured activePage="dashboard" zone="All Zones" onZoneChange={()=>{}} pending={0}>
    <section className="page-heading"><div><h1>LOKAL MARKET — Admin Overview</h1><p>Live platform aggregates</p></div></section>
    <p role="alert">{loadError??"Live overview metrics are unavailable. No preview metrics were loaded."}</p>
  </AdminLayout>;
  return <AdminLayout secured activePage="dashboard" zone="All Zones" onZoneChange={()=>{}} pending={metrics.pending}>
    <div className="page-heading"><div><h1>LOKAL MARKET <span>— Admin Overview</span></h1>
      <p>Live identity, provider and verification aggregates.</p></div></div>
    <dl className="stat-grid" aria-label="Live marketplace overview">
      <StatCard label="Total Customers" value={formatCount(metrics.customers)} detail="Current customer accounts"/>
      <StatCard label="Workers & Professionals" value={formatCount(metrics.individuals)} detail="Provider records"/>
      <StatCard label="Businesses" value={formatCount(metrics.businesses)} detail="Business provider records"/>
      <StatCard label="Verification Pending" value={formatCount(metrics.pending)} detail={`${metrics.reviewing} in review · ${metrics.resubmission} resubmission`}/>
    </dl>
    <section className="activity" aria-labelledby="activity-title">
      <div className="activity-heading"><div><h2 id="activity-title">Verification queue</h2>
        <p>Detailed cases open in the verification module. Booking and financial tables are not yet available.</p></div>
        <Link className="queue-button" href="/admin/verification">Open Verification Queue ({metrics.pending}) <ArrowRight size={15}/></Link>
      </div>
      <EmptyState title="Activity feed unavailable" detail="No event feed is connected to the current backend schema."/>
      <p className="provider-checks">Metrics generated {new Date(metrics.generatedAt).toLocaleString("en-IN")}</p>
    </section>
  </AdminLayout>;
}

function DashboardDemo() {
  const [zone, setZone] = useState<Zone>("All Zones");
  const [providers, setProviders] = useState(demoProviders);
  const [queueOnly, setQueueOnly] = useState(false);
  const [selected, setSelected] = useState<Provider | null>(null);
  const [feedback, setFeedback] = useState("");
  const review = useRef<HTMLDialogElement>(null);
  const stats = statistics[zone];
  const inZone = (provider: Provider) => zone === "All Zones" || provider.zone === zone;
  const approvedNow = providers.filter(provider => inZone(provider) && provider.status === "Approved" &&
    demoProviders.some(original => original.id === provider.id && original.status !== "Approved")).length;
  const pending = stats.pending - approvedNow;
  const rows = providers.filter(provider => inZone(provider) && (!queueOnly || provider.status !== "Approved"));

  function updateProvider(provider: Provider, status: Provider["status"]) {
    setProviders(current => current.map(row => row.id === provider.id ? { ...row, status } : row));
    setFeedback(`${provider.name} · ${status} in this demo session.`);
    review.current?.close();
  }

  function reviewProvider(provider: Provider) {
    setSelected(provider);
    review.current?.showModal();
  }

  return <AdminLayout secured={false} zone={zone} onZoneChange={setZone} pending={pending}>
    <div className="page-heading">
      <div><h1>LOKAL MARKET <span>— Admin Overview</span></h1>
        <p>Centralized metrics across customers, providers and subscriptions.</p></div>
      <span className="preview-label"><FlaskConical size={14} aria-hidden="true" /> Local demo data</span>
    </div>
    <dl className="stat-grid" aria-label="Marketplace overview">
      <StatCard label="Total Customers" value={formatCount(stats.customers)} detail={`+${stats.growth}% this month`} positive />
      <StatCard label="Freelance Providers / Businesses" value={`${formatCount(stats.freelancers)} / ${formatCount(stats.businesses)}`} detail={`${stats.verified + approvedNow} verified · ${pending} pending`} />
      <StatCard label="Total / Completed Bookings" value={`${formatCount(stats.bookings)} / ${formatCount(stats.completed)}`} detail={`${stats.cancelled} cancelled`} />
      <StatCard label="Total / Subscription Revenue" value={`${formatINR(stats.revenue)} / ${formatINR(stats.subscriptionRevenue)}`} detail={`${stats.active} active · ${stats.expired} expired plans`} revenue positive />
    </dl>
    <section className="activity" aria-labelledby="activity-title">
      <div className="activity-heading">
        <div><h2 id="activity-title">Pending Provider Approvals &amp; Recent Activity</h2>
          {queueOnly && <p>Showing pending records from the demo sample.</p>}</div>
        <button type="button" className="queue-button" aria-pressed={queueOnly} onClick={() => setQueueOnly(value => !value)}>
          {queueOnly ? "Show All Activity" : `Open Verification Queue (${pending})`} <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
      {rows.length > 0 && <p className="table-hint">Scroll for verification details and actions.</p>}
      {rows.length ? <DataTable columns={columns} labelledBy="activity-title">
        {rows.map(provider => <tr key={provider.id}>
          <th scope="row">{provider.name}</th><td>{provider.type}</td>
          <td><StatusBadge status={provider.status} /><small className="provider-checks">{provider.checks}</small></td>
          <td>{provider.plan}</td>
          <td>{provider.status === "Approved" ? <span className="row-complete"><Check size={15} aria-hidden="true" /> Complete</span> :
            <button type="button" className="text-button" onClick={() => provider.status === "Documents pending" ? reviewProvider(provider) : updateProvider(provider, "Approved")}>
              {provider.status === "Documents pending" ? "Review Docs" : "Approve"}
            </button>}</td>
        </tr>)}
      </DataTable> : <EmptyState title="No pending demo records" detail="This zone’s sample verification queue is clear." />}
    </section>
    <p role="status" className="feedback">{feedback}</p>
    <dialog className="review-dialog" ref={review} aria-labelledby="review-title">
      <div className="dialog-heading"><h2 id="review-title">Review demo documents</h2>
        <button type="button" className="icon-button" aria-label="Close review" onClick={() => review.current?.close()}><X size={19} /></button></div>
      {selected && <><p><strong>{selected.name}</strong></p><p>{selected.checks}</p>
        <p>These are sample verification checks. Changes apply to this preview session.</p>
        <button type="button" className="primary-button" onClick={() => updateProvider(selected, "Pending approval")}>Mark documents reviewed</button></>}
    </dialog>
  </AdminLayout>;
}
