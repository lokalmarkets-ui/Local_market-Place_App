import { Inbox, LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import type { CustomerStatus } from "../data/customers";
import type { VerificationStatus } from "../data/dashboard";

export function StatCard({ label, value, detail, revenue, positive }: {
  label: string; value: string; detail: string; revenue?: boolean; positive?: boolean;
}) {
  return <div className="stat-card">
    <dt>{label}</dt>
    <dd className={revenue ? "stat-value red" : "stat-value"}>{value}</dd>
    <dd className={positive ? "stat-detail green" : "stat-detail"}>{detail}</dd>
  </div>;
}

const statusTone = {
  Approved: "approved",
  Active: "approved",
  "Documents pending": "pending",
  "Pending approval": "pending",
  "Review Hold": "pending",
  Restricted: "restricted",
} satisfies Record<VerificationStatus | CustomerStatus, string>;

export function StatusBadge({ status }: { status: VerificationStatus | CustomerStatus }) {
  return <span className={`status ${statusTone[status]}`}>
    <span aria-hidden="true" />{status}
  </span>;
}

type TableName = { label: string; labelledBy?: never } | { label?: never; labelledBy: string };

export function DataTable({ columns, children, label, labelledBy }: { columns: string[]; children: ReactNode } & TableName) {
  return <div className="table-scroll" role="region" aria-label={label ?? "Provider records"} tabIndex={0}>
    <table aria-label={label} aria-labelledby={labelledBy}>
      <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>;
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-state"><Inbox aria-hidden="true" /><strong>{title}</strong><p>{detail}</p></div>;
}

export function LoadingState() {
  return <div className="empty-state" role="status"><LoaderCircle aria-hidden="true" />Loading admin overview…</div>;
}
