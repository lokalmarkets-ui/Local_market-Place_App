import { SkillsManagement } from "../../../components/skills-management";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import "./skills.css";

export const metadata = { title:"Skills & Service Attributes | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function SkillsPage() {
  return <SkillsManagement secured={await requireSuperAdmin()}/>;
}
