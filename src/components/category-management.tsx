"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, Pencil, Plus, Search, X } from "lucide-react";
import { AdminLayout } from "./admin-layout";
import { DataTable, EmptyState } from "./dashboard-ui";
import { colors, icons, normalizeName, saveCategory, states, type Category } from "../data/categories";
import { useCatalog } from "./catalog-session";
import { statistics, type Zone } from "../data/dashboard";
import { persistCatalogCategory } from "../app/admin/categories/actions";

const size = 6;
type Action = "Add" | "Edit" | "Activate" | "Deactivate" | "Archive";

export function CategoryManagement({secured,initialRows,loadError}: {secured:boolean;initialRows?:Category[];loadError?:string}) {
  const {rows,setRows} = useCatalog();
  const sourceRows = secured ? (initialRows ?? []) : rows;
  const router = useRouter();
  const [zone,setZone] = useState<Zone>("All Zones");
  const [parent,setParent] = useState<Category|null>(null);
  const [page,setPage] = useState(1);
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("Total");
  const [message,notify] = useState("");
  const [error,warn] = useState("");
  const [action,setAction] = useState<Action>("Add");
  const [draft,setDraft] = useState<Category|null>(null);
  const [saving,setSaving] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const siblings = sourceRows.filter(r => r.parent === (parent?.id ?? null));
  const children = (r:Category) => sourceRows.filter(c => c.parent === r.id);
  const matches = siblings.filter(r => (filter==="Total" || filter===r.status) &&
    [r.name,r.description,...children(r).map(c => c.name)].join(" ").toLowerCase().includes(normalizeName(query).toLowerCase()));
  const pages = Math.max(1, Math.ceil(matches.length/size));
  const visible = matches.slice((page-1)*size,page*size);
  const subject = parent ? "Subcategory" : "Service Category";
  const locked = parent?.status==="Archived";
  const editing = action==="Add" || action==="Edit";
  const position = draft && action!=="Add" ? siblings.findIndex(r => r.id===draft.id)+1 : siblings.length+1;

  function reset(next:Category|null) {
    setParent(next); setQuery(""); setFilter("Total"); setPage(1); notify("");
  }
  function open(kind:Action, row?:Category) {
    setDraft(row ?? {id:crypto.randomUUID(), parent:parent?.id ?? null, name:"", description:"",
      icon:parent?.icon ?? "Electrical", color:parent?.color ?? colors[0], status:"Active", services:0, providers:0});
    setAction(kind); warn(""); notify("");
    dialog.current?.showModal();
  }
  async function save(data:FormData) {
    if (!draft || locked) return;
    const item:Category = editing ? {...draft,name:String(data.get("name")),description:String(data.get("description")).trim(),
      icon:data.get("icon") as Category["icon"],color:data.get("color") as Category["color"]} :
      {...draft,status:action==="Archive" ? "Archived" : action==="Activate" ? "Active" : "Inactive"};
    const order = editing ? Number(data.get("order")) : position;
    try {
      const updated = saveCategory(sourceRows,item,order);
      if (secured) {
        setSaving(true);
        await persistCatalogCategory({...item,position:order});
      }
      if (!secured) setRows(updated);
      reset(parent);
      setPage(Math.ceil(order/size));
      notify((secured ? "Saved" : "Demo saved")+" · "+normalizeName(item.name)+" · "+item.status+" · Order "+order);
      dialog.current?.close();
      if (secured) router.refresh();
    } catch (e) {
      warn(e instanceof Error ? e.message : "Unable to save changes.");
    } finally {
      setSaving(false);
    }
  }

  if (secured && loadError) return <AdminLayout activePage="categories" secured={secured} zone={zone} onZoneChange={setZone} pending={statistics[zone].pending}>
    <section className="cat"><h1>Service Categories Management</h1><p role="alert">{loadError}</p></section>
  </AdminLayout>;

  return <AdminLayout activePage="categories" secured={secured} zone={zone} onZoneChange={setZone} pending={statistics[zone].pending}>
    <section className="cat">
      {parent && <button className="cat-link" onClick={() => reset(null)}><ArrowLeft size={15}/> All service categories</button>}
      <header className="cat-row">
        <div><h1>{parent ? parent.name+" · Subcategories" : "Service Categories Management"}</h1>
          <p>{secured ? "Live catalog · Changes are written to the protected database." : "Demo catalog · All zones · Simulated changes reset on refresh."}</p>
          {parent && parent.status!=="Active" && <p>Parent {parent.status.toLowerCase()} · All subcategories are hidden from customers.</p>}
        </div>
        {!locked && <button className="cat-primary" onClick={() => open("Add")}><Plus size={16}/> Add {subject}</button>}
      </header>
      <div className="cat-row">
        <div className="cat-filters">
          {["Total",...states].map(s => <button key={s} aria-pressed={filter===s}
            onClick={() => { setFilter(s); setPage(1); notify(""); }}>
            {s} <b>{s==="Total" ? siblings.length : siblings.filter(r => r.status===s).length}</b>
          </button>)}
        </div>
        <label className="cat-search"><Search size={16}/><input type="search" aria-label="Search categories"
          placeholder="Search categories or subcategories" value={query}
          onChange={e => { setQuery(e.target.value); setPage(1); notify(""); }}/></label>
      </div>
      {message && <div role="status">{message}</div>}
      {visible.length ? <>
        <DataTable label={parent ? "Subcategories" : "Service categories"}
          columns={["Order",subject,parent ? "Associations" : "Subcategories","Card Background","Status"]}>
          {visible.map(r => {
            const list = children(r);
            const Icon = icons[r.icon];
            const fixed = locked || r.status==="Archived";
            const summary = (parent ? [r] : list).reduce((sum,c) => ({
              services:sum.services+c.services,providers:sum.providers+c.providers
            }),{services:0,providers:0});
            const counts = secured ? "Service totals pending" : summary.services+" services · "+summary.providers+" providers";
            const toggle = r.status==="Active" ? "Deactivate" : "Activate";
            return <tr key={r.id}>
              <td>{String(siblings.indexOf(r)+1).padStart(2,"0")}</td>
              <th scope="row">
                <button className="cat-name" disabled={fixed} aria-label={(fixed ? "View " : "Edit ")+r.name} onClick={() => open("Edit",r)}>
                  <span data-tint={r.color}><Icon size={17}/></span>
                  <span>{r.name}{!fixed && <Pencil size={12}/>}<small>{r.description}</small></span>
                </button>
              </th>
              <td>{parent ? counts : <button className="cat-children" aria-label={"Manage subcategories for "+r.name}
                onClick={() => reset(r)}>{list.slice(0,4).map(c => c.name).join(", ") || "Manage subcategories"} ({list.length})
                <ChevronRight size={14}/><small>{counts}</small></button>}</td>
              <td><span data-tint={r.color}>{r.color}</span></td>
              <td><button data-state={r.status} disabled={fixed} aria-label={(fixed ? r.status : toggle)+" "+r.name}
                onClick={() => open(toggle,r)}>{r.status}</button></td>
            </tr>;
          })}
        </DataTable>
        <footer className="cat-row"><span>Showing {(page-1)*size+1}–{(page-1)*size+visible.length} of {matches.length}</span>
          <div className="cat-filters"><button disabled={page===1} onClick={() => setPage(page-1)}>Previous</button>
            <span>Page {page} of {pages}</span><button disabled={page===pages} onClick={() => setPage(page+1)}>Next</button></div>
        </footer>
      </> : <div><EmptyState title={parent ? "No subcategories found" : "No categories found"} detail="Try another search or status."/>
        <button className="cat-link" onClick={() => reset(parent)}>Clear filters</button></div>}
      <dialog ref={dialog} className="review-dialog" aria-labelledby="cat-title" onClose={() => setDraft(null)}>
        {draft && <form key={draft.id+action} onSubmit={e => {e.preventDefault(); save(new FormData(e.currentTarget));}}>
          <div className="cat-row"><h2 id="cat-title">{action} {subject}</h2>
            <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}><X size={18}/></button></div>
          <p>{secured ? "Protected catalog · " : "Demo only · "}{parent ? "Parent: "+parent.name : "Top-level category"}</p>
          {editing ? <>
            <label>Name<input name="name" required maxLength={60} defaultValue={draft.name} onChange={() => warn("")}/></label>
            <label>Description<textarea name="description" maxLength={180} defaultValue={draft.description}/></label>
            <div className="cat-fields">
              <label>Icon<select name="icon" defaultValue={draft.icon}>{Object.keys(icons).map(k => <option key={k}>{k}</option>)}</select></label>
              <label>Card background<select name="color" defaultValue={draft.color}>{colors.map(k => <option key={k}>{k}</option>)}</select></label>
            </div>
            <label>Display order<input name="order" type="number" required min={1} max={siblings.length+Number(action==="Add")} defaultValue={position}/></label>
          </> : <div><strong>{action} {draft.name}?</strong>
            <p>{action==="Activate" ? "This enables the listing when its parent is active." :
              "The listing and its descendants will be hidden. Services and providers stay linked."}
              {action==="Archive" && " Archived entries are read-only."}</p></div>}
          {error && <div role="alert">{error}</div>}
          <div className="cat-row">
            {action==="Edit" && <button type="button" className="cat-link" onClick={() => {setAction("Archive"); warn("");}}>Archive</button>}
            <button type="button" className="cat-cancel" onClick={() => dialog.current?.close()}>Cancel</button>
            <button className="cat-primary" disabled={saving}>{saving ? "Saving…" : editing ? (secured ? "Save changes" : "Save demo") : "Confirm "+action.toLowerCase()}</button>
          </div>
        </form>}
      </dialog>
    </section>
  </AdminLayout>;
}
