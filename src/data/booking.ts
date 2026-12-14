import type { Category } from "./categories";
import type { Definition } from "./skills";
import { coverage, hierarchy, type Place } from "./locations";

export const demoRules = {commission:"10",fee:"29",gst:"18",window:"4",late:"99",approval:true};
export const rupees = new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:0,maximumFractionDigits:2});
const amount=(s:string)=>/^\d{1,10}(\.\d{1,2})?$/.test(s);
const integer=(s:string,min=1)=>/^\d+$/.test(s) && Number(s)>=min && Number(s)<=2147483647;

export function rulesError(r:typeof demoRules) {
  if (![r.commission,r.gst].every(v=>amount(v)&&Number(v)<=100)) return "Commission and GST must be between 0 and 100%.";
  if (![r.fee,r.late].every(amount)) return "Enter non-negative fees with at most two decimal places.";
  if (!integer(r.window,0)) return "Enter a valid cancellation window.";
  return "";
}

export type Service = {
  id:string; name:string; description:string; category:string; child:string; skills:string[]; zones:string[];
  pricing:"Fixed"|"Hourly"; rate:string; minimum:string; duration:string; active:boolean;
  instant:boolean; scheduled:boolean; advance:string; notice:string; acceptance:string; expiry:string;
  slots:string; reschedule:boolean; provider:boolean;
};

export function newService():Service {
  return {id:"",name:"",description:"",category:"",child:"",skills:[],zones:[],pricing:"Fixed",rate:"",
    minimum:"0",duration:"60",active:false,instant:false,scheduled:true,advance:"7",notice:"60",
    acceptance:"10",expiry:"15",slots:"09:00, 12:00, 15:00",reschedule:true,provider:true};
}
export const demoServices:Service[]=[
  {...newService(),id:"ac",name:"Split AC cleaning",description:"Indoor unit foam jet cleaning",category:"cat-1",child:"cat-1-0",skills:["skill-0"],zones:["west","east"],rate:"599",active:true},
  {...newService(),id:"wire",name:"Electrical wiring",description:"Residential wiring visit",category:"cat-0",child:"cat-0-1",skills:["skill-5"],zones:["west"],pricing:"Hourly",rate:"350",minimum:"350",active:true,instant:true},
  {...newService(),id:"sofa",name:"Sofa cleaning",description:"Fabric and upholstery steam cleaning",category:"cat-2",child:"cat-2-1",skills:["skill-6"],zones:["east"],rate:"750",duration:"90"},
];

export function liveZones(places:Place[]) {
  const live=new Set(places.filter(p=>p.level==="Pincode" && coverage(places,p)==="Live")
    .map(p=>hierarchy(places,p)[1]?.id));
  return places.filter(z=>z.level==="Service Zone" && live.has(z.id));
}
export function compatible(s:Service,d:Definition) {
  return d.status==="Active" && d.category===s.category && (!d.child || d.child===s.child);
}

export function serviceError(s:Service,rows:Category[],items:Definition[],places:Place[]) {
  if (!s.name.trim()) return "Enter a service name.";
  if (!rows.some(c=>c.id===s.category && !c.parent && c.status==="Active") ||
      !rows.some(c=>c.id===s.child && c.parent===s.category && c.status==="Active"))
    return "Choose an active category and matching subcategory.";
  if (s.skills.some(id=>!items.some(d=>d.kind==="Skill" && d.id===id && compatible(s,d))))
    return "Remove unavailable or mismatched skills.";
  if (!amount(s.rate) || Number(s.rate)<=0 || !amount(s.minimum)) return "Enter a positive price and a non-negative minimum, with at most two decimal places.";
  if (s.pricing==="Fixed" && Number(s.minimum)>Number(s.rate)) return "The minimum cannot exceed the fixed price.";
  if (!integer(s.duration) || Number(s.duration)>1440) return "Duration must be 1–1440 whole minutes.";
  if (!s.instant && !s.scheduled) return "Enable instant or scheduled booking.";
  if (!integer(s.acceptance) || !integer(s.expiry) || Number(s.acceptance)>Number(s.expiry))
    return "Acceptance must be positive and cannot exceed expiry.";
  if (s.scheduled) {
    if (!integer(s.advance) || !integer(s.notice,0) || Number(s.notice)>=Number(s.advance)*1440)
      return "Minimum notice must be shorter than the advance booking window.";
    if (Number(s.expiry)>Number(s.notice)) return "Expiry cannot exceed scheduled booking notice.";
    const starts=s.slots.split(",").map(t=>t.trim());
    if (!starts.every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return "Enter start times in HH:MM format, separated by commas.";
    const times=starts.map(t=>Number(t.slice(0,2))*60+Number(t.slice(3))).sort((a,b)=>a-b);
    if (times.some((t,i)=>t+Number(s.duration)>(times[i+1]??1440))) return "Slots must not overlap or extend past midnight.";
  } else if (s.reschedule) return "Rescheduling requires scheduled booking.";
  const available=liveZones(places);
  if ((s.active && !s.zones.length) || s.zones.some(id=>!available.some(z=>z.id===id)))
    return "Choose live coverage only. An active service needs at least one live zone.";
  return "";
}
