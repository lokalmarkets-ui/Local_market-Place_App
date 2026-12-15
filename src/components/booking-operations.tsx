import Link from "next/link";
import { AdminLayout } from "./admin-layout";
import { interveneBooking } from "../app/admin/booking-operations/actions";

export type BookingRecord = {
  booking_id: string; customer_id: string; provider_id: string | null; service_id: string; service_name: string; status: string;
  scheduled_at: string; price_paise: number; commission_bps: number; convenience_paise: number; created_at: string;
};
export type BookingEvent = { event: string; previous_status: string | null; next_status: string; reason: string | null; actor_id: string | null; scheduled_at: string; created_at: string };

const money = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(paise / 100);
const stamp = (value: string) => new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(value));
const idText = (value: string) => value.slice(0, 8).toUpperCase();

export function BookingOperations({ rows, booking, history = [], error, saved }: {
  rows: BookingRecord[]; booking?: BookingRecord; history?: BookingEvent[]; error?: string; saved?: boolean;
}) {
  return <AdminLayout zone="All Zones" onZoneChange={() => undefined} pending={rows.length} secured activePage="operations" titleOverride={booking ? "Booking Detail / Intervention" : "Booking Operations List"}>
    <section className="ops" aria-labelledby="booking-ops-title">
      <div className="ops-top"><div><span className="ops-kicker">Lokal Market · Booking Ops</span>
        <h1 id="booking-ops-title">{booking ? "Booking Detail / Intervention" : "Booking Operations List"}</h1>
        <p>Hosted booking records and audited status operations. Customer and provider names are not available in this schema.</p>
      </div>{booking && <Link href="/admin/workspace/bookings">Back to bookings</Link>}</div>
      {saved && <p role="status" className="ops-notice">Booking operation saved and recorded in history.</p>}
      {error && <p role="alert" className="ops-error">The booking changed or the operation was rejected. Reload the record before retrying.</p>}
      {!booking ? <>
        {!rows.length ? <div className="ops-empty"><strong>No bookings are recorded.</strong><span>This project has no booking records in the connected schema.</span></div>
          : <div className="ops-table-wrap"><table><thead><tr><th>Booking</th><th>Service snapshot</th><th>State</th><th>Scheduled</th><th>Price</th><th>Action</th></tr></thead>
            <tbody>{rows.map((row) => <tr key={row.booking_id}>
              <td>{idText(row.booking_id)}</td><td>{row.service_name}</td><td>{row.status}</td><td>{stamp(row.scheduled_at)}</td><td>{money(row.price_paise)}</td>
              <td><Link className="ops-row-action" href={`/admin/workspace/booking-intervention?booking=${row.booking_id}`}>Inspect</Link></td>
            </tr>)}</tbody></table></div>}
        <p>{rows.length} recent booking{rows.length === 1 ? "" : "s"} · page limit 100.</p>
      </> : <>
        <article className="booking-detail-card">
          <h2>{booking.service_name}</h2>
          <dl><dt>Booking ID</dt><dd>{booking.booking_id}</dd><dt>Status</dt><dd>{booking.status}</dd>
            <dt>Scheduled</dt><dd>{stamp(booking.scheduled_at)}</dd><dt>Price snapshot</dt><dd>{money(booking.price_paise)}</dd>
            <dt>Customer reference</dt><dd>{booking.customer_id}</dd><dt>Provider reference</dt><dd>{booking.provider_id ?? "Unassigned"}</dd>
            <dt>Created</dt><dd>{stamp(booking.created_at)}</dd></dl>
        </article>
        <article><h2>Allowed operations</h2>
          {booking.status === "requested" && <form action={interveneBooking} className="booking-intervention-form">
            <input type="hidden" name="booking_id" value={booking.booking_id}/><input type="hidden" name="expected_status" value={booking.status}/>
            <input type="hidden" name="action" value="confirm"/><label>Audit reason<input name="reason" required maxLength={500}/></label>
            <button className="ops-primary" type="submit">Confirm booking</button>
          </form>}
          {["requested", "confirmed"].includes(booking.status) && <form action={interveneBooking} className="booking-intervention-form">
            <input type="hidden" name="booking_id" value={booking.booking_id}/><input type="hidden" name="expected_status" value={booking.status}/>
            <input type="hidden" name="action" value="cancel"/><label>Cancellation reason<input name="reason" required maxLength={500}/></label>
            <button type="submit">Cancel booking</button>
          </form>}
          {booking.status === "confirmed" && <form action={interveneBooking} className="booking-intervention-form">
            <input type="hidden" name="booking_id" value={booking.booking_id}/><input type="hidden" name="expected_status" value={booking.status}/>
            <input type="hidden" name="action" value="reschedule"/><label>New scheduled time<input name="new_scheduled_at" type="datetime-local" required/></label>
            <label>Reschedule reason<input name="reason" required maxLength={500}/></label><button type="submit">Reschedule booking</button>
          </form>}
          {!(["requested", "confirmed"].includes(booking.status)) && <p>No intervention is allowed for the current booking state.</p>}
          <p>Provider reassignment and payment/refund actions are not available in this database schema.</p>
        </article>
        <article><h2>Booking history</h2>
          {!history.length ? <p>No history events are recorded.</p> : <ol className="booking-history">{history.map((event, index) => <li key={`${event.created_at}-${index}`}>
            <strong>{event.event} · {event.previous_status ?? "new"} → {event.next_status}</strong>
            <span>{stamp(event.created_at)} · scheduled {stamp(event.scheduled_at)}</span>
            {event.reason && <p>{event.reason}</p>}
          </li>)}</ol>}
        </article>
      </>}
    </section>
  </AdminLayout>;
}
