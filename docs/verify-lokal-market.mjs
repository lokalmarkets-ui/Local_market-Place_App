// Read-only alternative to the PowerShell verifier. Never use the default profile.
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

if(process.env.SUPABASE_ACCESS_TOKEN) throw new Error("Use a terminal without a SUPABASE_ACCESS_TOKEN override.");
const path = file => fileURLToPath(new URL(file,import.meta.url));
let inventory;
try {
  inventory = JSON.parse(execFileSync(process.execPath,[
    path("../node_modules/supabase/dist/supabase.js"),"projects","list",
    "--profile",path("lokal-market.json"),"--output-format","json"
  ],{env:{...process.env,SUPABASE_HOME:join(homedir(),".supabase-lokal-market"),DO_NOT_TRACK:"1"},
    encoding:"utf8",stdio:["ignore","pipe","pipe"]}));
} catch(e) {
  const missing=/AccessTokenRequired|needs a Supabase account|Access token not provided/i.test(String(e.stdout)+String(e.stderr));
  console.error(missing ? "Browser sign-in required for the isolated Lokal Market profile." : "Could not read the isolated project inventory.");
  process.exit(1);
}
const project=inventory.projects.find(p=>p.ref==="upzkgzhhumieymhxsaeo");
if(!project || project.organization_id!=="cwxttbzcxviumucuyrjy" || project.region!=="ap-southeast-1"){
  console.error("Lokal Market reference, organization and Singapore region could not be verified.");
  process.exit(1);
}
console.log("Verified Lokal Market project, organization and Singapore region.");
