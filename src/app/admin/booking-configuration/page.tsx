import { BookingConfiguration } from "../../../components/booking-configuration";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import "./booking.css";

export const metadata = { title:"Service & Booking Configuration | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function BookingPage() {
  return <BookingConfiguration secured={await requireSuperAdmin()}/>;
}
