import Link from "next/link";

export default function MissingRequest() {
  return <div className="empty-state"><h1>Verification request unavailable</h1>
    <Link href="/admin/verification">Back to Verification Queue</Link></div>;
}
