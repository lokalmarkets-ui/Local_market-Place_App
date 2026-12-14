"use client";

import { ChevronLeft, ChevronRight, FlaskConical, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { customers, formatSpend, maskedMobile, type Customer } from "../data/customers";
import { statistics, type Zone } from "../data/dashboard";
import { AdminLayout } from "./admin-layout";
import { DataTable, EmptyState, StatusBadge } from "./dashboard-ui";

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

export function CustomerManagement({ secured }: { secured: boolean }) {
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

  return <AdminLayout activePage="customers" secured={secured} zone={zone} onZoneChange={value => { setZone(value); setPage(1); }} pending={statistics[zone].pending}>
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
