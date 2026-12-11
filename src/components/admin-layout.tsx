"use client";

import {
  Bell, CalendarDays, ChevronDown, CircleHelp, CreditCard, Headset, LayoutDashboard,
  MapPin, Megaphone, PanelLeft, Settings, Shapes, Star, Store, UserRound, Wrench,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { admin, city, zones, type Zone } from "../data/dashboard";

const modules = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/" },
  { label: "Customers", icon: UserRound, href: "/admin/customers" },
  { label: "Freelance Providers", icon: Wrench },
  { label: "Professional Businesses", icon: Store },
  { label: "Service Categories", icon: Shapes },
  { label: "Bookings", icon: CalendarDays },
  { label: "Subscriptions", icon: CreditCard },
  { label: "Payments", icon: CreditCard },
  { label: "Promotions", icon: Megaphone },
  { label: "Reviews", icon: Star },
  { label: "Support & Complaints", icon: Headset },
  { label: "Admin Settings", icon: Settings },
];

type AdminPage = "dashboard" | "customers";

export function AdminSidebar({ collapsed, mobileOpen, activePage }: { collapsed: boolean; mobileOpen: boolean; activePage: AdminPage }) {
  const activeHref = activePage === "dashboard" ? "/" : "/admin/customers";
  return <aside id="admin-sidebar" className="sidebar" data-collapsed={collapsed} data-mobile-open={mobileOpen}>
    <div className="brand">
      <span className="brand-mark"><Store size={19} aria-hidden="true" /></span>
      <div className="sidebar-copy"><strong>LOKAL MARKET</strong><small>Web Admin Panel</small></div>
    </div>
    <nav aria-label="Admin modules">
      <ul>{modules.map(({ label, icon: Icon, href }) => <li key={label}>
        {href ? <Link className={href === activeHref ? "nav-item current" : "nav-item future"} href={href} aria-current={href === activeHref ? "page" : undefined} aria-label={label} title={label}>
          <Icon size={18} aria-hidden="true" /><span className="sidebar-copy">{label}</span>
        </Link> : <span className="nav-item future" title={label + " · Pending"} aria-disabled="true">
          <Icon size={18} aria-hidden="true" /><span className="nav-name">{label}</span><small className="sidebar-copy">Pending</small>
        </span>}
      </li>)}</ul>
    </nav>
    <div className="sidebar-profile" title={admin.name + " · " + admin.role}>
      <span className="avatar" aria-hidden="true">{admin.initials}</span>
      <div className="sidebar-copy"><strong>{admin.name}</strong><small>{admin.role}</small></div>
    </div>
  </aside>;
}

export function CitySelector({ zone, onZoneChange }: { zone: Zone; onZoneChange: (zone: Zone) => void }) {
  return <label className="city-control">
    <MapPin size={16} aria-hidden="true" />
    <select aria-label="City and zone" value={zone} onChange={event => onZoneChange(event.target.value as Zone)}>
      {zones.map(option => <option key={option} value={option}>{city} · {option}</option>)}
    </select>
    <ChevronDown size={14} aria-hidden="true" />
  </label>;
}

export function ProfileDropdown() {
  return <details className="popover">
    <summary className="profile-trigger" aria-label="Super Admin profile">
      <span className="avatar" aria-hidden="true">{admin.initials}</span>
      <span className="profile-name">{admin.name}<small>{admin.role}</small></span>
      <ChevronDown size={14} aria-hidden="true" />
    </summary>
    <div className="popover-panel"><strong>{admin.name}</strong><p>{admin.role}</p><p>Local demo session</p></div>
  </details>;
}

export function AdminHeader({ expanded, onToggle, zone, onZoneChange, pending, title }: {
  expanded: boolean; onToggle: () => void; zone: Zone; onZoneChange: (zone: Zone) => void; pending: number; title: string;
}) {
  return <header className="admin-header">
    <div className="header-title">
      <button className="icon-button" type="button" aria-label="Toggle sidebar" aria-controls="admin-sidebar" aria-expanded={expanded} onClick={onToggle}>
        <PanelLeft size={19} aria-hidden="true" />
      </button>
      <span>{title}</span>
    </div>
    <CitySelector zone={zone} onZoneChange={onZoneChange} />
    <div className="header-actions">
      <details className="popover">
        <summary className="icon-button" aria-label="Notifications"><Bell size={19} aria-hidden="true" /></summary>
        <div className="popover-panel"><strong>Notifications</strong><p>{pending} demo providers awaiting verification or approval in this selection.</p></div>
      </details>
      <ProfileDropdown />
    </div>
  </header>;
}

export function AdminLayout({ children, zone, onZoneChange, pending, activePage = "dashboard" }: {
  children: ReactNode; zone: Zone; onZoneChange: (zone: Zone) => void; pending: number; activePage?: AdminPage;
}) {
  const [compact, setCompact] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = matchMedia("(max-width: 820px)");
    const sync = () => {
      setCompact(media.matches);
      if (!media.matches) setMobileOpen(false);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const dialog = drawer.current;
    if (mobileOpen && dialog && !dialog.open) dialog.showModal();
    if (!mobileOpen && dialog?.open) dialog.close();
  }, [mobileOpen]);

  function toggleNavigation() {
    if (compact) setMobileOpen(open => !open);
    else setCollapsed(value => !value);
  }

  return <div className="admin-layout">
    {!compact && <AdminSidebar activePage={activePage} collapsed={collapsed} mobileOpen={false} />}
    {compact && <dialog ref={drawer} className="mobile-drawer" aria-label="Admin navigation"
      onClose={() => { setMobileOpen(false); toggle.current?.querySelector("button")?.focus(); }}
      onClick={event => { if (event.target === event.currentTarget) setMobileOpen(false); }}>
      <button type="button" className="icon-button close-drawer" aria-label="Close sidebar" onClick={() => setMobileOpen(false)}><PanelLeft size={19} aria-hidden="true" /></button>
      <AdminSidebar activePage={activePage} collapsed={false} mobileOpen={mobileOpen} />
    </dialog>}
    <div className="admin-body">
      <div ref={toggle}><AdminHeader title={activePage === "dashboard" ? "Dashboard" : "Customers"} expanded={compact ? mobileOpen : !collapsed} onToggle={toggleNavigation} zone={zone} onZoneChange={onZoneChange} pending={pending} /></div>
      <main className="dashboard-content" id="main-content">{children}</main>
      <footer className="preview-footer"><CircleHelp size={15} aria-hidden="true" /> Local development preview · Demo data resets on refresh</footer>
    </div>
  </div>;
}
