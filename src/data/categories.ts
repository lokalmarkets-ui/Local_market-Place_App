import { Zap, Snowflake, Sparkles, Wrench, Hammer, PaintRoller, Bug, HardHat, BriefcaseBusiness, WashingMachine } from "lucide-react";

export const icons = { Electrical: Zap, Cooling: Snowflake, Cleaning: Sparkles, Plumbing: Wrench,
  Carpentry: Hammer, Painting: PaintRoller, Pest: Bug, Construction: HardHat, Professional: BriefcaseBusiness, Appliances: WashingMachine };
export const colors = ["Rose Tint", "Warm Amber", "Mint Green", "Sky Blue", "Soft Violet"] as const;
export const states = ["Active", "Inactive", "Archived"] as const;
export type Category = {
  id: string; parent: string | null; name: string; description: string; icon: keyof typeof icons;
  color: typeof colors[number]; status: typeof states[number]; services: number; providers: number;
};

const samples: [string, keyof typeof icons, string, string][] = [
  ["Electrical","Electrical","Electrician visits and installations","Switchboard,Wiring,Fan,Inverter,Lighting,Doorbell"],
  ["AC & Appliance","Cooling","AC repair and cooling maintenance","Split AC Jet,Gas Refill,Fridge,RO,Window AC,AC Installation,Chillers,AC Removal"],
  ["Home Cleaning","Cleaning","Scheduled and deep cleaning","Deep Clean,Sofa,Kitchen,Bathroom,Windows"],
  ["Plumbing","Plumbing","Plumber visits for pipes and fittings","Leaks,Taps,Drains,Water Tanks"],
  ["Carpentry","Carpentry","Carpenter and furniture repairs","Doors,Shelves,Furniture"],
  ["Painting","Painting","Interior and exterior painter services","Walls,Textures,Waterproofing"],
  ["Pest Control","Pest","Home and office treatments","Termites,Mosquitoes,Ants"],
  ["Construction Workers","Construction","Building and renovation trades","Masonry,Flooring,Plastering"],
  ["Professional Services","Professional","Specialist consultations","Accounting,Design,Translation"],
  ["Appliance Repair","Appliances","Household appliance servicing","Washing Machine,Microwave,Dishwasher"],
];

export const catalog: Category[] = samples.flatMap(([name,icon,description,list],i) => {
  const id = "cat-" + i;
  const base = {icon, color: colors[i % colors.length]};
  const children: Category[] = list.split(",").map((child,j) => ({
    ...base, id:id+"-"+j, parent:id, name:child, description:child+" services",
    status:"Active", services:2+j%3, providers:5+(i+j)%9,
  }));
  const root: Category = {...base, id, parent:null, name, description,
    status:i===4 || i===7 ? "Inactive" : "Active", services:0, providers:0};
  return [root, ...children];
});

export function normalizeName(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g," ");
}

// Only roots can own children. Editing never changes the parent or association counts.
export function saveCategory(rows:Category[], item:Category, position:number) {
  const previous = rows.find(r => r.id === item.id);
  const siblings = rows.filter(r => r.parent === item.parent && r.id !== item.id);
  const name = normalizeName(item.name);
  if (!name || name.length > 60) throw new Error("Enter a name between 1 and 60 characters.");
  if (previous && (previous.parent !== item.parent || previous.status === "Archived"))
    throw new Error("This category cannot be moved or edited.");
  if (item.parent !== null && !rows.some(r => r.id === item.parent && r.parent === null && r.status !== "Archived"))
    throw new Error("Choose a non-archived top-level category.");
  if (siblings.some(r => normalizeName(r.name).toLowerCase() === name.toLowerCase()))
    throw new Error("That name already exists at this level.");
  if (!Number.isInteger(position) || position < 1 || position > siblings.length+1)
    throw new Error("Choose a valid display order.");
  siblings.splice(position-1,0,{...item,name});
  return [...rows.filter(r => r.parent !== item.parent), ...siblings];
}
