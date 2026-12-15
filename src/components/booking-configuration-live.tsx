import { MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { AdminLayout } from "./admin-layout";
import { publishAdminBookingRules, saveAdminService } from "../app/admin/booking-configuration/actions";

type Place = { id: string; level: string; name: string; parent: string | null; active: boolean; archived: boolean; availability: string };
type Category = { id: string; parent: string | null; name: string; status: string };
type Skill = { id: string; name: string; category: string; child: string | null };
export type ServiceRecord = {
  service_id: string; category_id: string; subcategory_id: string; name: string; description: string; status: "Active" | "Inactive" | "Archived";
  pricing: "Fixed" | "Hourly"; rate_paise: number; minimum_paise: number; duration_minutes: number; instant: boolean; scheduled: boolean;
  advance_days: number | null; notice_minutes: number | null; acceptance_minutes: number; expiry_minutes: number; rescheduling: boolean;
  provider_extra_charges: boolean; skill_mappings: string[]; location_mappings: string[]; slot_minutes: number[]; created_at: string;
};
export type BookingRule = { version: number; commission_bps: number; gst_bps: number; convenience_paise: number; free_cancellation_hours: number;
  late_cancellation_paise: number; require_extra_approval: boolean; published_at: string };

export function BookingConfigurationLive({ services, rules, places, categories, skills, message }: {
  services: ServiceRecord[]; rules: BookingRule | null; places: Place[]; categories: Category[]; skills: Skill[]; message?: string;
}) {
  const activePlaces = places.filter((place) => place.active && !place.archived && place.availability === "Live");
  const zones = activePlaces.filter((place) => place.level === "Service Zone");
  const placeById = new Map(places.map((place) => [place.id, place]));
  const roots = categories.filter((category) => category.parent === null);
  const labelForZone = (zoneId: string) => {
    const zone = placeById.get(zoneId);
    const city = zone?.parent ? placeById.get(zone.parent) : undefined;
    return [city?.name, zone?.name].filter(Boolean).join(" · ");
  };
  const selectedZones = (record: ServiceRecord) => {
    const selected = new Set<string>();
    for (const pinId of record.location_mappings) {
      const pin = placeById.get(pinId);
      const locality = pin?.parent ? placeById.get(pin.parent) : undefined;
      const zoneId = locality?.parent;
      if (zoneId) selected.add(zoneId);
    }
    return selected;
  };
  const time = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
  const money = (paise: number) => (paise / 100).toFixed(2).replace(/\.00$/, "");
  const categoryLabel = (id: string) => {
    const child = categories.find((category) => category.id === id);
    const parent = child?.parent ? categories.find((category) => category.id === child.parent) : undefined;
    return parent ? `${parent.name} · ${child?.name}` : child?.name ?? "Unavailable category";
  };
  const form = (record?: ServiceRecord): ReactNode => {
    const isArchived = record?.status === "Archived";
    const zonesForForm = record ? selectedZones(record) : new Set<string>();
    const checkedSkills = new Set(record?.skill_mappings ?? []);
    return <form action={saveAdminService} className="bk-live-form">
      <input type="hidden" name="id" value={record?.service_id ?? ""}/>
      <div className="bk-fields">
        <label>Service name<input name="name" required maxLength={100} defaultValue={record?.name ?? ""} disabled={isArchived}/></label>
        <label>Category<select name="category" required defaultValue={record?.category_id ?? ""} disabled={isArchived}>
          <option value="">Choose category</option>{roots.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select></label>
        <label>Subcategory<select name="subcategory" required defaultValue={record?.subcategory_id ?? ""} disabled={isArchived}>
          <option value="">Choose subcategory</option>{categories.filter((category) => category.parent).map((category) =>
            <option key={category.id} value={category.id}>{categoryLabel(category.id)}</option>)}
        </select></label>
        <label>Pricing<select name="pricing" defaultValue={record?.pricing ?? "Fixed"} disabled={isArchived}><option>Fixed</option><option>Hourly</option></select></label>
        <label>Price (₹)<input name="rate" inputMode="decimal" required defaultValue={record ? money(record.rate_paise) : ""} disabled={isArchived}/></label>
        <label>Minimum booking (₹)<input name="minimum" inputMode="decimal" required defaultValue={record ? money(record.minimum_paise) : "0"} disabled={isArchived}/></label>
        <label>Duration (minutes)<input name="duration" type="number" min="1" max="1440" required defaultValue={record?.duration_minutes ?? 60} disabled={isArchived}/></label>
        <label>Status<select name="status" defaultValue={record?.status === "Active" ? "Active" : "Inactive"} disabled={isArchived}><option>Inactive</option><option>Active</option></select></label>
        <label>Acceptance (minutes)<input name="acceptance" type="number" min="1" max="10080" required defaultValue={record?.acceptance_minutes ?? 10} disabled={isArchived}/></label>
        <label>Expiry (minutes)<input name="expiry" type="number" min="1" max="10080" required defaultValue={record?.expiry_minutes ?? 15} disabled={isArchived}/></label>
        <label>Description<textarea name="description" maxLength={500} defaultValue={record?.description ?? ""} disabled={isArchived}/></label>
      </div>
      <fieldset><legend>Booking modes</legend>
        <label className="bk-check"><input type="checkbox" name="instant" defaultChecked={record?.instant ?? false} disabled={isArchived}/>Instant booking</label>
        <label className="bk-check"><input type="checkbox" name="scheduled" defaultChecked={record?.scheduled ?? true} disabled={isArchived}/>Scheduled booking</label>
        <label className="bk-check"><input type="checkbox" name="reschedule" defaultChecked={record?.rescheduling ?? false} disabled={isArchived}/>Allow rescheduling</label>
        <label className="bk-check"><input type="checkbox" name="provider" defaultChecked={record?.provider_extra_charges ?? false} disabled={isArchived}/>Require customer approval for provider extra charges</label>
      </fieldset>
      <div className="bk-fields">
        <label>Advance window (days)<input name="advance" type="number" min="1" max="365" defaultValue={record?.advance_days ?? 7} disabled={isArchived}/></label>
        <label>Minimum notice (minutes)<input name="notice" type="number" min="0" max="525599" defaultValue={record?.notice_minutes ?? 60} disabled={isArchived}/></label>
        <label>Slot starts (HH:MM, comma-separated)<input name="slots" maxLength={500} defaultValue={record?.slot_minutes.map(time).join(", ") ?? ""} disabled={isArchived}/></label>
      </div>
      <fieldset><legend>Required skill mappings</legend>
        {skills.length ? skills.map((skill) => <label className="bk-check" key={skill.id}>
          <input type="checkbox" name="skills" value={skill.id} defaultChecked={checkedSkills.has(skill.id)} disabled={isArchived}/>
          {skill.name} · {categoryLabel(skill.child ?? skill.category)}
        </label>) : <p>No active skill mappings are available.</p>}
      </fieldset>
      <fieldset><legend><MapPin size={15}/> Live service zones</legend>
        {zones.length ? zones.map((zone) => <label className="bk-check" key={zone.id}>
          <input type="checkbox" name="zones" value={zone.id} defaultChecked={zonesForForm.has(zone.id)} disabled={isArchived}/>{labelForZone(zone.id)}
        </label>) : <p>No live service zones are available.</p>}
      </fieldset>
      {isArchived ? <p>This service is archived and cannot be restored.</p> : <button className="bk-primary" type="submit">Save service</button>}
    </form>;
  };

  return <AdminLayout secured activePage="booking" zone="All Zones" onZoneChange={() => undefined} pending={0}>
    <section className="bk">
      <header className="bk-row"><div><h1>Service &amp; Booking Configuration</h1>
        <p>Live configuration · Prices are stored in paise. Payment processing is not configured here.</p></div></header>
      {message && <p role="status">{message}</p>}
      <article><h2>Platform booking rules</h2>
        {rules && <p>Published version {rules.version} · {new Date(rules.published_at).toLocaleString("en-IN")}</p>}
        {!rules && <p>No global rules have been published yet. Values below must be supplied before the first publish.</p>}
        <form action={publishAdminBookingRules} className="bk-live-form">
          <div className="bk-fields">
            <label>Default platform commission (%)<input name="commission" inputMode="decimal" required defaultValue={rules ? String(rules.commission_bps / 100) : ""}/></label>
            <label>Default GST (%)<input name="gst" inputMode="decimal" required defaultValue={rules ? String(rules.gst_bps / 100) : ""}/></label>
            <label>Convenience fee (₹)<input name="fee" inputMode="decimal" required defaultValue={rules ? money(rules.convenience_paise) : ""}/></label>
            <label>Free cancellation window (hours)<input name="window" type="number" min="0" max="8760" required defaultValue={rules?.free_cancellation_hours ?? ""}/></label>
            <label>Late cancellation fee (₹)<input name="late" inputMode="decimal" required defaultValue={rules ? money(rules.late_cancellation_paise) : ""}/></label>
          </div>
          <label className="bk-check"><input type="checkbox" name="approval" defaultChecked={rules?.require_extra_approval ?? false}/>Require approval for provider-added extra charges</label>
          <button className="bk-primary" type="submit">Publish new rules version</button>
        </form>
      </article>
      <article><div className="bk-row"><h2>Service configurations</h2><details><summary>Add service</summary>{form()}</details></div>
        {!services.length && <p>No services are configured.</p>}
        {services.map((service) => <details className="bk-live-service" key={service.service_id}>
          <summary>{service.name} · {categoryLabel(service.subcategory_id)} · ₹{money(service.rate_paise)} · {service.status}</summary>
          {form(service)}
        </details>)}
      </article>
    </section>
  </AdminLayout>;
}
