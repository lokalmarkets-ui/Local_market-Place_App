"use client";

import {
  Bell, CalendarDays, ChevronDown, CircleHelp, CreditCard, Headset, LayoutDashboard, ShieldCheck,
  MapPin, Megaphone, PanelLeft, Settings, Shapes, SlidersHorizontal, Star, Store, Tags, UserRound, Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { signOut } from "../app/admin/auth-actions";
import { admin, city, zones, type Zone } from "../data/dashboard";

const modules = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/" },
  { label: "Customers", icon: UserRound, href: "/admin/customers" },
  { label: "Providers & Workers", icon: Wrench, href: "/admin/providers" },
  { label: "Professional Businesses", icon: Store, href: "/admin/businesses" },
  { label: "Verification Queue", icon: ShieldCheck, href: "/admin/verification" },
  { label: "Service Categories", icon: Shapes, href: "/admin/categories" },
  { label: "Skills & Attributes", icon: Tags, href: "/admin/skills" },
  { label: "Cities & Pincodes", icon: MapPin, href: "/admin/locations" },
  { label: "Booking Rules", icon: SlidersHorizontal, href: "/admin/booking-configuration" },
  { label: "Bookings", icon: CalendarDays, href: "/admin/workspace/bookings" },
  { label: "Booking Intervention", icon: CalendarDays, href: "/admin/workspace/booking-intervention" },
  { label: "Payments", icon: CreditCard, href: "/admin/workspace/payments" },
  { label: "Refunds & Chargebacks", icon: CreditCard, href: "/admin/workspace/refunds" },
  { label: "Commissions", icon: CreditCard, href: "/admin/workspace/commissions" },
  { label: "Subscriptions", icon: CreditCard, href: "/admin/workspace/subscriptions" },
  { label: "Payouts", icon: CreditCard, href: "/admin/workspace/payouts" },
  { label: "Promotions", icon: Megaphone, href: "/admin/workspace/promotions" },
  { label: "Reviews", icon: Star, href: "/admin/workspace/reviews" },
  { label: "Support", icon: Headset, href: "/admin/workspace/support" },
  { label: "Disputes", icon: CircleHelp, href: "/admin/workspace/disputes" },
  { label: "CMS", icon: Settings, href: "/admin/workspace/cms" },
  { label: "Notifications", icon: Bell, href: "/admin/workspace/notifications" },
  { label: "Analytics", icon: LayoutDashboard, href: "/admin/workspace/analytics" },
  { label: "Reports", icon: LayoutDashboard, href: "/admin/workspace/reports" },
  { label: "Roles & Permissions", icon: ShieldCheck, href: "/admin/workspace/roles" },
  { label: "Audit Logs", icon: ShieldCheck, href: "/admin/workspace/audit-logs" },
  { label: "Risk Alerts", icon: CircleHelp, href: "/admin/workspace/risk-alerts" },
  { label: "Settings & Integrations", icon: Settings, href: "/admin/workspace/settings" },
  { label: "Compliance", icon: ShieldCheck, href: "/admin/workspace/compliance" },
];

const pages = {
  dashboard: { href: "/", title: "Dashboard" },
  customers: { href: "/admin/customers", title: "Customers" },
  providers: { href: "/admin/providers", title: "Providers & Workers" },
  businesses: { href: "/admin/businesses", title: "Businesses" },
  verification: { href: "/admin/verification", title: "Verification Queue" },
  categories: { href: "/admin/categories", title: "Service Categories" },
  skills: { href: "/admin/skills", title: "Skills & Attributes" },
  locations: { href: "/admin/locations", title: "Cities & Pincodes" },
  booking: { href: "/admin/booking-configuration", title: "Booking Rules" },
  operations: { href: "/admin/workspace", title: "Admin Operations" },
};
type AdminPage = keyof typeof pages;

