"use client";

import { ChevronDown, MapPin, Pencil, Plus, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { statistics, zones } from "../data/dashboard";
import { clean, coverage, createPlace, hierarchy, levels, validateLocation, type Level, type Place } from "../data/locations";
import { useCatalog } from "./catalog-session";
import { AdminLayout } from "./admin-layout";
import { DataTable, EmptyState } from "./dashboard-ui";
import { saveAdminGeography } from "../app/admin/locations/actions";

const tabs:Record<Level,string>={City:"Cities","Service Zone":"Service zones",Locality:"Localities",Pincode:"Pincodes"};
const columns:Record<Level,string[]>={
  City:["City","State","Zones / Localities","Providers","Status"],
  "Service Zone":["City","Zone / Locality","Pincodes","Active Pros","Status"],
  Locality:["City","Locality / Zone","Pincodes","Providers","Status"],
  Pincode:["City","Locality / Zone","Pincode","Providers","Status"],
};
const size=3;

export function Locations({secured,initialPlaces,loadError}:{secured:boolean;initialPlaces?:Place[];loadError?:string}) {
  const {places:demoRows,setPlaces:setDemoRows}=useCatalog();
  const rows=secured?(initialPlaces??[]):demoRows;
  const router=useRouter();
  const [level,setLevel]=useState<Level>("Service Zone");
  const [scope,setScope]=useState("");
  const [status,filter]=useState("All");
  const [query,search]=useState("");
  const [page,setPage]=useState(1);
  const [draft,edit]=useState<Place|null>(null);
  const [parents,assign]=useState<string[]>([]);
  const [confirming,confirm]=useState(false);
  const [error,warn]=useState("");
  const [message,notify]=useState("");
  const [saving,setSaving]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const cities=rows.filter(r=>r.level==="City");
  const children=(id:string)=>rows.filter(r=>r.parent===id);
  const paths=rows.map(item=>({item,path:hierarchy(rows,item)}));
  const descendants=(id:string,kind:Level)=>paths.filter(({item,path})=>item.level===kind && path.some(r=>r.id===id)).map(r=>r.item);
  const matches=paths.filter(({item,path})=>item.level===level &&
    (!scope || path.some(r=>r.id===scope) || (level==="City" && children(item.id).some(r=>r.id===scope))) &&
    (status==="All" || (status==="Active" ? path.every(r=>r.active && !r.archived) : coverage(rows,item)===status)) &&
    [...path,...descendants(item.id,"Service Zone"),...descendants(item.id,"Locality"),...descendants(item.id,"Pincode")]
      .some(r=>(r.name+" "+r.state).toLowerCase().includes(clean(query).toLowerCase())));
  const visible=matches.slice((page-1)*size,page*size);
  const editing=!!draft?.id;
  const active=cities.filter(c=>c.active && !c.archived).length;
  function reset(next:Level, id="") {
    setLevel(next);setScope(id);setPage(1);filter("All");search("");notify("");
  }
  function open(item?:Place) {
    const selected=rows.find(r=>r.id===scope);
    const ids=item ? hierarchy(rows,item).slice(0,-1).map(r=>r.id) :
      selected ? hierarchy(rows,selected).map(r=>r.id) : [];
    assign(ids.slice(0,levels.indexOf(level)));
    edit(item??createPlace(level,""));
    warn("");confirm(false);notify("");
    dialog.current?.showModal();
  }
  async function submit() {
    if(!draft) return;
    const next={...draft,name:clean(draft.name),state:clean(draft.state),parent:parents[levels.indexOf(level)-1]??""};
    const problem=validateLocation(rows,next);
    if(problem){warn(problem);return;}
    if(!confirming){warn("");confirm(true);return;}
    if(secured){
      setSaving(true);warn("");
      try {
        await saveAdminGeography({level,id:next.id,parent:next.parent,state:next.state,name:next.name,
          active:next.active,availability:next.availability,archive:next.archived});
        reset(level);notify("Saved to the location database");router.refresh();dialog.current?.close();
      } catch(error) { warn(error instanceof Error?error.message:"Location could not be saved."); }
      finally { setSaving(false); }
      return;
    }
    const saved={...next,id:next.id||crypto.randomUUID()};
    const updated=editing?rows.map(r=>r.id===saved.id?saved:r):[...rows,saved];
    setDemoRows(updated);
    reset(level);
    const index=updated.filter(r=>r.level===level).indexOf(saved);
    setPage(Math.floor(index/size)+1);
    notify("Demo saved · "+saved.name+" · "+coverage(updated,saved));
    dialog.current?.close();
  }
  const selector=<label className="city-control loc-selector"><MapPin size={16}/>
    <select aria-label="City and zone" value={scope} onChange={e=>reset(level,e.target.value)}>
      <option value="">All cities and zones</option>
      {cities.map(c=><optgroup label={c.name+" · "+c.state} key={c.id}>
        <option value={c.id}>{c.name} · All Zones</option>
        {children(c.id).map(z=><option value={z.id} key={z.id}>{c.name} · {z.name}</option>)}
      </optgroup>)}
    </select><ChevronDown size={14}/></label>;
  const scopeRow=rows.find(r=>r.id===scope);
  const legacyZone=zones.find(z=>z===scopeRow?.name && scopeRow.parent==="ahm")??"All Zones";
  const pending=secured?0:!scopeRow || scope==="ahm" || legacyZone!=="All Zones" ? statistics[legacyZone].pending : 0;

  if(loadError) return <AdminLayout activePage="locations" secured zone="All Zones" onZoneChange={()=>{}} pending={0}>
    <section className="loc"><header className="loc-line"><div><h1>Cities, Localities &amp; Pincodes</h1></div></header>
      <p role="alert">{loadError}</p></section>
  </AdminLayout>;

  return <AdminLayout activePage="locations" secured={secured} zone={legacyZone} onZoneChange={z=>reset(level,z==="All Zones"?"":z===zones[1]?"west":"east")}
    locationSelector={selector} pending={pending}>
    <section className="loc">
      <header className="loc-line"><div><h1>Cities, Localities &amp; Pincodes</h1>
        <p>{secured?"Live location records · Service-provider/customer counts are not connected.":"Demo only · Synthetic pincodes and launch statuses do not confirm real service coverage."}</p></div>
        {!loadError&&<button className="loc-main" onClick={()=>open()}><Plus size={16}/> Add {level}</button>}
      </header>
      <div className="loc-line">
        <div className="loc-tabs">{levels.map(k=><button key={k} aria-pressed={k===level}
          onClick={()=>reset(k,scope)}>{tabs[k]} <strong>{rows.filter(r=>r.level===k).length}</strong></button>)}</div>
        <p>{active} active · {cities.filter(c=>!c.active && !c.archived).length} inactive · {cities.filter(c=>c.archived).length} archived cities</p>
      </div>
      <div className="loc-line">
        <label className="loc-search"><Search size={16}/><input type="search" aria-label="Search locations"
          placeholder="Search city, zone, locality or pincode" value={query}
          onChange={e=>{search(e.target.value);setPage(1);notify("");}}/></label>
        <select aria-label="Filter status" value={status} onChange={e=>{filter(e.target.value);setPage(1);notify("");}}>
          {["All","Active","Inactive","Live","Pilot","Disabled","Archived"].map(s=><option key={s} value={s}>{s==="All"?"All statuses":s}</option>)}
        </select>
        <button onClick={()=>reset(level)}>Reset filters</button>
      </div>
      {loadError&&<p role="alert">{loadError}</p>}{message && <div role="status">{message}</div>}
      {loadError?null:visible.length ? <>
        <DataTable label={tabs[level]} columns={columns[level]}>
          {visible.map(({item,path})=>{
            const [town,zone,area]=path;
            const localities=area?[area]:descendants(item.id,"Locality");
            const pins=descendants(item.id,"Pincode");
            const state=coverage(rows,item);
            const archived=state==="Archived";
            const counts=localities.reduce((n,r)=>{
              const serving=level!=="Service Zone" || children(r.id).some(pin=>["Live","Pilot"].includes(coverage(rows,pin)));
              return {customers:n.customers+r.customers,providers:n.providers+(serving?r.providers:0)};
            },{customers:0,providers:0});
            const editor=<button className="loc-edit" disabled={archived} aria-label={"Edit "+level+" "+item.name}
              onClick={()=>open(item)}>{item.name}{!archived && <Pencil size={13}/>}</button>;
            return <tr key={item.id}>
              <th scope="row">{level==="City"?editor:town.name}<small>{town.state}</small></th>
              <td>{level==="City"?town.state:level==="Pincode"?area.name:editor}
                {zone && <small>{area?zone.name:localities.map(r=>r.name).join(", ")||"No localities"}</small>}</td>
              <td>{level==="City"?<button className="loc-link" onClick={()=>reset("Locality",town.id)}>
                {children(town.id).length} zones · {localities.length} localities</button>:
                level==="Pincode"?editor:<>{[...new Set(pins.map(r=>r.name))].join(", ")||"No pincodes"}
                  {level==="Service Zone" && <button className="loc-link" onClick={()=>reset("Locality",item.id)}>View localities</button>}</>}</td>
              <td>{secured?"—":counts.providers}
                <small>{secured?"provider links unavailable":counts.customers+" customers"}</small></td>
              <td><span data-coverage={state}>{state}</span></td>
            </tr>;
          })}
        </DataTable>
        <footer className="loc-line"><span>Showing {(page-1)*size+1}–{(page-1)*size+visible.length} of {matches.length}</span>
          <div className="loc-tabs"><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>
            Page {page} of {Math.ceil(matches.length/size)}
            <button disabled={page*size>=matches.length} onClick={()=>setPage(page+1)}>Next</button></div>
        </footer>
      </> : <EmptyState title="No matching locations" detail="Reset filters or add a location."/>}
      <dialog className="review-dialog" ref={dialog} aria-labelledby="loc-title" onClose={()=>edit(null)}>
        {draft && <form onSubmit={e=>{e.preventDefault();submit();}}>
          <div className="loc-line"><h2 id="loc-title">{confirming?"Confirm":editing?"Edit":"Add"} {level}</h2>
            <button type="button" aria-label="Close" onClick={()=>dialog.current?.close()}><X size={16}/></button></div>
          <p>{secured?"Changes are saved to the database after authorization.":"Simulated only · Changes reset on refresh."}</p>
          {confirming ? <div><strong>{draft.archived?"Archive":editing?"Update":"Create"} {draft.name}?</strong>
            <p>{draft.archived?"All descendants will be read-only and unavailable. Associated records stay linked.":
              [...parents.map(id=>rows.find(r=>r.id===id)?.name),draft.state,draft.active?draft.availability:"Inactive"].filter(Boolean).join(" · ")}</p></div> :
            <>
              {levels.slice(0,levels.indexOf(level)).map((k,i)=>{
                const options=rows.filter(r=>r.level===k && (i===0 || r.parent===parents[i-1]) && coverage(rows,r)!=="Archived");
                return <label key={k}>{k}<select value={parents[i]??""} disabled={editing && i===0}
                  onChange={e=>{assign([...parents.slice(0,i),e.target.value]);warn("");}}>
                  <option value="">Select {k.toLowerCase()}</option>
                  {options.map(r=><option key={r.id} value={r.id}>{r.name}{i===0?" · "+r.state:""}</option>)}
                </select></label>;
              })}
              {level==="City" && <label>State<input maxLength={60} required value={draft.state} onChange={e=>edit({...draft,state:e.target.value})}/></label>}
              <label>{level==="Pincode"?"Pincode":level+" name"}<input maxLength={level==="Pincode"?12:60}
                inputMode={level==="Pincode"?"numeric":"text"} required value={draft.name}
                onChange={e=>{edit({...draft,name:e.target.value});warn("");}}/></label>
              <label className="loc-check"><input type="checkbox" checked={draft.active}
                onChange={e=>edit({...draft,active:e.target.checked})}/> {level==="City"?"Active city":"Active"}</label>
              <label>Service availability<select value={draft.availability}
                onChange={e=>edit({...draft,availability:e.target.value as Place["availability"]})}>
                <option>Live</option><option>Pilot</option><option>Disabled</option>
              </select></label>
            </>}
          {error && <div role="alert">{error}</div>}
          <div className="loc-tabs">
            {level==="City" && editing && !confirming && <button type="button" onClick={()=>{
              edit({...rows.find(r=>r.id===draft.id)!,archived:true});warn("");confirm(true);
            }}>Archive city</button>}
          <button type="button" disabled={saving} onClick={()=>dialog.current?.close()}>Cancel</button>
            <button className="loc-main" disabled={saving}>{saving?"Saving…":confirming?(secured?"Save changes":"Confirm simulation"):"Review changes"}</button>
          </div>
        </form>}
      </dialog>
    </section>
  </AdminLayout>;
}
