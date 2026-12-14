import { normalizeName, type Category } from "./categories";

export const types = ["Text","Number","Dropdown","Multiple selection","Yes or No"] as const;
export type Definition = {
  id:string; entityId?:string; kind:"Skill"|"Attribute"; name:string; description:string; category:string;
  child:string; status:Category["status"]; providers:number;
  type:typeof types[number]; options:string[]; required:boolean;
};
export function blank(kind:Definition["kind"], category:string):Definition {
  return {kind,category,id:"",name:"",description:"",child:"",status:"Active",providers:0,type:"Text",options:[],required:false};
}
const tags = ["Split AC Foam Jet","Inverter PCB Repair","R32 / R410A Gas Refill","VRF Cassette Ducting","Copper Piping",
  "Switchboard Wiring","Sofa Steam Clean","Leak Detection","Door Fitting","Wall Finishing","Termite Treatment"];
export const definitions:Definition[] = tags.map((name,i) => ({
  ...blank("Skill","cat-"+(i<5?1:[0,2,3,4,5,6][i-5])), name, id:"skill-"+i,
  description:name+" for residential and commercial jobs", providers:8+i*3,
  status:i===8 || i===10 ? "Inactive":"Active",
  child:["cat-1-0","","cat-1-1","","cat-1-5","cat-0-1","cat-2-1","cat-3-0","cat-4-0","cat-5-0","cat-6-0"][i],
}));
const fields:[string,number,Definition["type"],string[]][] = [
  ["Requires Trade Certificate",0,"Yes or No",[]],["Start Verification OTP",1,"Yes or No",[]],
  ["Photo Completion Proof",2,"Yes or No",[]],["Cooling capacity (tons)",1,"Number",[]],
  ["AC configuration",1,"Dropdown",["Window","Split","Cassette"]],
  ["Cleaning areas",2,"Multiple selection",["Kitchen","Living room","Bedroom"]],
  ["Access instructions",3,"Text",[]],
];
fields.forEach(([name,category,type,options],i) => definitions.push({
  ...blank("Attribute","cat-"+category),id:"field-"+i,name,type,options,required:i<3,
}));

export function choice(type:string) {
  return type==="Dropdown" || type==="Multiple selection";
}

export function validate(item:Definition, items:Definition[], rows:Category[]) {
  if (!item.name || item.name.length>60) return "Enter a name between 1 and 60 characters.";
  if (!rows.some(c=>c.id===item.category && !c.parent && c.status!=="Archived"))
    return "Select an available category.";
  if (item.child && !rows.some(c=>c.id===item.child && c.parent===item.category && c.status!=="Archived"))
    return "Select a subcategory of this category.";
  if (items.some(r=>r.id!==item.id && r.kind===item.kind && r.category===item.category &&
    normalizeName(r.name).toLowerCase()===item.name.toLowerCase())) return "That name already exists in this category.";
  if (item.kind==="Attribute") {
    if (!types.includes(item.type)) return "Choose a valid attribute type.";
    if (choice(item.type)) {
      if (item.options.length<2 || item.options.length>30 || item.options.some(s=>!s || s.length>60))
        return "Enter 2 to 30 non-empty options, up to 60 characters each.";
      if (new Set(item.options.map(s=>s.toLowerCase())).size!==item.options.length)
        return "Options must be unique.";
    } else if (item.options.length) return "This type cannot have options.";
  }
  return "";
}
