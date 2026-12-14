// Disposable, loopback-only PostgreSQL 17. No external connection settings.
import {execFileSync} from "node:child_process";
import {randomBytes,randomUUID} from "node:crypto";
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdtempSync,rmSync,unlinkSync,realpathSync} from "node:fs";
import {join,dirname,basename} from "node:path";
import assert from "node:assert/strict";
import {createServer} from "node:net";
import {once} from "node:events";
import {setTimeout as delay} from "node:timers/promises";

const root=realpathSync(".local/pg08");
const {Client}=createRequire(import.meta.url)("../.local/pg08/node_modules/pg");
const bin=join(root,"node_modules/@embedded-postgres/windows-x64/native/bin");
const read=file=>readFileSync(file,"utf8");
const dir=mkdtempSync(join(root,"catalog-"));
const data=join(dir,"data");
const password=randomBytes(32).toString("hex");
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG|^DATABASE_URL/i.test(k)));
const exe=(name,args)=>execFileSync(join(bin,name+".exe"),args,{windowsHide:true,env,stdio:"ignore"});
const socket=createServer().listen(0,"127.0.0.1");
await once(socket,"listening");
const port=socket.address().port;
socket.close();
let started=false;
const sessions=[];
async function connect(){
 const db=new Client({host:"127.0.0.1",port,password,user:"postgres",database:"postgres",ssl:false,query_timeout:15000});
 await db.connect();
 sessions.push(db);
 return db;
}
try {
 const file=join(dir,"pw");
 writeFileSync(file,password+"\n",{flag:"wx"});
 exe("initdb",["-D",data,"-U","postgres","--auth=scram-sha-256","--pwfile="+file,"--locale=C","-E","UTF8","--no-sync"]);
 unlinkSync(file);
 exe("pg_ctl",["-D",data,"-l",join(dir,"local.log"),"-o","-h 127.0.0.1 -p "+port+" -c shared_buffers=16MB -c max_connections=12","-w","start"]);
 started=true;
 const db=await connect();
 assert.equal(realpathSync((await db.query("show data_directory")).rows[0].data_directory),realpathSync(data));
 console.log("PASS disposable PostgreSQL",(await db.query("show server_version")).rows[0].server_version);
 const sql=(s,params)=>db.query(s,params);
 const value=async(s,params)=>Object.values((await sql(s,params)).rows[0])[0];
 const check=async(s)=>assert.equal(await value("select "+s),true,s);
 const denied=async(s,code="42501")=>assert.rejects(sql(s),e=>e.code===code,s);
 const mig=name=>read("supabase/migrations/"+name+".sql");
 const catalog=mig("20261212080100_catalog_foundation");
 const links=mig("20261212080200_provider_catalog");
 await sql(read("tests/disposable-platform.sql"));
 await sql(mig("20261211000100_phase_01_foundation"));
 await denied(catalog,"42P01");
 await sql("rollback");
 await sql(mig("20261212050100_provider_business"));
 await sql(mig("20261212050200_verification"));
 await denied(links,"42P01");
 await sql("rollback");
 await sql(catalog);
 await sql(links);
 console.log("PASS migration order");
 const [admin,owner,outsider,provider,business,reviewer]=Array.from({length:6},()=>randomUUID());
 const login=async(client,user,aal=2)=>{
   await client.query("reset role; set role authenticated");
   await client.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,aal:"aal"+aal})]);
 };
 const reset=()=>sql("reset role; reset request.jwt.claims");
 const staff=()=>login(db,admin);
 const id=x=>x?"'"+x+"'":"null";
 const category=(name,slug,pos,state="Active",parent=null,key=null)=>
   `select public.save_catalog_category(${id(key)},${id(parent)},'${name}','${slug}','Demo','Electrical','Rose Tint',${pos},'${state}')`;
 const skill=(name,state="Active",key=null)=>`select public.save_catalog_skill(${id(key)},'${name}','Demo',1,'${state}')`;
 const map=(tag,c,child=null)=>`select public.map_catalog_skill('${tag}','${c}',${id(child)})`;
 const assign=(subject,c,child,answers={})=>`select public.assign_provider_category('${subject}','${c}',${id(child)},'${JSON.stringify(answers)}')`;
 const attach=(pc,m)=>`select public.assign_provider_skill('${pc}','${m}')`;
 await sql(`insert into auth.users(id) values ('${admin}'),('${owner}'),('${outsider}'),('${reviewer}');
 insert into lokal_private.admin_role_assignments(profile_id,role_id)
 select case when code='super_admin' then '${admin}'::uuid else '${reviewer}'::uuid end,id
 from lokal_private.admin_roles where code in ('super_admin','verification_admin');
 insert into public.providers(id,owner_id,kind) values('${provider}','${owner}','worker'),('${business}','${outsider}','business');
 insert into public.individual_profiles values ('${provider}','worker',12);
 insert into public.businesses(provider_id,name) values ('${business}','Demo');`);
 const add=category("Electrical","electrical",1);
 await sql("set role anon");
 await denied(add);
 await login(db,owner);await denied(add);
 await login(db,reviewer);await denied(add);
 await login(db,admin,1);await denied(add);
 await staff();
 await denied("insert into public.service_categories(name) values ('bad')");
 const a=await value(add);
 const b=await value(category("Cooling","cooling",2));
 await value(category("Electrician","electrician",2,"Active",null,a));
 await check(`(select display_order=1 from public.service_categories where id='${b}')`);
 await denied(category("  ELECTRICIAN  ","other",3),"23505");
 await denied(category("Other","cooling",3),"23505");
 const child=await value(category("Install","install",1,"Active",a));
 const sibling=await value(category("Install","install",1,"Active",b));
 await denied(category("install","another",2,"Active",a),"23505");
 await denied(category("Bad","bad",1,"Active",child),"23514");
 await denied(category("Wrong","wrong",1,"Active",b,child),"P0002");
 await sql(category("Cooling","cooling",1,"Inactive",null,b));
 await denied(category("Activation","activation",2,"Active",b),"23514");
 console.log("PASS protected creation, editing, normalized uniqueness, reorder, child placement and parent restrictions");
 const tag=await value(skill("Wiring"));
 await sql(skill("Wiring repair","Active",tag));
 const mapped=await value(map(tag,a,child));
 await denied(map(tag,a,child),"23505");
 await denied(map(tag,a,sibling),"23514");
 await denied(map(tag,b),"23514");
 await sql(category("Cooling","cooling",1,"Active",null,b));
 const otherMap=await value(map(tag,b));
 await denied(map(tag,b),"23505");
 const hidden=await value(skill("Hidden","Inactive"));
 const hiddenMap=await value(map(hidden,a));
 await sql("reset role; set role anon");
 await check("(select count(*)=1 from public.skills)");
 await check("(select count(*)=2 from public.skill_categories)");
 await denied("select * from public.provider_categories");
 await denied("select * from public.service_attribute_definitions");
 await staff();
 const options=[{id:randomUUID(),label:"Matte"},{id:randomUUID(),label:"Gloss"}];
 const attr=(name,kind,choices=[],preset=undefined,required=true,sub=child,range="null,null")=>
  `select public.create_catalog_attribute('${a}',${id(sub)},'${name}','Demo',1,'Active','${kind}',${required},
  '${JSON.stringify(choices)}',${preset===undefined?"null":"'"+JSON.stringify(preset)+"'"},${range})`;
 await denied(attr("Bad","Text",[],undefined,true,sibling),"23514");
 await denied(attr("Bad","Unknown"),"23514");
 await denied(attr("Bad","Text",options),"23514");
 await denied(attr("Bad","Dropdown",[options[0]]),"23514");
 await denied(attr("Bad","Dropdown",[options[0],{id:randomUUID(),label:" MATTE "}]),"23505");
 await denied(attr("Bad","Dropdown",options,randomUUID()),"23514");
 await denied(attr("Bad","Number",[],"7"),"23514");
 const text=await value(attr("Instructions","Text"));
 const number=await value(attr("Units","Number",[],undefined,true,child,"1,10"));
 const bool=await value(attr("Indoor","Yes or No",[],false));
 const choice=await value(attr("Finish","Dropdown",options));
 const many=options.map(x=>({...x,id:randomUUID()}));
 const multi=await value(attr("Materials","Multiple selection",many));
 await sql(`select public.edit_catalog_attribute('${text}','Description','Updated',2,'Active')`);
 const correct={[text]:"Do not audit this answer",[number]:3,[choice]:options[0].id,[multi]:many.map(x=>x.id)};
 await login(db,owner);
 await denied(assign(business,a,child,correct));
 for(const invalid of [{},{...correct,[bool]:"false"},{...correct,[number]:11},{...correct,[text]:"   "},
  {...correct,[choice]:many[0].id},{...correct,[multi]:[]},{...correct,[multi]:[many[0].id,many[0].id]},
  {...correct,[multi]:[options[0].id]},{...correct,[randomUUID()]:"unmapped"}])
   await denied(assign(provider,a,child,invalid),"23514");
 const pc=await value(assign(provider,a,child,correct));
 await check(`(select answers->'${bool}'='false'::jsonb from public.provider_categories where id='${pc}')`);
 await denied(attach(pc,otherMap),"23514");
 await denied(attach(pc,hiddenMap),"23514");
 await sql(attach(pc,mapped));
 const eligible=`public.provider_skill_catalog_eligible('${pc}','${mapped}')`;
 await check(eligible);
 await denied(attach(pc,mapped),"23505");
 await login(db,outsider);
 await check("not "+eligible);
 await check("not exists(select from public.provider_skills)");
 await denied(attach(pc,mapped));
 const bc=await value(assign(business,a,child,correct));
 await staff();
 await sql(skill("Wiring repair","Inactive",tag));
 await login(db,outsider);await denied(attach(bc,mapped),"23514");
 await staff();await sql(skill("Wiring repair","Archived",tag));
 await login(db,outsider);await denied(attach(bc,mapped),"23514");
 await login(db,owner);await check("(select count(*)=1 from public.provider_skills)");
 await check("not "+eligible);
 await staff();
 await check(`(select provider_count=2 from public.catalog_statistics() where category_id='${a}')`);
 await check("exists(select from public.catalog_audit())");
 console.log("PASS all five attribute types, defaults, mappings, owner isolation, inactive and archived tag retention");
 const second=await connect();
 await login(second,admin);
 async function overlap(first,next,expected){
   await sql("begin");
   try{
     await sql(first);
     const waiting=second.query(next).then(()=>"ok",e=>e.code);
     let blocked=false;
     for(let i=0;i<100&&!blocked;i++){
       await delay(15);
       blocked=await value("select pg_backend_pid()=any(pg_blocking_pids($1))",[second.processID]);
     }
     await sql("commit");
     assert.equal(await waiting,expected);
     assert.ok(blocked,"expected overlapping database transactions");
   }catch(e){await sql("rollback");throw e}
 }
 const duplicate=category("Parallel","parallel",3);
 await overlap(duplicate,duplicate,"23505");
 await sql(category("Cooling","cooling",1,"Inactive",null,b));
 await overlap(category("Cooling","cooling",1,"Archived",null,b),category("Cooling","cooling",1,"Active",null,b),"23514");
 await check(`(select status='Archived' from public.service_categories where id='${b}')`);
 await denied(`delete from public.service_categories where id='${a}'`);
 const live=await value(skill("Live"));
 await value(map(live,a,child));
 await sql(category("Electrician","electrician",2,"Inactive",null,a));
 await sql("reset role; set role anon");
 await check("not exists(select from public.service_subcategories)");
 await check("not exists(select from public.skills)");
 await check("not exists(select from public.skill_categories)");
 await staff();
 await sql(category("Electrician","electrician",2,"Archived",null,a));
 await denied(category("New","new",2,"Inactive",a),"23514");
 await denied(category("Electrician","electrician",2,"Active",null,a),"23514");
 await denied("delete from lokal_private.audit_events");
 await denied("update lokal_private.audit_events set operation='DELETE'");
 await reset();
 await sql(`insert into lokal_private.admin_role_permissions(role_id,permission_id)
 select r.id,p.id from lokal_private.admin_roles r cross join lokal_private.admin_permissions p
 where r.code='verification_admin' and p.code='catalog.manage'`);
 await login(db,reviewer);
 await denied(category("Limited","limited",4));
 await denied(skill("Limited"));
 await denied("select * from public.catalog_audit()");
 await reset();
 await denied(`delete from public.service_categories where id='${a}'`,"23503");
 await check("not exists(select from lokal_private.audit_events where new_value::text like '%Do not audit%' or previous_value::text like '%Do not audit%')");
 await check("(select count(*)=2 from public.provider_categories)");
 await check(`exists(select from lokal_private.audit_events where actor_id='${admin}' and entity='service_categories')`);
 await sql(`update public.profiles set status='suspended' where id='${admin}'`);
 await staff();
 await denied(skill("Suspended"));
 await denied("select * from public.catalog_audit()");
 await reset();
 await sql(`update public.profiles set status='active' where id='${admin}';delete from lokal_private.admin_role_assignments where profile_id='${admin}'`);
 await staff();
 await denied(skill("Revoked"));
 await denied("select * from public.catalog_statistics()");
 await reset();
 await denied("delete from lokal_private.audit_events");
 await denied("update lokal_private.audit_events set operation='DELETE'");
 await check("(select count(*)=26 from pg_tables where schemaname in ('public','lokal_private') and rowsecurity)");
 console.log("PASS public visibility, archive retention, suspended/revoked administrators and audit protection");
 console.log("PASS independent sessions blocked on duplicate insertion and activation versus archive");
 console.log((await sql(`select
 (select count(*) from pg_policies where schemaname in ('public','lokal_private','storage')) policies,
 (select count(*) from pg_proc where pronamespace in ('public'::regnamespace,'lokal_private'::regnamespace)) functions,
 (select count(*) from pg_trigger where not tgisinternal and tgrelid in(select oid from pg_class where relnamespace in ('public'::regnamespace,'lokal_private'::regnamespace,'auth'::regnamespace))) triggers,
 (select count(*) from lokal_private.admin_permissions) permissions`)).rows);

}finally{
 await Promise.all(sessions.map(db=>db.end()));
 if(started)exe("pg_ctl",["-D",data,"-m","fast","-w","stop"]);
 if(dirname(realpathSync(dir))===root && /^catalog-[a-zA-Z0-9]{6}$/.test(basename(dir)))
   rmSync(dir,{recursive:true,force:true,maxRetries:4,retryDelay:300});
}