export function AdminSidebar({ collapsed, mobileOpen, activePage, secured }: { collapsed: boolean; mobileOpen: boolean; activePage: AdminPage; secured: boolean }) {
  const pathname = usePathname();
  const activeHref = pages[activePage].href;
  return <aside id="admin-sidebar" className="sidebar" data-collapsed={collapsed} data-mobile-open={mobileOpen}>
    <div className="brand">
      <span className="brand-mark"><Store size={19} aria-hidden="true" /></span>
      <div className="sidebar-copy"><strong>LOKAL MARKET</strong><small>Web Admin Panel</small></div>
    </div>
    <nav aria-label="Admin modules">
      <ul>{modules.map(({ label, icon: Icon, href }) => <li key={label}>
        {href ? <Link className={pathname === href || href === activeHref ? "nav-item current" : "nav-item future"} href={href} aria-current={pathname === href || href === activeHref ? "page" : undefined} aria-label={label} title={label}>
          <Icon size={18} aria-hidden="true" /><span className="sidebar-copy">{label}</span>
        </Link> : <span className="nav-item future" title={label + " · Pending"} aria-disabled="true">
          <Icon size={18} aria-hidden="true" /><span className="nav-name">{label}</span><small className="sidebar-copy">Pending</small>
        </span>}
      </li>)}</ul>
    </nav>
    <div className="sidebar-profile" title={secured ? admin.role : admin.name + " · " + admin.role}>
      <span className="avatar" aria-hidden="true">{secured ? "SA" : admin.initials}</span>
      <div className="sidebar-copy"><strong>{secured ? admin.role : admin.name}</strong>{!secured && <small>{admin.role}</small>}</div>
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

export function ProfileDropdown({ secured }: { secured: boolean }) {
  return <details className="popover">
    <summary className="profile-trigger" aria-label="Super Admin profile">
      <span className="avatar" aria-hidden="true">{secured ? "SA" : admin.initials}</span>
      <span className="profile-name">{secured ? admin.role : admin.name}{!secured && <small>{admin.role}</small>}</span>
      <ChevronDown size={14} aria-hidden="true" />
    </summary>
    <div className="popover-panel">{secured
      ? <form action={signOut}><button className="text-button" type="submit">Sign out</button></form>
      : <><strong>{admin.name}</strong><p>{admin.role}</p><p>Local demo session</p></>}
    </div>
  </details>;
}

export function AdminHeader({ expanded, onToggle, zone, onZoneChange, pending, title, secured, locationSelector }: {
  locationSelector?: ReactNode;
  expanded: boolean; onToggle: () => void; zone: Zone; onZoneChange: (zone: Zone) => void; pending: number; title: string; secured: boolean;
}) {
  return <header className="admin-header">
    <div className="header-title">
      <button className="icon-button" type="button" aria-label="Toggle sidebar" aria-controls="admin-sidebar" aria-expanded={expanded} onClick={onToggle}>
        <PanelLeft size={19} aria-hidden="true" />
      </button>
      <span>{title}</span>
    </div>
    {locationSelector ?? <CitySelector zone={zone} onZoneChange={onZoneChange} />}
    <div className="header-actions">
      <details className="popover">
        <summary className="icon-button" aria-label="Notifications"><Bell size={19} aria-hidden="true" /></summary>
        <div className="popover-panel"><strong>Notifications</strong><p>{pending} demo providers awaiting verification or approval in this selection.</p></div>
      </details>
      <ProfileDropdown secured={secured} />
    </div>
  </header>;
}

export function AdminLayout({ children, zone, onZoneChange, pending, secured, activePage = "dashboard", locationSelector, titleOverride }: {
  locationSelector?: ReactNode;
  titleOverride?: string;
  children: ReactNode; zone: Zone; onZoneChange: (zone: Zone) => void; pending: number; secured: boolean; activePage?: AdminPage;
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
    {!compact && <AdminSidebar activePage={activePage} secured={secured} collapsed={collapsed} mobileOpen={false} />}
    {compact && <dialog ref={drawer} className="mobile-drawer" aria-label="Admin navigation"
      onClose={() => { setMobileOpen(false); toggle.current?.querySelector("button")?.focus(); }}
      onClick={event => { if (event.target === event.currentTarget) setMobileOpen(false); }}>
      <button type="button" className="icon-button close-drawer" aria-label="Close sidebar" onClick={() => setMobileOpen(false)}><PanelLeft size={19} aria-hidden="true" /></button>
      <AdminSidebar activePage={activePage} secured={secured} collapsed={false} mobileOpen={mobileOpen} />
    </dialog>}
    <div className="admin-body">
      <div ref={toggle}><AdminHeader locationSelector={locationSelector} title={titleOverride??pages[activePage].title} secured={secured} expanded={compact ? mobileOpen : !collapsed} onToggle={toggleNavigation} zone={zone} onZoneChange={onZoneChange} pending={pending} /></div>
      <main className="dashboard-content" id="main-content">{children}</main>
      <footer className="preview-footer"><CircleHelp size={15} aria-hidden="true" /> Local development preview · Demo data resets on refresh</footer>
    </div>
  </div>;
}
