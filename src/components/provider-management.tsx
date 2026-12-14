"use client";

import { FlaskConical, ImageIcon, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { type Zone, statistics } from "../data/dashboard";
import { AdminLayout } from "./admin-layout";
import { DataTable, EmptyState, StatCard } from "./dashboard-ui";
import { setProviderVisibility } from "../app/admin/providers/actions";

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

export type ProviderDirectoryRow={
  id:string;name:string;kind:"worker"|"professional"|"business";accountStatus:string;providerStatus:string;
  available:boolean;visible:boolean;onboarding:number;createdAt:string;
};

export function ProviderManagement({secured,initialProviders,loadError}:{secured:boolean;initialProviders?:ProviderDirectoryRow[];loadError?:string}) {
  if(secured) return <LiveProviderManagement rows={initialProviders??[]} loadError={loadError}/>;
  return <ProviderDemo />;
}

function LiveProviderManagement({rows,loadError}:{rows:ProviderDirectoryRow[];loadError?:string}) {
  const [type,setType]=useState("all");
  const [status,setStatus]=useState("all");
  const [query,setQuery]=useState("");
  const [busy,setBusy]=useState("");
  const [error,setError]=useState(loadError??"");
  const [message,setMessage]=useState("");
  const [providers,setProviders]=useState(rows);
  const router=useRouter();
  const scoped=providers.filter(p=>(type==="all" || (type==="business"?p.kind==="business":p.kind!=="business")) &&
    (status==="all" || (status==="visible"?p.visible:!p.visible)) &&
    (p.name.toLowerCase().includes(query.trim().toLowerCase()) || p.id.toLowerCase().includes(query.trim().toLowerCase())));
  async function toggle(row:ProviderDirectoryRow){
    setBusy(row.id);setError("");
    try{
      await setProviderVisibility(row.id,!row.visible);
      setProviders(previous=>previous.map(item=>item.id===row.id?{...item,visible:!item.visible}:item));
      setMessage(`${row.name} marketplace visibility updated.`);
      router.refresh();
    }catch(e){setError(e instanceof Error?e.message:"Visibility could not be updated.");}
    finally{setBusy("");}
  }
  const active=providers.filter(p=>p.accountStatus==="active"&&p.providerStatus==="active").length;
  return <AdminLayout activePage="providers" secured zone="All Zones" onZoneChange={()=>{}} pending={0}
    locationSelector={<span className="city-control">All service areas</span>}>
    <div className="page-heading provider-heading"><div><h1>Provider Availability &amp; Directory</h1>
      <p>Live provider records · Visibility changes require an authorized AAL2 administrator.</p></div></div>
    <dl className="stat-grid provider-stats">
      <StatCard label="Providers" value={String(providers.length)} detail="Current directory page" />
      <StatCard label="Active Accounts" value={String(active)} detail="Provider and owner active" />
      <StatCard label="Marketplace Visible" value={String(providers.filter(p=>p.visible).length)} detail="Visibility flag only" />
      <StatCard label="Setup Incomplete" value={String(providers.filter(p=>p.onboarding<100).length)} detail="Onboarding progress" />
    </dl>
    <div className="provider-toolbar">
      <div className="provider-filters" role="group" aria-label="Provider type">
        {[ ["All","all"],["Individuals","individual"],["Businesses","business"] ].map(([label,value])=><button key={value} aria-pressed={type===value} onClick={()=>setType(value)}>{label}</button>)}
      </div>
      <div className="provider-filters" role="group" aria-label="Marketplace visibility">
        {[ ["All visibility","all"],["Visible","visible"],["Hidden","hidden"] ].map(([label,value])=><button key={value} aria-pressed={status===value} onClick={()=>setStatus(value)}>{label}</button>)}
      </div>
      <label className="provider-result"><Search size={16}/><input type="search" aria-label="Search providers" placeholder="Search name or ID" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <p>Showing {scoped.length} of {providers.length} loaded records</p>
    </div>
    {error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    {loadError ? null : scoped.length ? <DataTable columns={["Provider","Type","Account / Provider status","Onboarding","Marketplace visibility"]} label="Live provider directory">
      {scoped.map(row=><tr key={row.id}>
        <th scope="row"><div className="provider-identity"><span className="provider-avatar"><ImageIcon size={17}/></span><div>{row.name}<small>{row.id}</small></div></div></th>
        <td>{row.kind==="business"?"Business":row.kind==="professional"?"Professional":"Worker"}</td>
        <td>{row.accountStatus} / {row.providerStatus}</td>
        <td>{row.onboarding}%</td>
        <td><button className="provider-secondary" disabled={busy===row.id || row.accountStatus!=="active" || row.providerStatus!=="active"}
          onClick={()=>toggle(row)}>{busy===row.id?"Saving…":row.visible?"Hide from marketplace":"Show in marketplace"}</button></td>
      </tr>)}
    </DataTable>:<EmptyState title="No providers found" detail="Change the type, visibility or search filters."/>}
  </AdminLayout>;
}

function ProviderDemo() {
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

  return <AdminLayout activePage="providers" secured={false} zone={zone} onZoneChange={setZone} pending={statistics[zone].pending}>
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
