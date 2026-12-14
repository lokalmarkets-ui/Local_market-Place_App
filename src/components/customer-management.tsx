"use client";

import { ChevronLeft, ChevronRight, FlaskConical, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { customers, formatSpend, maskedMobile, type Customer } from "../data/customers";
import { statistics, type Zone } from "../data/dashboard";
import { AdminLayout } from "./admin-layout";
import { DataTable, EmptyState, StatusBadge } from "./dashboard-ui";
import { setCustomerAccountStatus } from "../app/admin/customers/actions";

const pageSize = 6;
const filters = [
  { label: "All Customers", matches: () => true },
  { label: "Repeat Bookers", matches: (customer: Customer) => customer.bookings >= 2 },
  { label: "Flagged / Restricted", matches: (customer: Customer) => customer.status !== "Active" },
];
const columns = ["Customer", "Locality", "Bookings", "Lifetime Spend", "Status", "Action"];

function CustomerAvatar({ customer }: { customer: Customer }) {
  const initials = customer.name.split(" ").map(part => part[0]).join("");
  return <span className="avatar customer-avatar" aria-hidden="true">{initials}</span>;
}

export type LiveCustomer={id:string;name:string;status:string;createdAt:string};

export function CustomerManagement({secured,initialCustomers,loadError}:{secured:boolean;initialCustomers?:LiveCustomer[];loadError?:string}) {
  if(secured) return <LiveCustomerManagement rows={initialCustomers??[]} loadError={loadError}/>;
  return <CustomerDemo />;
}

function LiveCustomerManagement({rows,loadError}:{rows:LiveCustomer[];loadError?:string}) {
  const [customers,setCustomers]=useState(rows);
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState("all");
  const [page,setPage]=useState(1);
  const [busy,setBusy]=useState("");
  const [error,setError]=useState(loadError??"");
  const [message,setMessage]=useState("");
  const router=useRouter();
  const pageSize=10;
  const filtered=customers.filter(row=>(filter==="all"||row.status===filter)&&
    (row.name.toLowerCase().includes(query.trim().toLowerCase())||row.id.toLowerCase().includes(query.trim().toLowerCase())));
  const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
  const current=Math.min(page,pages);
  const visible=filtered.slice((current-1)*pageSize,current*pageSize);
  async function update(row:LiveCustomer,status:string) {
    setBusy(row.id);setError("");
    try { await setCustomerAccountStatus(row.id,status);setCustomers(previous=>previous.map(item=>item.id===row.id?{...item,status}:item));
      setMessage(`${row.name} account status updated.`);router.refresh(); }
    catch(e) { setError(e instanceof Error?e.message:"Customer account status could not be updated."); }
    finally { setBusy(""); }
  }
  return <AdminLayout activePage="customers" secured zone="All Zones" onZoneChange={()=>{}} pending={0}
    locationSelector={<span className="city-control">Account directory</span>}>
    <div className="page-heading customers-heading"><div><h1>Customer Management</h1>
      <p>Live customer identity and account status. Booking, spend, phone and locality data are not in the current schema.</p></div>
      <label className="customer-search"><Search size={17} aria-hidden="true"/><input type="search" aria-label="Search customers" placeholder="Search name or account ID" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/></label>
    </div>
    <div className="customer-toolbar"><div className="customer-filters" role="group" aria-label="Customer account status">
      {["all","active","suspended","closed"].map(value=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>{setFilter(value);setPage(1);}}>{value[0].toUpperCase()+value.slice(1)} <span>({customers.filter(row=>value==="all"||row.status===value).length})</span></button>)}
    </div><span>Latest {customers.length} accounts loaded (maximum 100)</span></div>
    {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
    {loadError?null:visible.length?<DataTable columns={["Customer","Account ID","Joined","Status","Account action"]} label="Live customer records">
      {visible.map(row=><tr key={row.id}><th scope="row">{row.name}</th><td>{row.id}</td><td>{new Date(row.createdAt).toLocaleDateString("en-IN")}</td>
        <td><span className={`status ${row.status==="active"?"approved":row.status==="suspended"?"restricted":"pending"}`}>{row.status}</span></td><td><select aria-label={`Account status for ${row.name}`} value={row.status} disabled={busy===row.id||row.status==="closed"}
          onChange={e=>void update(row,e.target.value)}><option value="active">Active</option><option value="suspended">Suspended</option><option value="closed">Closed</option></select></td></tr>)}
    </DataTable>:<EmptyState title="No customers found" detail="Try another name, account ID or status."/>}
    {!loadError&&filtered.length>pageSize&&<div className="customer-pagination"><p role="status">Showing {(current-1)*pageSize+1}–{Math.min(current*pageSize,filtered.length)} of {filtered.length} customers</p>
      <nav aria-label="Customer pagination"><button type="button" className="icon-button" disabled={current===1} onClick={()=>setPage(current-1)}>Previous</button><span>Page {current} of {pages}</span><button type="button" className="icon-button" disabled={current===pages} onClick={()=>setPage(current+1)}>Next</button></nav></div>}
  </AdminLayout>;
}

function CustomerDemo() {
  const [zone, setZone] = useState<Zone>("All Zones");
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState(0);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Customer | null>(null);
  const drawer = useRef<HTMLDialogElement>(null);

  const terms = query.trim().toLocaleLowerCase("en-IN").split(/\s+/).filter(Boolean);
  const matches = customers.filter(customer => {
    if (zone !== "All Zones" && zone !== customer.zone) return false;
    const text = `${customer.name} ${customer.city} ${customer.locality} ${maskedMobile(customer)}`.toLocaleLowerCase("en-IN");
    return terms.every(term => text.includes(term));
  });
  const groups = filters.map(filter => ({ ...filter, records: matches.filter(filter.matches) }));
  const filtered = groups[activeFilter].records;
  const pageCount = Math.ceil(filtered.length / pageSize);
  const start = (page - 1) * pageSize;
  const visible = filtered.slice(start, start + pageSize);

  function inspect(customer: Customer) {
    setSelected(customer);
    drawer.current?.showModal();
  }

  return <AdminLayout activePage="customers" secured={false} zone={zone} onZoneChange={value => { setZone(value); setPage(1); }} pending={statistics[zone].pending}>
    <div className="page-heading customers-heading">
      <div>
        <h1>Customer Management</h1>
        <p>Search customer accounts, inspect booking history, and review account status.</p>
      </div>
      <label className="customer-search">
        <Search size={17} aria-hidden="true" />
        <input type="search" aria-label="Search customers" placeholder="Search name, city, or masked phone" value={query}
          onChange={event => { setQuery(event.target.value); setPage(1); }} />
      </label>
    </div>
    <div className="customer-toolbar">
      <div className="customer-filters" role="group" aria-label="Customer filters">
        {groups.map(({ label, records }, index) => <button key={label} type="button" aria-pressed={index === activeFilter}
          onClick={() => { setActiveFilter(index); setPage(1); }}>
          {label} <span>({records.length})</span>
        </button>)}
      </div>
      <span className="preview-label"><FlaskConical size={14} aria-hidden="true" /> Local demo data</span>
    </div>
    <section className="activity customer-directory" aria-label="Customer directory">
      {visible.length ? <>
        <p className="table-hint">Scroll for account status and actions.</p>
        <DataTable columns={columns} label="Customer records">
          {visible.map(customer => <tr key={customer.id}>
            <th scope="row">
              <div className="customer-identity">
                <CustomerAvatar customer={customer} />
                <div><span>{customer.name}</span><small className="provider-checks">{customer.id} · {maskedMobile(customer)}</small></div>
              </div>
            </th>
            <td>{customer.locality}<small className="provider-checks">{customer.city}</small></td>
            <td>{customer.bookings}</td>
            <td className="customer-spend">{formatSpend(customer.lifetimeSpend)}</td>
            <td><StatusBadge status={customer.status} /></td>
            <td><button type="button" className="customer-inspect" aria-label={`Inspect ${customer.name}`} onClick={() => inspect(customer)}>Inspect</button></td>
          </tr>)}
        </DataTable>
        <div className="customer-pagination">
          <p role="status">Showing {start + 1}–{start + visible.length} of {filtered.length} customers</p>
          {pageCount > 1 && <nav aria-label="Customer pagination">
            <button type="button" className="icon-button" aria-label="Previous page" disabled={page === 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <span>Page {page} of {pageCount}</span>
            <button type="button" className="icon-button" aria-label="Next page" disabled={page === pageCount} onClick={() => setPage(page + 1)}>
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </nav>}
        </div>
      </> : <div role="status"><EmptyState title="No customers found" detail="Try another name, locality, city, or visible phone digits, or change the selected filter." /></div>}
    </section>
    <dialog ref={drawer} className="customer-drawer" aria-labelledby="customer-drawer-title" onClose={() => setSelected(null)}>
      <header className="dialog-heading">
        <h2 id="customer-drawer-title">Customer details</h2>
        <button type="button" className="icon-button" aria-label="Close customer details" onClick={() => drawer.current?.close()}><X size={19} aria-hidden="true" /></button>
      </header>
      {selected && <>
        <div className="customer-drawer-profile customer-identity">
          <CustomerAvatar customer={selected} />
          <div><h3>{selected.name}</h3><small className="provider-checks">{selected.id} · Local demo profile</small></div>
        </div>
        <dl className="customer-details">
          <div><dt>Masked mobile</dt><dd>{maskedMobile(selected)}</dd></div>
          <div><dt>Locality</dt><dd>{selected.locality}, {selected.city}</dd></div>
          <div><dt>Account status</dt><dd><StatusBadge status={selected.status} /></dd></div>
        </dl>
        <h3 className="customer-summary-title">Booking summary</h3>
        <dl className="customer-details">
          <div><dt>Total bookings</dt><dd>{selected.bookings}</dd></div>
          <div><dt>Completed bookings</dt><dd>{selected.completed}</dd></div>
          <div><dt>Lifetime spend</dt><dd className="customer-spend">{formatSpend(selected.lifetimeSpend)}</dd></div>
        </dl>
      </>}
    </dialog>
  </AdminLayout>;
}
