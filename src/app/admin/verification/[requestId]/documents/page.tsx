import { notFound } from "next/navigation";
import { DocumentReview } from "../../../../../components/document-review";
import { requests } from "../../../../../data/verification";
import { requireSuperAdmin } from "../../../../../lib/supabase/admin";
import "./documents.css";

export const metadata = { title: "Private Document Review | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function DocumentsPage({ params }: { params: Promise<{requestId: string}> }) {
  const secured = await requireSuperAdmin();
  const {requestId} = await params;
  if (!secured && !requests.some(row => row.requestId === requestId)) notFound();
  return <DocumentReview key={requestId} requestId={requestId} secured={secured}/>;
}
