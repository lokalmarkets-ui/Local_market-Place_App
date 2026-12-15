"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function text(form: FormData, key: string, max: number) {
  const value = form.get(key);
  if (typeof value !== "string" || value.length > max) throw new Error("Invalid service configuration");
  return value.trim();
}

function integer(form: FormData, key: string, min: number, max: number) {
  const value = text(form, key, 12);
  if (!/^\d+$/.test(value)) throw new Error("Invalid service configuration");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) throw new Error("Invalid service configuration");
  return parsed;
}

function moneyPaise(form: FormData, key: string, allowZero = true) {
  const value = text(form, key, 16);
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(value)) throw new Error("Invalid service configuration");
  const parsed = Math.round(Number(value) * 100);
  if (!Number.isSafeInteger(parsed) || parsed < (allowZero ? 0 : 1)) throw new Error("Invalid service configuration");
  return parsed;
}

function checked(form: FormData, key: string) {
  const value = form.get(key);
  return value === "on" || value === "true";
}

function ids(form: FormData, key: string, limit: number) {
  const values = form.getAll(key);
  if (values.length > limit || values.some((value) => typeof value !== "string" || !uuid.test(value))) {
    throw new Error("Invalid service configuration");
  }
  return values as string[];
}

function slotMinutes(value: string) {
  if (!value) return [];
  const slots = value.split(",").map((part) => part.trim());
  if (slots.length > 100 || slots.some((slot) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot))) {
    throw new Error("Invalid service configuration");
  }
  return slots.map((slot) => Number(slot.slice(0, 2)) * 60 + Number(slot.slice(3)));
}

export async function saveAdminService(form: FormData) {
  if (!(await requireSuperAdmin())) throw new Error("Super Admin authentication is required.");
  const id = text(form, "id", 36);
  const category = text(form, "category", 36);
  const subcategory = text(form, "subcategory", 36);
  if ((id && !uuid.test(id)) || !uuid.test(category) || !uuid.test(subcategory)) throw new Error("Invalid service configuration");

  const scheduled = checked(form, "scheduled");
  const supabase = await createSupabaseServerClient();
  const geography = await supabase.rpc("admin_geography_tree");
  if (geography.error) redirect("/admin/booking-configuration?error=unavailable");
  const places = (geography.data ?? []) as { place_id: string; level: string; parent_id: string | null }[];
  const chosenZones = ids(form, "zones", 100);
  const zoneSet = new Set(chosenZones);
  const parentById = new Map(places.map((place) => [place.place_id, place.parent_id]));
  const pinMappings = places.filter((place) => {
    if (place.level !== "Pincode" || !place.parent_id) return false;
    const zoneId = parentById.get(place.parent_id);
    return !!zoneId && zoneSet.has(zoneId);
  }).map((place) => place.place_id);
  if (pinMappings.length > 500) throw new Error("Choose fewer service zones");

  const pricing = text(form, "pricing", 12);
  const status = text(form, "status", 12);
  if (!(pricing === "Fixed" || pricing === "Hourly") || !(status === "Active" || status === "Inactive")) {
    throw new Error("Invalid service configuration");
  }
  const instant = checked(form, "instant");
  const skills = ids(form, "skills", 50);
  const slots = scheduled ? slotMinutes(text(form, "slots", 500)) : [];
  const { error } = await supabase.rpc("save_admin_service", {
    p_id: id || null,
    p_category: category,
    p_subcategory: subcategory,
    p_name: text(form, "name", 100),
    p_description: text(form, "description", 500),
    p_status: status,
    p_pricing: pricing,
    p_rate_paise: moneyPaise(form, "rate", false),
    p_minimum_paise: moneyPaise(form, "minimum"),
    p_duration: integer(form, "duration", 1, 1440),
    p_instant: instant,
    p_scheduled: scheduled,
    p_advance_days: scheduled ? integer(form, "advance", 1, 365) : null,
    p_notice_minutes: scheduled ? integer(form, "notice", 0, 525599) : null,
    p_acceptance: integer(form, "acceptance", 1, 10080),
    p_expiry: integer(form, "expiry", 1, 10080),
    p_rescheduling: scheduled && checked(form, "reschedule"),
    p_provider_extra_charges: checked(form, "provider"),
    p_skills: skills,
    p_locations: pinMappings,
    p_slots: slots,
  });
  if (error) redirect("/admin/booking-configuration?error=save");
  revalidatePath("/admin/booking-configuration");
  redirect("/admin/booking-configuration?saved=service");
}

export async function publishAdminBookingRules(form: FormData) {
  if (!(await requireSuperAdmin())) throw new Error("Super Admin authentication is required.");
  const supabase = await createSupabaseServerClient();
  const commission = moneyPaise(form, "commission", true);
  const gst = moneyPaise(form, "gst", true);
  if (commission > 10000 || gst > 10000) throw new Error("Percentages must be between 0 and 100.");
  const { error } = await supabase.rpc("publish_admin_booking_rules", {
    p_commission_bps: commission,
    p_gst_bps: gst,
    p_convenience_paise: moneyPaise(form, "fee"),
    p_free_cancellation_hours: integer(form, "window", 0, 8760),
    p_late_cancellation_paise: moneyPaise(form, "late"),
    p_require_extra_approval: checked(form, "approval"),
  });
  if (error) redirect("/admin/booking-configuration?error=rules");
  revalidatePath("/admin/booking-configuration");
  redirect("/admin/booking-configuration?saved=rules");
}
