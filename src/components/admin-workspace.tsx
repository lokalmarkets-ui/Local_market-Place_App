"use client";

import { useMemo, useState } from "react";
import { Download, Plus, Search } from "lucide-react";
import { AdminLayout } from "./admin-layout";
import { AdminUnavailable } from "./admin-unavailable";
import { zones, type Zone } from "../data/dashboard";
import type { WorkspaceScreen } from "../data/admin-workspace";
import "../app/admin/workspace/workspace.css";

export function AdminWorkspace({ screen, secured }: {screen: WorkspaceScreen; secured:boolean}) {
  if (secured) return <AdminUnavailable title={screen.title}
    detail={`The ${screen.title} database integration and authorized operations are not available yet.`} />;
  return <AdminWorkspacePreview screen={screen} />;
}

function AdminWorkspacePreview({ screen }: {screen: WorkspaceScreen}) {
  const [zone,setZone]=useState<Zone>(zones[0]);
  const [rows,setRows]=useState(screen.rows);
  const [tab,setTab]=useState(screen.tabs[0]);
  const [query,setQuery]=useState("");
  const [sort,setSort]=useState<{column:number;descending:boolean}>({column:0,descending:false});
  const [page,setPage]=useState(1);
  const [dialog,setDialog]=useState(false);
  const [selected,setSelected]=useState<string[]>([]);
  const [notice,setNotice]=useState("");
  const [formError,setFormError]=useState("");
  const pageSize=6;
  const visible=useMemo(()=>rows.filter(row=>row.join(" ").toLocaleLowerCase().includes(query.toLocaleLowerCase()) &&
    (tab===screen.tabs[0] || row.some(cell=>cell.toLocaleLowerCase().includes(tab.split(" ")[0].toLocaleLowerCase()))))
    .slice().sort((a,b)=>(a[sort.column]??"").localeCompare(b[sort.column]??"",undefined,{numeric:true})*(sort.descending?-1:1)),[rows,query,screen.tabs,tab,sort]);
  const pageCount=Math.max(1,Math.ceil(visible.length/pageSize));
  const pageRows=visible.slice((page-1)*pageSize,page*pageSize);
  function exportCsv(){
    const csv=[screen.columns,...visible].map(line=>line.map(cell=>'"'+cell.replaceAll('"','""')+'"').join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const anchor=document.createElement("a");anchor.href=url;anchor.download=screen.slug+"-preview.csv";anchor.click();URL.revokeObjectURL(url);
  }
  function submit(form:FormData){
    const values=screen.fields.map((_,i)=>String(form.get("field-"+i)||"").trim());
    if(values.some(value=>!value)){setFormError("Complete all required fields before continuing.");return;}
    setRows(current=>[[...Array.from({length:Math.max(1,screen.columns.length-1)},(_,index)=>values[index]||"—"),"Preview Saved"],...current]);
    setFormError("");setDialog(false);setNotice(`${screen.action} saved to this preview session. No live system was changed.`);
  }
  const count=visible.length;
  const pending=Math.max(1,rows.length);
  return <AdminLayout zone={zone} onZoneChange={setZone} pending={pending} secured={false} activePage="operations" titleOverride={screen.title}>
    <section className="ops" aria-labelledby="ops-title">
      <div className="ops-top"><div><span className="ops-kicker">{screen.id} · {screen.section}</span><h1 id="ops-title">{screen.title}</h1><p>{screen.description}</p></div>
        <div className="ops-top-actions"><button type="button" onClick={exportCsv}><Download size={15}/> Export CSV</button>
        {screen.id!="ADM-11"&&screen.id!="ADM-15"&&screen.id!="ADM-26"&&screen.id!="ADM-29"&&<button className="ops-primary" type="button" onClick={()=>{setFormError("");setDialog(true);}}><Plus size={15}/>{screen.action}</button>}</div></div>
      <div className="ops-preview" role="note"><strong>Preview data</strong><span>Illustrative records · changes are session-only · no payment, refund, KYC, or external notification is executed.</span></div>
      <div className="ops-toolbar"><div className="ops-tabs" role="tablist" aria-label={`${screen.title} filters`}>{screen.tabs.map(item=><button role="tab" aria-selected={tab===item} className={tab===item?"selected":""} key={item} onClick={()=>{setTab(item);setPage(1);}}>{item}</button>)}</div>
        <label className="ops-search"><Search size={16}/><span className="sr-only">Search {screen.title}</span><input value={query} onChange={event=>{setQuery(event.target.value);setPage(1);}} placeholder="Search records" /></label></div>
      <div className="ops-table-wrap"><table><thead><tr><th className="ops-check"><input aria-label="Select all visible rows" type="checkbox" checked={pageRows.length>0&&pageRows.every(row=>selected.includes(row[0]))} onChange={event=>setSelected(event.target.checked?[...new Set([...selected,...pageRows.map(row=>row[0])])]:selected.filter(id=>!pageRows.some(row=>row[0]===id)))}/></th>{screen.columns.map((col,index)=><th key={col}><button className="ops-sort" type="button" onClick={()=>setSort(current=>({column:index,descending:current.column===index?!current.descending:false}))}>{col}{sort.column===index?(sort.descending?" ↓":" ↑"):""}</button></th>)}<th>Action</th></tr></thead>
        <tbody>{pageRows.map((row,index)=><tr key={row[0]}><td><input aria-label={`Select ${row[0]}`} type="checkbox" checked={selected.includes(row[0])} onChange={event=>setSelected(event.target.checked?[...selected,row[0]]:selected.filter(id=>id!==row[0]))}/></td>{screen.columns.map((col,i)=><td key={col}><span className={i===row.length-1?"ops-status":""}>{row[i]??"—"}</span></td>)}<td><button className={index===0?"ops-row-action":"ops-row-secondary"} onClick={()=>{setNotice(`${screen.action}: ${row[0]}. Preview record opened.`);setDialog(true);}}>{screen.action}</button></td></tr>)}</tbody>
        </table>{count===0&&<div className="ops-empty"><strong>No matching records</strong><span>Change the search or selected filter.</span></div>}</div>
      <div className="ops-footer"><span>Showing {count?((page-1)*pageSize+1):0}–{Math.min(page*pageSize,count)} of {count} preview records</span><div><button disabled={page===1} onClick={()=>setPage(Math.max(1,page-1))}>Previous</button><span>Page {page} of {pageCount}</span><button disabled={page>=pageCount} onClick={()=>setPage(Math.min(pageCount,page+1))}>Next</button></div></div>
      {selected.length>0&&<div className="ops-bulk"><span>{selected.length} selected</span><button onClick={()=>{setNotice(`Bulk ${screen.action.toLocaleLowerCase()} is ready for ${selected.length} preview records.`);setDialog(true);}}>Bulk {screen.action}</button><button onClick={()=>setSelected([])}>Clear selection</button></div>}
      {notice&&<p className="ops-notice" role="status">{notice}<button onClick={()=>setNotice("")}>Dismiss</button></p>}
      <dialog className="ops-dialog" open={dialog} aria-labelledby="ops-dialog-title"><form action={submit}><button className="ops-close" type="button" aria-label="Close dialog" onClick={()=>setDialog(false)}>×</button><h2 id="ops-dialog-title">{screen.action}</h2><p>Preview workflow for {screen.title}. The form does not submit to a live backend.</p>
        {notice&&<p className="ops-dialog-context">{notice}</p>}
        {screen.fields.map((field,index)=><label key={field}>{field}{field.toLocaleLowerCase().includes("note")||field.toLocaleLowerCase().includes("body")||field.toLocaleLowerCase().includes("reason")||field.toLocaleLowerCase().includes("resolution")||field.toLocaleLowerCase().includes("evidence")?<textarea name={`field-${index}`} required rows={3}/>:<input name={`field-${index}`} required type={field.toLocaleLowerCase().includes("date")?"date":"text"}/>}</label>)}
        {formError&&<p className="ops-error" role="alert">{formError}</p>}<div className="ops-dialog-actions"><button type="button" onClick={()=>setDialog(false)}>Cancel</button><button className="ops-primary" type="submit">Save preview</button></div>
      </form></dialog>
    </section>
  </AdminLayout>;
}
