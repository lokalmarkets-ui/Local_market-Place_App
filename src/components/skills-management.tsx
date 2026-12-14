"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, X } from "lucide-react";
import { normalizeName, states, type Category } from "../data/categories";
import { statistics, type Zone } from "../data/dashboard";
import { blank, choice, types, validate, type Definition } from "../data/skills";
import { AdminLayout } from "./admin-layout";
import { useCatalog } from "./catalog-session";
import { EmptyState } from "./dashboard-ui";
import { persistSkillDefinition } from "../app/admin/skills/actions";

type Action = "Add"|"Edit"|"Activate"|"Deactivate"|"Archive";
const size=5;
const kinds = ["Skill","Attribute"] as const;

export function SkillsManagement({secured,initialRows,initialItems,loadError}:{secured:boolean;initialRows?:Category[];initialItems?:Definition[];loadError?:string}) {
  const {rows,items,setItems}=useCatalog();
  const sourceRows=secured?(initialRows??[]):rows;
  const sourceItems=secured?(initialItems??[]):items;
  const router=useRouter();
  const [zone,setZone]=useState<Zone>("All Zones");
  const [category,filter]=useState("");
  const [status,setStatus]=useState("Total");
  const [query,search]=useState("");
  const [pages,setPages]=useState({Skill:1,Attribute:1});
  const [draft,setDraft]=useState<Definition|null>(null);
  const [action,setAction]=useState<Action>("Add");
  const [error,warn]=useState("");
  const [message,notify]=useState("");
  const [saving,setSaving]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const roots=sourceRows.filter(c=>!c.parent);
  const available=roots.filter(c=>c.status!=="Archived");
  const get=(id:string)=>sourceRows.find(c=>c.id===id);
  const blocked=(r:Definition)=>get(r.category)?.status==="Archived" || get(r.child)?.status==="Archived";
  const scope=sourceItems.filter(r=>!category || category===r.category);
  const skills=scope.filter(r=>r.kind==="Skill");
  const filtered=scope.filter(r=>(status==="Total" || status===r.status) &&
    [r.name,r.description,get(r.category)?.name,get(r.child)?.name,...r.options].join(" ").toLowerCase().includes(normalizeName(query).toLowerCase()));
  const editing=action==="Add" || action==="Edit";
  const group=draft ? sourceItems.filter(i=>i.kind===draft.kind) : [];
  const position=action==="Add" ? group.length+1 : group.findIndex(i=>i.id===draft?.id)+1;
  const reset=()=>{setPages({Skill:1,Attribute:1});notify("");};

  function open(kind:Definition["kind"], item?:Definition) {
    setDraft(item ?? {...blank(kind,category || available[0]?.id || ""),id:crypto.randomUUID()});
    setAction(item?"Edit":"Add");
    notify("");warn("");
    dialog.current?.showModal();
  }

  async function save(form:FormData) {
    if (!draft) return;
    const next:Definition=editing ? {...draft,name:normalizeName(String(form.get("name"))),
      description:String(form.get("description")).trim(),
      required:secured && draft.kind==="Attribute" && !!draft.entityId ? draft.required : form.has("required"),
      options:secured && draft.kind==="Attribute" && !!draft.entityId ? draft.options :
        choice(draft.type) ? String(form.get("options")).trim().split(/\r?\n/).map(normalizeName) : []}
      : {...sourceItems.find(i=>i.id===draft.id)!,status:action==="Activate"?"Active":action==="Deactivate"?"Inactive":"Archived"};
    const order=editing ? Number(form.get("order")) : position;
    const problem=validate(next,sourceItems,sourceRows);
    if(problem){warn(problem);return;}
    const updated=group.filter(r=>r.id!==next.id);
    if(!Number.isInteger(order) || order<1 || order>updated.length+1){warn("Choose a valid order.");return;}
    updated.splice(order-1,0,next);
    if(secured){
      setSaving(true);
      try{await persistSkillDefinition({...next,position:order});}
      catch(e){warn(e instanceof Error?e.message:"Unable to save changes.");setSaving(false);return;}
      setSaving(false);
    }else setItems([...sourceItems.filter(r=>r.kind!==next.kind),...updated]);
    filter("");search("");setStatus("Total");
    setPages({Skill:1,Attribute:1,[next.kind]:Math.ceil(order/size)});
    notify(secured?"Saved to catalog":"Demo saved");
    dialog.current?.close();
    if(secured) router.refresh();
  }
  const addDisabled=!available.length || get(category)?.status==="Archived";
  if(secured && loadError) return <AdminLayout activePage="skills" secured={secured} zone={zone} onZoneChange={setZone} pending={statistics[zone].pending}>
    <section className="skills"><h1>Skills &amp; Service Attributes</h1><p role="alert">{loadError}</p></section>
  </AdminLayout>;
  return <AdminLayout activePage="skills" secured={secured} zone={zone} onZoneChange={setZone} pending={statistics[zone].pending}>
    <section className="skills">
      <header className="sk-line"><div><h1>Skills &amp; Service Attributes</h1>
        <p>Manage skill tags for provider matching and job filters. {secured?"Live database records · Provider totals pending":"Demo only · Changes reset on refresh."}</p></div>
        <button className="sk-red" disabled={addDisabled} onClick={()=>open("Skill")}><Plus size={16}/> Add Skill Tag</button>
      </header>
      <div className="sk-line">
        <label className="sk-search"><Search size={16}/><input type="search" aria-label="Search skills and attributes"
          placeholder="Search skills and attributes" value={query} onChange={e=>{search(e.target.value);reset();}}/></label>
        <select aria-label="Filter by category" value={category} onChange={e=>{filter(e.target.value);reset();}}>
          <option value="">All categories</option>{roots.map(r=><option key={r.id} value={r.id}>{r.name}{r.status==="Archived"?" (archived)":""}</option>)}
        </select>
        <div className="sk-wrap" aria-label="Filter both panels by status">
          {["Total",...states].map(s=><button key={s} aria-pressed={s===status} onClick={()=>{setStatus(s);reset();}}>
            {s} {skills.filter(r=>s==="Total" || s===r.status).length}</button>)}
        </div>
      </div>
      {message && <div role="status">{message}</div>}
      {addDisabled && <p>Archived categories are read-only. Select an available category to add records.</p>}
      <div className="sk-grid">
        {kinds.map(kind=>{
          const isSkill=kind==="Skill";
          const results=filtered.filter(r=>r.kind===kind);
          const page=pages[kind];
          const list=results.slice((page-1)*size,page*size);
          const total=Math.ceil(results.length/size);
          const common=list.length && list.every(r=>r.category===list[0].category) ? get(list[0].category)?.name : "";
          return <article key={kind} aria-label={kind+" list"}>
            <h2>{isSkill ? (common ? common+" Taxonomy" : "Skill Tags") : "Service Attributes & Requirements"}</h2>
            {isSkill && list.length>0 && <div className="sk-wrap">{list.map(r=>
              <button className="sk-tag" key={r.id} data-status={r.status} onClick={()=>open(kind,r)}>{r.name}</button>)}</div>}
            {!list.length && <EmptyState title={isSkill?"No skills found":"No attributes found"} detail="Try a different category, search or status."/>}
            {list.map(r=><button className="sk-entry" key={r.id} aria-label={"Inspect "+r.name} onClick={()=>open(kind,r)}>
              <span><strong>{sourceItems.filter(i=>i.kind===kind).indexOf(r)+1}. {r.name}</strong>
                <small>{get(r.category)?.name}{r.child && " / "+get(r.child)?.name} · {isSkill ? secured?"Provider totals pending":r.providers+" providers" : r.type}
                {r.options.length>0 && " · "+r.options.length+" options"}</small></span>
              <b data-status={blocked(r)?"Archived":r.status}>{blocked(r)?"Parent archived":r.status!=="Active" || isSkill ? r.status : r.required?"Mandatory":"Optional"}</b>
            </button>)}
            <footer className="sk-line">
              {!isSkill && <button className="sk-add" disabled={addDisabled} onClick={()=>open(kind)}><Plus size={14}/> Add Attribute</button>}
              {total>1 && <div className="sk-wrap">
                <button aria-label={"Previous "+kind+" page"} disabled={page===1} onClick={()=>setPages({...pages,[kind]:page-1})}>Previous</button>
                {page} / {total}
                <button aria-label={"Next "+kind+" page"} disabled={page===total} onClick={()=>setPages({...pages,[kind]:page+1})}>Next</button>
              </div>}
            </footer>
          </article>;
        })}
      </div>
      <dialog ref={dialog} className="review-dialog" aria-labelledby="sk-title" onClose={()=>setDraft(null)}>
        {draft && <form key={draft.id+action} onSubmit={e=>{e.preventDefault();save(new FormData(e.currentTarget));}}>
          <div className="sk-line"><h2 id="sk-title">{draft.status==="Archived" || blocked(draft)?"View":action} {draft.kind}</h2>
            <button type="button" aria-label="Close" onClick={()=>dialog.current?.close()}><X size={16}/></button></div>
          <p>{secured?"Protected catalog · ":"Demo only · "}{draft.kind==="Skill"?(secured?"Provider totals pending":draft.providers+" associated providers"):"Service configuration"}</p>
          {editing ? <fieldset disabled={draft.status==="Archived" || blocked(draft)}>
            <label>Name<input name="name" required maxLength={60} defaultValue={draft.name} onChange={()=>warn("")}/></label>
            <label>Description<textarea name="description" maxLength={180} defaultValue={draft.description}/></label>
            <label>Category<select required disabled={secured && draft.kind==="Attribute" && !!draft.entityId} value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value,child:""})}>
              {roots.map(r=><option key={r.id} value={r.id} disabled={r.status==="Archived"}>{r.name}</option>)}</select></label>
            <label>Subcategory<select disabled={secured && draft.kind==="Attribute" && !!draft.entityId} value={draft.child} onChange={e=>setDraft({...draft,child:e.target.value})}>
              <option value="">All subcategories</option>
              {sourceRows.filter(r=>r.parent===draft.category).map(r=><option key={r.id} value={r.id} disabled={r.status==="Archived"}>{r.name}</option>)}
            </select></label>
            {draft.kind==="Attribute" && <>
              <label>Field type<select disabled={secured && !!draft.entityId} value={draft.type} onChange={e=>setDraft({...draft,type:e.target.value as Definition["type"]})}>
                {types.map(t=><option key={t}>{t}</option>)}</select></label>
              {choice(draft.type) && <label>Options (one per line)<textarea name="options" disabled={secured && !!draft.entityId} defaultValue={draft.options.join("\n")} onChange={()=>warn("")}/></label>}
              <label className="sk-check"><input name="required" type="checkbox" disabled={secured && !!draft.entityId} defaultChecked={draft.required}/> Required</label>
            </>}
            <label>Display order<input type="number" name="order" required min={1} max={group.length+Number(action==="Add")} defaultValue={position}/></label>
          </fieldset> : <strong>{action} {draft.name}? Existing associations will be retained.</strong>}
          {error && <div role="alert">{error}</div>}
          {draft.status!=="Archived" && !blocked(draft) && <div className="sk-wrap">
            {action==="Edit" && ([draft.status==="Active"?"Deactivate":"Activate","Archive"] as const).map(a=>
              <button key={a} type="button" onClick={()=>{setDraft(sourceItems.find(r=>r.id===draft.id)!);setAction(a);warn("");}}>{a}</button>)}
            <button type="button" onClick={()=>dialog.current?.close()}>Cancel</button>
            <button className="sk-red" disabled={saving}>{saving?"Saving…":editing?(secured?"Save changes":"Save demo"):"Confirm "+action.toLowerCase()}</button>
          </div>}
        </form>}
      </dialog>
    </section>
  </AdminLayout>;
}
