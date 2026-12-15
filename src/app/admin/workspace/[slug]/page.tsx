import { notFound, redirect } from "next/navigation";
import { AdminWorkspace } from "../../../../components/admin-workspace";
import { BookingOperations, type BookingEvent, type BookingRecord } from "../../../../components/booking-operations";
import { AdminUnavailable } from "../../../../components/admin-unavailable";
import { CatalogAudit, type CatalogAuditEvent } from "../../../../components/catalog-audit";
import { CatalogStatistics, type CatalogStatistic } from "../../../../components/catalog-statistics";
import { screenBySlug } from "../../../../data/admin-workspace";
import { requireSuperAdmin } from "../../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function WorkspacePage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{booking?:string;error?:string;saved?:string}>}) {
  const {slug}=await params;
  const screen=screenBySlug(slug);
  if(!screen) notFound();
  const secured=await requireSuperAdmin();
  if(!secured || !["bookings","booking-intervention","audit-logs","analytics"].includes(slug)) return <AdminWorkspace screen={screen} secured={secured}/>;

  if(slug==="audit-logs") {
    const supabase=await createSupabaseServerClient({readOnly:true});
    const {data,error}=await supabase.rpc("catalog_audit",{before_time:null,before_id:null});
    if(error) return <AdminUnavailable activePage="operations" title={screen.title}
      detail="Catalog audit history is unavailable for this account. No preview records were loaded."/>;
    return <CatalogAudit rows={(data??[]) as CatalogAuditEvent[]}/>;
  }

  if(slug==="analytics") {
    const supabase=await createSupabaseServerClient({readOnly:true});
    const [statistics,categories]=await Promise.all([
      supabase.rpc("catalog_statistics"),
      supabase.from("service_categories").select("id,name").order("display_order").order("id"),
    ]);
    if(statistics.error || categories.error) return <AdminUnavailable activePage="operations" title={screen.title}
      detail="Catalog metrics are unavailable for this account. No preview records were loaded."/>;
    const names=new Map((categories.data??[]).map((category)=>[category.id,category.name]));
    const rows=((statistics.data??[]) as CatalogStatistic[]).map((row)=>({...row,name:names.get(row.category_id)??"Archived category"}));
    return <CatalogStatistics rows={rows}/>;
  }

  const query=await searchParams;
  if(slug==="booking-intervention"&&!query.booking) redirect("/admin/workspace/bookings");
  if(query.booking&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(query.booking)) notFound();
  const supabase=await createSupabaseServerClient({readOnly:true});
  const bookingId=slug==="booking-intervention"?query.booking:null;
  const {data,error}=await supabase.rpc("admin_booking_directory",{
    p_search:bookingId??null,p_status:null,p_limit:100,p_before_created_at:null,p_before_id:null,
  });
  if(error) return <AdminUnavailable activePage="operations" title={screen.title}
    detail="The hosted booking directory is unavailable. No preview records were loaded."/>;
  const records=((data??[]) as BookingRecord[]);
  if(!bookingId) return <BookingOperations rows={records} error={query.error==="stale"?query.error:undefined}/>;
  const booking=records.find((row)=>row.booking_id===bookingId);
  if(!booking) return <BookingOperations rows={[]} error={query.error==="stale"?query.error:undefined}/>;
  const history=await supabase.rpc("admin_booking_history",{p_id:booking.booking_id});
  if(history.error) return <AdminUnavailable activePage="operations" title={screen.title}
    detail="Booking history is unavailable. No preview records were loaded."/>;
  return <BookingOperations rows={records} booking={booking} history={(history.data??[]) as BookingEvent[]}
    error={query.error==="stale"?query.error:undefined} saved={query.saved==="1"}/>;
}
