// Disposable ADM-10 services, coverage and booking-rules security checks.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";

const {PGlite}=createRequire(import.meta.url)("../.local/supabase-validation/node_modules/@electric-sql/pglite");
const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const db=new PGlite(),query=(sql,params)=>db.query(sql,params),id=()=>randomUUID();
const value=async(sql,params)=>Object.values((await query(sql,params)).rows[0])[0];
try {
  await db.exec(read("tests/disposable-platform.sql"));
  for(const file of ["20261211000100_phase_01_foundation","20261212050100_provider_business","20261212050200_verification","20261212080100_catalog_foundation","20261212080200_provider_catalog"])
    await db.exec(read("supabase/migrations/"+file+".sql"));
  await db.exec(read("docs/migration-candidates/20261214090100_geography_foundation.sql"));
  await db.exec(read("docs/migration-candidates/20261214090500_service_booking_configuration.sql"));
  await db.exec(read("docs/migration-candidates/20261214090600_booking_operations.sql"));
  const admin=id(),outsider=id(),customer=id();
  await query("insert into auth.users(id) values ($1),($2),($3)",[admin,outsider,customer]);
  await query("insert into lokal_private.admin_role_assignments(profile_id,role_id) select $1,id from lokal_private.admin_roles where code='super_admin'",[admin]);
  const login=async(user,aal=2)=>{await db.exec("reset role; set role authenticated");await query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,aal:"aal"+aal})]);};
  const category=id(),subcategory=id(),skill=id(),skillMap=id(),inactiveSkill=id(),inactiveMap=id();
  await query(`insert into public.service_categories(id,name,slug,icon_key,card_background,display_order,status)
    values ($1,'Home Services','home-services','Electrical','Rose Tint',1,'Active')`,[category]);
  await query(`insert into public.service_subcategories(id,category_id,name,slug,icon_key,card_background,display_order,status)
    values ($1,$2,'Electrical','electrical','Electrical','Rose Tint',1,'Active')`,[subcategory,category]);
  await query("insert into public.skills(id,name,description,status,display_order) values ($1,'Wiring','Wiring work','Active',1),($2,'Legacy skill','Legacy','Inactive',2)",[skill,inactiveSkill]);
  await query("insert into public.skill_categories(id,skill_id,category_id,subcategory_id) values ($1,$2,$3,$4),($5,$6,$3,$4)",[skillMap,skill,category,subcategory,inactiveMap,inactiveSkill]);
  const loginAdmin=()=>login(admin);
  await loginAdmin();
  const city=await value("select public.save_admin_geography('City',null,null,'Gujarat','Ahmedabad',true,'Live',false)");
  const zone=await value("select public.save_admin_geography('Service Zone',null,$1,null,'West',true,'Live',false)",[city]);
  const locality=await value("select public.save_admin_geography('Locality',null,$1,null,'Navrangpura',true,'Live',false)",[zone]);
  const mapping=await value("select public.save_admin_geography('Pincode',null,$1,null,'380009',true,'Live',false)",[locality]);

  const defaults={id:null,category,subcategory,name:"Electrical visit",description:"Residential wiring",status:"Active",pricing:"Fixed",
    rate:35000,minimum:0,duration:60,instant:false,scheduled:true,advance:7,notice:60,acceptance:10,expiry:15,
    rescheduling:true,providerExtra:false,skills:[skillMap],locations:[mapping],slots:[540,720]};
  const save=async(patch={})=>{
    const x={...defaults,...patch};
    return value(`select public.save_admin_service($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
      [x.id,x.category,x.subcategory,x.name,x.description,x.status,x.pricing,x.rate,x.minimum,x.duration,x.instant,x.scheduled,
       x.advance,x.notice,x.acceptance,x.expiry,x.rescheduling,x.providerExtra,x.skills,x.locations,x.slots]);
  };
  await db.exec("set role anon");
  let publicRows=await query("select id from public.services");
  assert.equal(publicRows.rows.length,0);
  await assert.rejects(query("select * from public.admin_service_directory()"),e=>e.code==="42501");
  await login(outsider);
  await assert.rejects(query("select * from public.admin_service_directory()"),e=>e.code==="42501");
  await assert.rejects(query("select * from public.admin_booking_rules()"),e=>e.code==="42501");
  await login(admin,1);
  await assert.rejects(query("select * from public.admin_service_directory()"),e=>e.code==="42501");
  await assert.rejects(query("select * from public.admin_booking_rules()"),e=>e.code==="42501");
  await assert.rejects(query("select public.publish_admin_booking_rules(1000,1800,2900,4,9900,true)"),e=>e.code==="42501");
  await assert.rejects(save(),e=>e.code==="42501");
  await loginAdmin();
  const service=await save();
  let list=await query("select * from public.admin_service_directory(null,100,null,null)");
  assert.equal(list.rows.length,1);
  assert.deepEqual(list.rows[0].skill_mappings,[skillMap]);
  assert.deepEqual(list.rows[0].location_mappings,[mapping]);
  assert.deepEqual(list.rows[0].slot_minutes,[540,720]);
  await assert.rejects(save({name:"Inactive skill service",skills:[inactiveMap]}),e=>e.code==="23514");
  await assert.rejects(save({name:"No coverage",locations:[]}),e=>e.code==="23514");
  await assert.rejects(save({name:"Bad schedule",slots:[540,570]}),e=>e.code==="23514");
  await assert.rejects(save({name:"Electrical visit"}),e=>e.code==="23505");
  const inactiveCategory=id(),inactiveSubcategory=id();
  await db.exec("reset role");
  await query("insert into public.service_categories(id,name,slug,icon_key,card_background,display_order,status) values ($1,'Inactive category','inactive-category','Electrical','Rose Tint',2,'Inactive')",[inactiveCategory]);
  await query("insert into public.service_subcategories(id,category_id,name,slug,icon_key,card_background,display_order,status) values ($1,$2,'Inactive subcategory','inactive-subcategory','Electrical','Rose Tint',1,'Inactive')",[inactiveSubcategory,inactiveCategory]);
  await loginAdmin();
  await assert.rejects(save({name:"Wrong category",category:inactiveCategory,subcategory:inactiveSubcategory,status:"Inactive",skills:[],locations:[],slots:[]}),e=>e.code==="23514");
  const disabledMapping=await value("select public.save_admin_geography('Pincode',null,$1,null,'380010',false,'Disabled',false)",[locality]);
  await assert.rejects(save({name:"Disabled coverage",status:"Inactive",skills:[],locations:[disabledMapping],slots:[]}),e=>e.code==="23514");
  const hidden=await save({name:"Inactive service",status:"Inactive",locations:[],slots:[]});
  assert.ok(hidden);
  await query("select public.save_admin_service($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)",
    [service,category,subcategory,"Electrical visit updated","Updated", "Active","Fixed",36000,0,60,false,true,7,60,10,15,true,false,[skillMap],[mapping],[540,720]]);
  await db.exec("reset role");
  let versions=await query("select count(*)::int as count from lokal_private.service_configuration_versions where service_id=$1",[service]);
  assert.equal(versions.rows[0].count,2);
  await loginAdmin();
  await assert.rejects(query("update lokal_private.service_configuration_versions set snapshot='{}' where service_id=$1",[service]),e=>e.code==="42501");
  await query("select public.publish_admin_booking_rules(1000,1800,2900,4,9900,true)");
  let rule=await query("select * from public.admin_booking_rules()");
  assert.equal(rule.rows[0].commission_bps,1000);
  await assert.rejects(query("select public.publish_admin_booking_rules(20000,0,0,4,0,false)"),e=>e.code==="23514");
  await db.exec("set role anon");
  publicRows=await query("select id from public.services");
  assert.equal(publicRows.rows.length,1);
  await db.exec("reset role");
  await loginAdmin();
  await save({id:service,status:"Archived",name:"Electrical visit updated"});
  await assert.rejects(save({id:service,status:"Active",name:"Electrical visit updated"}),e=>e.code==="23514");
  await db.exec("set role anon");
  publicRows=await query("select id from public.services");
  assert.equal(publicRows.rows.length,0);
  await db.exec("reset role");
  const audit=await query("select count(*)::int as count from lokal_private.audit_events where entity in ('services','service_skills','service_availability','booking_slots','platform_booking_rules')");
  assert.ok(audit.rows[0].count>=6);
  const booking=id(),appointment="2030-01-02T10:00:00Z";
  await query(`insert into public.bookings(id,customer_id,service_id,locality_pincode_id,status,scheduled_at,service_snapshot,price_paise,commission_bps,convenience_paise)
    values($1,$2,$3,$4,'requested',$5,'{\"name\":\"Electrical visit\",\"pricing\":\"Fixed\"}',35000,1000,2500)`,[booking,customer,service,mapping,appointment]);
  await login(outsider);
  let deniedBookings=await query("select id from public.bookings");
  assert.equal(deniedBookings.rows.length,0);
  await assert.rejects(query("select * from public.admin_booking_directory()"),e=>e.code==="42501");
  await login(customer,2);
  let ownBookings=await query("select id from public.bookings");
  assert.deepEqual(ownBookings.rows.map(row=>row.id),[booking]);
  await assert.rejects(query("update public.bookings set status='cancelled' where id=$1",[booking]),e=>e.code==="42501");
  await login(admin,1);
  await assert.rejects(query("select * from public.admin_booking_directory()"),e=>e.code==="42501");
  await loginAdmin();
  let adminBookings=await query("select * from public.admin_booking_directory(null,'requested',10,null,null)");
  assert.equal(adminBookings.rows.length,1);
  assert.equal(adminBookings.rows[0].booking_id,booking);
  await assert.rejects(query("select public.admin_intervene_booking($1,'confirmed','cancel','Wrong expected state',null)",[booking]),e=>e.code==="40001");
  await query("select public.admin_intervene_booking($1,'requested','confirm','Provider confirmed availability',null)",[booking]);
  await assert.rejects(query("select public.admin_intervene_booking($1,'requested','cancel','Stale request',null)",[booking]),e=>e.code==="40001");
  await query("select public.admin_intervene_booking($1,'confirmed','reschedule','Customer agreed to a new time','2030-01-02T11:00:00Z')",[booking]);
  await query("select public.admin_intervene_booking($1,'confirmed','cancel','Service unavailable',null)",[booking]);
  await assert.rejects(query("delete from lokal_private.booking_events where booking_id=$1",[booking]),e=>e.code==="42501");
  const bookingEvents=await query("select event,next_status from public.admin_booking_history($1)",[booking]);
  assert.deepEqual(bookingEvents.rows.map(row=>row.event),["cancelled","rescheduled","confirmed"]);
  await assert.rejects(query("select public.admin_intervene_booking($1,'cancelled','confirm','Reopen',null)",[booking]),e=>e.code==="23514");
  await db.exec("reset role; set role postgres");
  const bookingAudits=await query("select count(*)::int as count from lokal_private.audit_events where entity='bookings'");
  assert.ok(bookingAudits.rows[0].count>=4);
  await loginAdmin();
  console.log("PASS ADM-10 service/catalog guards plus ADM-11/12 booking access, AAL2 interventions, immutable history and audit");
} finally { await db.close(); }
