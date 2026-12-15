"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function interveneBooking(form: FormData) {
  if (!(await requireSuperAdmin())) throw new Error("Super Admin authentication is required.");
  const id = form.get("booking_id");
  const expected = form.get("expected_status");
  const action = form.get("action");
  const reason = form.get("reason");
  const newTime = form.get("new_scheduled_at");
  if (typeof id !== "string" || !uuid.test(id) || typeof expected !== "string"
      || !["requested", "confirmed"].includes(expected) || typeof action !== "string"
      || !["confirm", "cancel", "reschedule"].includes(action) || typeof reason !== "string"
      || reason.trim().length < 1 || reason.trim().length > 500) {
    throw new Error("Invalid booking intervention");
  }
  let scheduledAt: string | null = null;
  if (action === "reschedule") {
    if (typeof newTime !== "string" || !newTime) throw new Error("Choose a new booking time");
    const parsed = new Date(newTime);
    if (!Number.isFinite(parsed.valueOf()) || parsed <= new Date()) throw new Error("Choose a future booking time");
    scheduledAt = parsed.toISOString();
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_intervene_booking", {
    p_id: id,
    p_expected_status: expected,
    p_action: action,
    p_reason: reason.trim(),
    p_new_scheduled_at: scheduledAt,
  });
  if (error) redirect(`/admin/workspace/booking-intervention?booking=${id}&error=stale`);
  revalidatePath("/admin/workspace/bookings");
  revalidatePath("/admin/workspace/booking-intervention");
  redirect(`/admin/workspace/booking-intervention?booking=${id}&saved=1`);
}
