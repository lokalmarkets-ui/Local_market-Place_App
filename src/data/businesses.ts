import type { Zone } from "./dashboard";

export const businessStatuses = ["Tier 2 Verified", "GST Pending"] as const;
export type BusinessStatus = (typeof businessStatuses)[number];

export interface Business {
  id: string;
  name: string;
  owner: string;
  gstin: string;
  zone: Exclude<Zone, "All Zones">;
  staff: number;
  approvedBranches: number;
  pendingBranches: number;
  status: BusinessStatus;
}

export const demoBusinesses: Business[] = [
  { id: "BIZ-204", name: "CoolCare AHM Pvt. Ltd.", owner: "Nikhil Desai", gstin: "DEMO-GST-204", zone: "West Zone", staff: 6, approvedBranches: 2, pendingBranches: 1, status: "Tier 2 Verified" },
  { id: "BIZ-219", name: "Shreeji Electricals", owner: "Bharat Dave", gstin: "DEMO-GST-219", zone: "East Zone", staff: 4, approvedBranches: 1, pendingBranches: 0, status: "GST Pending" },
  { id: "BIZ-223", name: "Westline Home Services", owner: "Meera Vora", gstin: "DEMO-GST-223", zone: "West Zone", staff: 11, approvedBranches: 2, pendingBranches: 0, status: "Tier 2 Verified" },
  { id: "BIZ-231", name: "Sabarmati Care Services", owner: "Nisha Shah", gstin: "DEMO-GST-231", zone: "East Zone", staff: 8, approvedBranches: 1, pendingBranches: 1, status: "GST Pending" },
  { id: "BIZ-237", name: "Aster Appliance Care", owner: "Jay Soni", gstin: "DEMO-GST-237", zone: "West Zone", staff: 7, approvedBranches: 1, pendingBranches: 0, status: "Tier 2 Verified" },
  { id: "BIZ-244", name: "Brightline Facility Services", owner: "Kavita Patel", gstin: "DEMO-GST-244", zone: "East Zone", staff: 15, approvedBranches: 3, pendingBranches: 1, status: "Tier 2 Verified" },
];

export function formatBranches(business: Business) {
  if (business.approvedBranches === 1 && business.pendingBranches === 0) return "1 HQ";
  const approved = `${business.approvedBranches} Approved`;
  return business.pendingBranches ? `${approved} (${business.pendingBranches} Pending)` : approved;
}
