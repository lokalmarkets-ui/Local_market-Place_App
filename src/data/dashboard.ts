export type VerificationStatus = "Documents pending" | "Pending approval" | "Approved";
export type Zone = "All Zones" | "West Zone" | "East Zone";

export interface Provider {
  id: string;
  name: string;
  type: "Professional Business" | "Freelance Provider";
  zone: Exclude<Zone, "All Zones">;
  status: VerificationStatus;
  checks: string;
  plan: string;
}

export const admin = { name: "Aarav Mehta", initials: "AM", role: "Super Admin" };
export const city = "Ahmedabad";
export const zones: Zone[] = ["All Zones", "West Zone", "East Zone"];

export const statistics = {
  "All Zones": { customers: 12840, growth: 14, freelancers: 486, businesses: 142, verified: 590, pending: 38, bookings: 1610, completed: 1428, cancelled: 64, revenue: 1840000, subscriptionRevenue: 210000, active: 98, expired: 11 },
  "West Zone": { customers: 7210, growth: 16, freelancers: 272, businesses: 82, verified: 333, pending: 21, bookings: 920, completed: 829, cancelled: 35, revenue: 1050000, subscriptionRevenue: 120000, active: 57, expired: 6 },
  "East Zone": { customers: 5630, growth: 12, freelancers: 214, businesses: 60, verified: 257, pending: 17, bookings: 690, completed: 599, cancelled: 29, revenue: 790000, subscriptionRevenue: 90000, active: 41, expired: 5 },
} satisfies Record<Zone, Record<string, number>>;

export const demoProviders: Provider[] = [
  { id: "coolcare", name: "CoolCare AHM Services", type: "Professional Business", zone: "West Zone", status: "Documents pending", checks: "Owner 18+ confirmed · GST verified", plan: "Premium Business" },
  { id: "ramesh", name: "Rameshbhai Patel", type: "Freelance Provider", zone: "East Zone", status: "Pending approval", checks: "Age 18+ confirmed · GST N/A", plan: "Free Forever" },
  { id: "urban", name: "Urban Spark Electricals", type: "Professional Business", zone: "West Zone", status: "Approved", checks: "Owner 18+ confirmed · GST verified", plan: "Premium Business" },
];

const count = new Intl.NumberFormat("en-IN");
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", notation: "compact", maximumFractionDigits: 1,
});

export const formatCount = (value: number) => count.format(value);
export const formatINR = (value: number) => rupees.format(value);
