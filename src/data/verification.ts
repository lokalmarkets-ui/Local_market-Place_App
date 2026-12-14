export const statuses = ["Pending", "Under review", "Approved", "Rejected"] as const;
export type Status = typeof statuses[number];
export const business = "Professional Business";
export const freelance = "Freelance";
export type DocumentStatus = "Pending" | "Approved" | "Rejected" | "Resubmission requested";
export type ReviewFile = { title: string; status: DocumentStatus };

const names = [
  "CoolCare AHM — Bodakdev Branch", "Kiran Joshi", "Bright Tile Co.", "Meera Shah",
  "City Electric", "Dev Rao", "Clean Nest", "Riya Patel", "West Repairs", "Harsh Jain",
  "Fresh Finish", "Isha Desai", "East Plumbing", "Amit Roy", "Nina Sen", "Jay Shah",
  "Raj Das", "Ravi Dave", "Asha Rao", "Safe Wiring", "Neha Shah", "Sunny Paints",
  "Dhruv Patel", "Tara Roy",
];

// Fixed demo snapshot at noon on 12 December.
export const requests = names.map((name, i) => {
  const company = i % 2 === 0 && i < 14 || i === 19 || i === 21;
  const hours = [26, 4, 25, 24][i] ?? 22 - i % 18;
  const status: Status = statuses[Math.floor(Math.max(0, i - 16) / 2)];
  const east = i % 4 >= 2;
  const titles = company ? ["GST Registration", "Shop Act Certificate"] : ["Government Photo ID", "Trade Certificate"];
  const files: ReviewFile[] = titles.map(title => ({title, status: status === "Approved" ? "Approved" : "Pending"}));
  return {
    requestId: "KYC-" + (4488 + i), files, history: [] as string[],
    name, status, hours,
    id: company ? "BIZ-" + (204 + i) : "PRO-" + (4488 + i),
    type: company ? business : freelance,
    category: ["AC repair", "Electrical", "Home maintenance", "Cleaning"][i % 4],
    submission: company ? "Multi-Branch Approval" : "Tier 2 Upgrade",
    documents: company ? "GST & Shop Act" : "Govt ID + Trade Cert",
    zone: east ? "East Zone" : "West Zone",
    locality: ["Bodakdev", "Satellite", "Maninagar", "Nikol"][i % 4],
    registered: (i + 1) + " Nov 2026",
    submitted: hours > 12 ? "2026-12-11" : "2026-12-12",
    mobile: "+91 ••••• •••" + (30 + i),
    missing: false,
    remarks: [status === "Rejected" ? "Category mismatch" : status === "Approved" ? "Review complete" : "Submission received"],
  };
});
export type Verification = typeof requests[number];
export function ready(row: Verification) {
  return !row.missing && row.files.length === 2 && row.files.every(file => file.status === "Approved");
}
export function overdue(row: Verification) {
  return row.hours >= 24 && (row.status === "Pending" || row.status === "Under review");
}
