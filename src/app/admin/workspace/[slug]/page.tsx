import { notFound } from "next/navigation";
import { AdminWorkspace } from "../../../../components/admin-workspace";
import { screenBySlug } from "../../../../data/admin-workspace";
import { requireSuperAdmin } from "../../../../lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function WorkspacePage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  const screen=screenBySlug(slug);
  if(!screen) notFound();
  return <AdminWorkspace screen={screen} secured={await requireSuperAdmin()}/>;
}
