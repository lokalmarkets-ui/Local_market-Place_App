"use client";

import { FlaskConical, ImageIcon, X } from "lucide-react";
import { useRef, useState } from "react";
import { type Zone, statistics } from "../data/dashboard";
import { AdminLayout } from "./admin-layout";
import { DataTable, EmptyState, StatCard } from "./dashboard-ui";

const providers = [
  { id: "PRO-4410", name: "Ramesh Patel", type: "Freelance", trade: "Electrical & AC",
    rating: "4.9", zone: "East Zone", online: true, minutes: 134, lastOnline: "Active just now", autoOffline: false },
  { id: "BIZ-2091", name: "Rajesh Electrical Services", type: "Business", trade: "Electrical & Wiring",
    rating: "4.8", zone: "West Zone", online: false, minutes: 220, lastOnline: "Today, 10:15 AM", autoOffline: true },
] as const;

const types = [
  { label: "All", value: "all" }, { label: "Freelance", value: "Freelance" }, { label: "Businesses", value: "Business" },
] as const;
const availability = [
  { label: "All Status", value: "all" }, { label: "Online Now", value: "online" },
  { label: "Currently Offline", value: "offline" },
] as const;
type Provider = (typeof providers)[number];
const columns = ["Provider", "Primary Trade", "Online Status & Duration", "Last Online", "Visibility Control"];

function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

export function ProviderManagement({ secured }: { secured: boolean }) {
  const [zone, setZone] = useState<Zone>("All Zones");
  const [type, setType] = useState<(typeof types)[number]["value"]>("all");
  const [status, setStatus] = useState<(typeof availability)[number]["value"]>("all");
  const [overrides, setOverrides] = useState<Partial<Record<Provider["id"], boolean>>>({});
  const [selected, setSelected] = useState<Provider>();
  const [announcement, setAnnouncement] = useState("");
  const details = useRef<HTMLDialogElement>(null);

  const isOnline = (provider: Provider) => overrides[provider.id] ?? provider.online;
  const inZone = providers.filter(provider => zone === "All Zones" || provider.zone === zone);
  const inType = inZone.filter(provider => type === "all" || provider.type === type);
  const online = inType.filter(isOnline);
  const visible = inType.filter(provider => status === "all" || isOnline(provider) === (status === "online"));
  const average = inType.length ? Math.round(inType.reduce((sum, provider) => sum + provider.minutes, 0) / inType.length) : 0;

  function changeVisibility(provider: Provider) {
    const next = !isOnline(provider);
    setOverrides(previous => ({ ...previous, [provider.id]: next }));
    setAnnouncement(`${provider.name} is now ${next ? "online" : "offline"} in this demo.`);
  }

  return <AdminLayout activePage="providers" secured={secured} zone={zone} onZoneChange={setZone} pending={statistics[zone].pending}>
    <div className="page-heading provider-heading">
      <div>
        <h1>Provider Availability &amp; Directory</h1>
        <p>Monitor online duration and manage visibility for freelance and business providers.</p>
      </div>
      <div className="provider-types" role="group" aria-label="Provider type">
        {types.map(option => <button key={option.value} type="button" aria-pressed={type === option.value}
          onClick={() => setType(option.value)}>
          {option.label} ({inZone.filter(provider => option.value === "all" || provider.type === option.value).length})
        </button>)}
      </div>
    </div>
    <dl className="stat-grid provider-stats">
      <StatCard label="Online Now" value={String(online.length)} detail="Visible in Online Now filter" />
      <StatCard label="Currently Offline" value={String(inType.length - online.length)} detail="Existing bookings preserved" />
      <StatCard label="Avg Online Duration" value={duration(average)} detail="Today per provider" revenue />
      <StatCard label="Auto-Offline (24h)" value={String(inType.filter(provider => provider.autoOffline).length)} detail="Idle timeout triggered" />
    </dl>
    <div className="provider-toolbar">
      <div className="provider-filters" role="group" aria-label="Availability">
        {availability.map(option => <button key={option.value} type="button" aria-pressed={status === option.value}
          onClick={() => setStatus(option.value)}>{option.label}</button>)}
      </div>
      <div className="provider-result">
        <span className="preview-label"><FlaskConical size={14} aria-hidden="true" /> Local demo data</span>
        <p>Showing {visible.length} {visible.length === 1 ? "provider" : "providers"}</p>
      </div>
    </div>
    <p className="sr-only" role="status">{announcement}</p>
    <section className="activity provider-directory" aria-label="Provider directory">
      {visible.length ? <DataTable columns={columns} label="Provider availability records">
        {visible.map(provider => <tr key={provider.id}>
          <th scope="row"><div className="provider-identity">
            <span className="provider-avatar"><ImageIcon size={17} aria-hidden="true" /></span>
            <div>{provider.name}<small className="provider-checks">{provider.id} · {provider.type} · {provider.rating} ★</small></div>
          </div></th>
          <td>{provider.trade}</td>
          <td><span className={`status ${isOnline(provider) ? "approved" : "provider-offline"}`}>
            {isOnline(provider) && <span aria-hidden="true" />}
            {isOnline(provider) ? `Online Now · ${duration(overrides[provider.id] ? 0 : provider.minutes)}` : "Currently Offline"}
          </span></td>
          <td className="provider-last-online">{isOnline(provider) || provider.id in overrides ? "Just now" : provider.lastOnline}</td>
          <td><div className="provider-actions">
            <button className="provider-secondary" type="button" onClick={() => changeVisibility(provider)}>
              {isOnline(provider) ? "Force Offline" : "Set Online"}
            </button>
            <button className="provider-primary" type="button" aria-label={`Manage ${provider.name}`}
              onClick={() => { setSelected(provider); details.current?.showModal(); }}>Manage</button>
          </div></td>
        </tr>)}
      </DataTable> : <EmptyState title="No providers found" detail="Change the zone, provider type, or availability filter." />}
    </section>
    <dialog className="provider-dialog" ref={details} aria-labelledby="provider-dialog-title" onClose={() => setSelected(undefined)}>
      <header className="dialog-heading"><h2 id="provider-dialog-title">Manage provider</h2>
        <button className="icon-button" type="button" aria-label="Close provider details" onClick={() => details.current?.close()}>
          <X size={19} aria-hidden="true" />
        </button>
      </header>
      {selected && <>
        <h3>{selected.name}</h3>
        <p>{selected.id} · {selected.type} · {selected.zone}</p>
        <p>{selected.trade} · {selected.rating} ★</p>
        <p>{isOnline(selected) ? "Online Now" : "Currently Offline"} · Local demo profile</p>
        <button className="primary-button" type="button" onClick={() => changeVisibility(selected)}>
          {isOnline(selected) ? "Force Offline" : "Set Online"}
        </button>
      </>}
    </dialog>
  </AdminLayout>;
}
