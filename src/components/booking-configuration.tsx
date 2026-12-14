"use client";

import { ChevronDown, MapPin, Plus, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { compatible, liveZones, newService, rulesError, rupees, serviceError, type Service } from "../data/booking";
import { statistics } from "../data/dashboard";
import { AdminLayout } from "./admin-layout";
import { AdminUnavailable } from "./admin-unavailable";
import { useCatalog } from "./catalog-session";
import { EmptyState } from "./dashboard-ui";

const toggle=(ids:string[],id:string)=>ids.includes(id)?ids.filter(v=>v!==id):[...ids,id];
type Mode="publish"|"discard"|"edit"|"save"|"toggle";

export function BookingConfiguration({secured}:{secured:boolean}) {
  if (secured) return <AdminUnavailable activePage="booking" title="Service & Booking Configuration"
    detail="The service and booking schema candidate is not deployed, so live configuration and rule publishing are unavailable." />;
  return <BookingConfigurationPreview />;
}

function BookingConfigurationPreview() {
  const {rows,items,places,services,setServices,rules,setRules}=useCatalog();
  const [draft,change]=useState(rules);
  const [service,setService]=useState<Service|null>(null);
  const [mode,setMode]=useState<Mode>("edit");
  const [query,search]=useState("");
  const [category,filter]=useState("");
  const [scope,select]=useState("");
  const [status,setStatus]=useState("");
  const [error,warn]=useState("");
  const [message,notify]=useState("");
  const modal=useRef<HTMLDialogElement>(null);
  const zones=places.filter(p=>p.level==="Service Zone");
  const live=liveZones(places);
  const roots=rows.filter(c=>!c.parent);
  const location=(id:string)=>places.find(p=>p.id===id)?.name;
  const zoneName=(id:string)=>location(places.find(p=>p.id===id)?.parent??"")+" · "+location(id);
  const problem=(s:Service)=>serviceError(s,rows,items,places);
  const state=(s:Service)=>!s.active?"Inactive":problem(s)?"Blocked":"Active";
  const visible=services.filter(s=>(!scope||s.zones.includes(scope)) && (!category||s.category===category) &&
    (!status||state(s)===status) && [s.name,s.description,...s.skills.map(id=>items.find(d=>d.id===id)?.name)]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const pending=scope==="west"?statistics["West Zone"].pending:scope==="east"?statistics["East Zone"].pending:scope?0:statistics["All Zones"].pending;
  const selector=<label className="city-control bk-scope"><MapPin size={16}/>
    <select aria-label="City and zone" value={scope} onChange={e=>select(e.target.value)}>
      <option value="">All cities and zones</option>{zones.map(z=><option value={z.id} key={z.id}>{zoneName(z.id)}</option>)}
    </select><ChevronDown size={14}/></label>;

  function open(next:Mode,item:Service|null=null) {
    notify("");warn("");
    if (next==="publish" && rulesError(draft)) {warn(rulesError(draft));return;}
    setMode(next);setService(item);modal.current?.showModal();
  }
  function update(part:Partial<Service>) {
    if(service) setService({...service,...part});
    warn("");
  }
  function apply() {
    if(mode==="publish") {setRules(draft);notify("Demo rules published for this session.");}
    else if(mode==="discard"){change(rules);notify("Unpublished changes discarded.");}
    else if(service){
      const issue=problem(service);
      if(issue && !(mode==="toggle" && !service.active)){warn(issue);return;}
      if(mode==="edit"){setMode("save");return;}
      const saved={...service,name:service.name.trim(),id:service.id||crypto.randomUUID()};
      setServices(service.id?services.map(s=>s.id===saved.id?saved:s):[saved,...services]);
      filter("");search("");setStatus("");select("");
      notify("Demo saved · "+saved.name+" · "+state(saved));
    }
    modal.current?.close();
  }

  function rule(key:"commission"|"fee"|"gst"|"late",label:string) {
    const percent=key==="commission"||key==="gst";
    return <label>{label}<span className="bk-unit">{!percent && "₹"}<input aria-label={label} inputMode="decimal"
      value={draft[key]} onChange={e=>{change({...draft,[key]:e.target.value});warn("");notify("");}}/>{percent && "%"}</span></label>;
  }
  function field(key:"name"|"rate"|"minimum"|"duration"|"acceptance"|"expiry"|"advance"|"notice"|"slots",label:string) {
    return <label>{label}<input value={service?.[key]??""} maxLength={key==="slots"?500:100}
      inputMode={key==="name"||key==="slots"?"text":"decimal"} onChange={e=>update({[key]:e.target.value})}/></label>;
  }
  function check(key:"instant"|"scheduled"|"provider"|"reschedule"|"active",label:string) {
    return <label className="bk-check"><input type="checkbox" checked={service?.[key]??false}
      onChange={e=>update(key==="scheduled"&&!e.target.checked?{scheduled:false,reschedule:false}:{[key]:e.target.checked})}/>{label}</label>;
  }
  const dirty=JSON.stringify(draft)!==JSON.stringify(rules);
  const skills=service?items.filter(d=>d.kind==="Skill" && (compatible(service,d)||service.skills.includes(d.id))):[];
  const attributes=service?items.filter(d=>d.kind==="Attribute" && compatible(service,d)):[];
  return <AdminLayout secured={false} activePage="booking" zone="All Zones" onZoneChange={()=>select("")}
    pending={pending} locationSelector={selector}>
    <section className="bk">
      <header className="bk-row"><div><h1>Service &amp; Booking Configuration</h1>
        <p>Demo only · Global fees, taxes and booking rules reset on refresh. No payments are processed.</p></div>
        <div className="bk-actions">
          {dirty && <button onClick={()=>open("discard")}>Discard changes</button>}
          <button className="bk-primary" onClick={()=>open("publish")}>Publish Rules</button>
        </div>
      </header>
      {message && <div role="status">{message}</div>}
      {error && !service && <div role="alert">{error}</div>}
      <article><h2>Commissions, Fees &amp; Taxes</h2>
        <div className="bk-fields three">
          {rule("commission","Default Platform Commission")}
          {rule("fee","Convenience Fee (Customer)")}
          {rule("gst","Default GST on Services")}
        </div>
      </article>
      <article><h2>Cancellation &amp; Payment Rules</h2>
        <div className="bk-fields">
          <label>Free Cancellation Window<select value={draft.window} onChange={e=>{change({...draft,window:e.target.value});notify("");}}>
            {[0,1,2,4,6,12,24,48].map(h=><option value={h} key={h}>{h?"Up to "+h+" hour"+(h===1?"":"s")+" before slot":"Until slot starts"}</option>)}
          </select></label>
          {rule("late","Late Cancellation Fee")}
        </div>
        <label className="bk-check"><input type="checkbox" checked={draft.approval}
          onChange={e=>{change({...draft,approval:e.target.checked});notify("");}}/>Require customer approval before finalizing provider-added extra charges</label>
      </article>
      <article>
        <div className="bk-row"><h2>Service configurations</h2><button onClick={()=>open("edit",newService())}><Plus size={15}/> Add service</button></div>
        <div className="bk-search">
          <span className="bk-unit"><Search size={16}/><input type="search" aria-label="Search services" placeholder="Search services or skills" value={query} onChange={e=>search(e.target.value)}/></span>
          <select aria-label="Filter category" value={category} onChange={e=>filter(e.target.value)}>
            <option value="">All categories</option>{roots.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select aria-label="Filter status" value={status} onChange={e=>setStatus(e.target.value)}>
            <option value="">All statuses</option>{["Active","Inactive","Blocked"].map(s=><option key={s}>{s}</option>)}</select>
        </div>
        {!visible.length && <EmptyState title="No matching services" detail="Check your search, category, status or zone."/>}
        {visible.map(s=><div key={s.id} className="bk-service">
          <div><strong>{s.name}</strong><p>{rows.find(r=>r.id===s.category)?.name} · {s.duration} min</p>
            {state(s)==="Blocked" && <p className="bk-warning">{problem(s)}</p>}</div>
          <div>{rupees.format(Number(s.rate))} · {s.pricing}<p>{s.zones.map(zoneName).join(", ")||"No coverage"}</p></div>
          <span data-state={state(s)}>{state(s)}</span>
          <div className="bk-actions"><button aria-label={"Edit "+s.name} onClick={()=>open("edit",s)}>Edit</button>
            <button aria-label={(s.active?"Deactivate ":"Activate ")+s.name} onClick={()=>open("toggle",{...s,active:!s.active})}>{s.active?"Deactivate":"Activate"}</button>
          </div>
        </div>)}
      </article>
      <dialog className="review-dialog" ref={modal} aria-labelledby="bk-title" onClose={()=>{setService(null);warn("");}}>
        <form onSubmit={e=>{e.preventDefault();apply();}}>
          <div className="bk-row"><h2 id="bk-title">{mode==="edit"?(service?.id?"Edit service":"Add service"):mode==="publish"?"Publish demo rules?":
            mode==="discard"?"Discard unpublished rules?":mode==="toggle"?(service?.active?"Activate service?":"Deactivate service?"):"Save service configuration?"}</h2>
            <button type="button" aria-label="Close" onClick={()=>modal.current?.close()}><X size={16}/></button></div>
          {mode==="edit" && service ? <>
            <p>Simulated service · Changes reset on refresh.</p>
            {field("name","Service name")}
            <label>Description<textarea maxLength={500} value={service.description} onChange={e=>update({description:e.target.value})}/></label>
            <div className="bk-fields">
              <label>Category<select value={service.category} onChange={e=>update({category:e.target.value,child:"",skills:[]})}>
                <option value="">Choose category</option>{roots.map(c=><option disabled={c.status!=="Active"} key={c.id} value={c.id}>{c.name}</option>)}</select></label>
              <label>Subcategory<select value={service.child} onChange={e=>update({child:e.target.value,skills:[]})}>
                <option value="">Choose subcategory</option>{rows.filter(c=>c.parent===service.category).map(c=><option disabled={c.status!=="Active"} key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            </div>
            <fieldset><legend>Required skills</legend>
              {!skills.length && <p>No matching skills.</p>}
              {skills.map(d=><label key={d.id} className="bk-check"><input type="checkbox" checked={service.skills.includes(d.id)}
                onChange={()=>update({skills:toggle(service.skills,d.id)})}/>{d.name}{!compatible(service,d) && " (unavailable)"}</label>)}
              {attributes.length>0 && <p>Attributes · {attributes.map(a=>a.name+(a.required?" (required)":"")).join(", ")}</p>}
            </fieldset>
            <div className="bk-fields">
              <label>Pricing<select value={service.pricing} onChange={e=>update({pricing:e.target.value as Service["pricing"]})}><option>Fixed</option><option>Hourly</option></select></label>
              {field("rate","Price (₹)")}{field("minimum","Minimum booking (₹)")}{field("duration","Duration (minutes)")}
            </div>
            <fieldset><legend>City and zone availability</legend>
              {zones.map(z=>{
                const enabled=live.some(r=>r.id===z.id);
                return <label className="bk-check" key={z.id}><input type="checkbox" disabled={!enabled&&!service.zones.includes(z.id)}
                  checked={service.zones.includes(z.id)} onChange={()=>update({zones:toggle(service.zones,z.id)})}/>
                  {zoneName(z.id)}{!enabled && " (unavailable)"}</label>;
              })}
              <p>Only live locality and pincode mappings qualify within selected zones.</p>
            </fieldset>
            <fieldset><legend>Booking rules</legend>
              {check("instant","Instant booking")}{check("scheduled","Scheduled booking")}
              {check("provider","Require available provider")}
              {service.scheduled && check("reschedule","Allow rescheduling")}
            </fieldset>
            <div className="bk-fields">
              {field("acceptance","Acceptance (minutes)")}{field("expiry","Expiry (minutes)")}
              {service.scheduled && <>{field("advance","Advance window (days)")}{field("notice","Minimum notice (minutes)")}</>}
            </div>
            {service.scheduled && field("slots","Slot starts (HH:MM, local time, comma-separated)")}
            {check("active","Active service")}
          </> : <div>
            {service && <strong>{service.name} · {rupees.format(Number(service.rate))} · {service.pricing}</strong>}
            {mode==="publish" && <p>Commission {draft.commission}% · Convenience fee {rupees.format(Number(draft.fee))} · GST {draft.gst}% · Free cancellation until {draft.window}h before slot · Late fee {rupees.format(Number(draft.late))} · Extra charge approval {draft.approval?"required":"off"}</p>}
            <p>Demo only. No live rules or payments will change.</p></div>}
          {error && service && <div role="alert">{error}</div>}
          <div className="bk-actions">
            {mode==="save" && <button type="button" onClick={()=>setMode("edit")}>Back to edit</button>}
            <button type="button" onClick={()=>modal.current?.close()}>{mode==="edit"?"Discard":"Cancel"}</button>
            <button className="bk-primary">{mode==="edit"?"Review changes":"Confirm simulation"}</button>
          </div>
        </form>
      </dialog>
    </section>
  </AdminLayout>;
}
