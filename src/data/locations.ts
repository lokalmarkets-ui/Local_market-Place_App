import { city, zones } from "./dashboard";

export const levels = ["City","Service Zone","Locality","Pincode"] as const;
export type Level = typeof levels[number];
export type Place = {
  id:string; level:Level; name:string; parent:string; state:string;
  active:boolean; archived:boolean; availability:"Live"|"Pilot"|"Disabled";
  customers:number; providers:number;
};
export function createPlace(level:Level, parent:string, name="", id=""):Place {
  return {level,parent,name,id,state:"",active:true,archived:false,availability:"Live",customers:0,providers:0};
}
const samples:[string,string,string,boolean,[string,string,number,number][]][]=[
  ["west","ahm",zones[1],false,[["Navrangpura","380009",860,51],["Satellite","380015",750,47],["Bodakdev","380054",920,50]]],
  ["east","ahm",zones[2],false,[["Maninagar","380008",540,36],["Nikol","382350",370,28]]],
  ["south","sur","Vesu & Adajan",true,[["Vesu","395007",125,12],["Adajan","395009",118,10]]],
  ["central","vad","Central Zone",false,[["Alkapuri","390007",85,8],["Demo Park","390007",65,5]]],
];
export const locations:Place[] = [
  {...createPlace("City","",city,"ahm"),state:"Gujarat"},
  {...createPlace("City","","Surat","sur"),state:"Gujarat"},
  {...createPlace("City","","Vadodara","vad"),state:"Gujarat",active:false},
];
for(const [id,parent,name,pilot,areas] of samples){
  locations.push({...createPlace("Service Zone",parent,name,id),availability:pilot?"Pilot":"Live"});
  areas.forEach(([locality,pin,customers,providers],index)=>{
    const key=id+"-"+index;
    locations.push({...createPlace("Locality",id,locality,key),customers,providers},
      createPlace("Pincode",key,pin,"pin-"+key));
  });
}

export function hierarchy(rows:Place[], item:Place) {
  const result=[item];
  while(result.length<levels.length && result[0].parent){
    const parent=rows.find(r=>r.id===result[0].parent);
    if(!parent) break;
    result.unshift(parent);
  }
  return result;
}

export function coverage(rows:Place[], item:Place) {
  const path=hierarchy(rows,item);
  if(path.some(r=>r.archived)) return "Archived";
  if(path.some(r=>!r.active)) return "Inactive";
  if(path.some(r=>r.availability==="Disabled")) return "Disabled";
  return path.some(r=>r.availability==="Pilot") ? "Pilot" : "Live";
}

// Eligibility requires a specific enabled mapping. Pilot areas require a separate rollout decision.
export function eligible(rows:Place[], localityId:string, pin:string) {
  return rows.some(r=>r.level==="Pincode" && r.parent===localityId && r.name===pin &&
    hierarchy(rows,r).length===4 && coverage(rows,r)==="Live");
}

export const clean=(value:string)=>value.normalize("NFKC").trim().replace(/\s+/g," ");

export function validateLocation(rows:Place[], item:Place) {
  const existing=rows.find(r=>r.id===item.id);
  if(existing && (existing.level!==item.level || coverage(rows,existing)==="Archived")) return "Archived or invalid location.";
  if(!item.name || (item.level==="City" && !item.state)) return "Enter a valid name and state.";
  if(item.level==="Pincode" && !/^[1-9][0-9]{5}$/.test(item.name)) return "Enter a six-digit Indian pincode starting with 1–9.";
  const path=hierarchy(rows,item);
  if(path.length!==levels.indexOf(item.level)+1 || path.some((r,i)=>r.level!==levels[i]) ||
    path.slice(0,-1).some(r=>r.archived)) return "Select a valid city and matching location hierarchy.";
  if(existing && item.level!=="City" && hierarchy(rows,existing)[0].id!==path[0].id)
    return "Existing records cannot move between cities.";
  const duplicate=rows.some(r=>r.id!==item.id && r.level===item.level &&
    r.name.toLowerCase()===item.name.toLowerCase() &&
    (item.level==="Locality" ? hierarchy(rows,r)[0].id===path[0].id :
      item.level==="City" ? r.state.toLowerCase()===item.state.toLowerCase() : r.parent===item.parent));
  if(duplicate) return item.level==="Pincode" ? "This pincode is already mapped to this locality." : "That name already exists here.";
  return "";
}
