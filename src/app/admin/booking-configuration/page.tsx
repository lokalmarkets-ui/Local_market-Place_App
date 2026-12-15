import { BookingConfiguration } from "../../../components/booking-configuration";
import { BookingConfigurationLive, type BookingRule, type ServiceRecord } from "../../../components/booking-configuration-live";
import { AdminUnavailable } from "../../../components/admin-unavailable";
import { requireSuperAdmin } from "../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import "./booking.css";

export const metadata = { title:"Service & Booking Configuration | Lokal Market" };
export const dynamic = "force-dynamic";

export default async function BookingPage({searchParams}:PageProps<"/admin/booking-configuration">) {
  const secured=await requireSuperAdmin();
  if(!secured) return <BookingConfiguration secured={false}/>;

  const supabase=await createSupabaseServerClient({readOnly:true});
  const [services,rules,places,categories,subcategories,mappings,skills]=await Promise.all([
    supabase.rpc("admin_service_directory",{p_search:null,p_limit:100,p_before_created_at:null,p_before_id:null}),
    supabase.rpc("admin_booking_rules"),
    supabase.rpc("admin_geography_tree"),
    supabase.from("service_categories").select("id,name,status").order("display_order").order("id"),
    supabase.from("service_subcategories").select("id,category_id,name,status").order("display_order").order("id"),
    supabase.from("skill_categories").select("id,skill_id,category_id,subcategory_id").order("id"),
    supabase.from("skills").select("id,name,status").order("name").order("id"),
  ]);
  if([services,rules,places,categories,subcategories,mappings,skills].some(result=>result.error)) {
    return <AdminUnavailable activePage="booking" title="Service & Booking Configuration"
      detail="Live service configuration is unavailable. No preview data was loaded."/>;
  }

  const skillById=new Map((skills.data??[]).map(skill=>[skill.id,skill]));
  const liveSkills=(mappings.data??[]).flatMap(mapping=>{
    const skill=skillById.get(mapping.skill_id);
    return skill && skill.status==="Active"?[{id:mapping.id,name:skill.name,category:mapping.category_id,child:mapping.subcategory_id}]:[];
  });
  const initialCategories=[
    ...(categories.data??[]).map(category=>({id:category.id,parent:null,name:category.name,status:category.status})),
    ...(subcategories.data??[]).map(category=>({id:category.id,parent:category.category_id,name:category.name,status:category.status})),
  ];
  const initialPlaces=((places.data??[]) as {place_id:string;level:string;name:string;parent_id:string|null;active:boolean;archived:boolean;availability:string}[])
    .map(place=>({id:place.place_id,level:place.level,name:place.name,parent:place.parent_id,active:place.active,archived:place.archived,availability:place.availability}));
  const initialServices=(services.data??[]) as ServiceRecord[];
  const initialRules=((rules.data??[]) as BookingRule[])[0]??null;
  const {error,saved}=await searchParams;
  const message=error==="unavailable"?"Geography data is unavailable. Service changes were not saved."
    :error?"The database rejected that change. Review the values and your access, then try again."
    :saved==="service"?"Service configuration saved."
    :saved==="rules"?"A new global rule version was published."
    :undefined;
  return <BookingConfigurationLive services={initialServices} rules={initialRules} places={initialPlaces}
    categories={initialCategories} skills={liveSkills} message={message}/>;
}
