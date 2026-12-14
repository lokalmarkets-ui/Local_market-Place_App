import test from "node:test";
import assert from "node:assert/strict";
import {chromium} from "playwright-core";

test("ADM-09 city, zone, locality, shared pincodes and availability",async()=>{
  const browser=await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?
    {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{channel:"chrome"});
  try {
    const p=await browser.newPage();
    p.setDefaultTimeout(12000);
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    const button=name=>p.getByRole("button",{name,exact:true});
    const click=name=>button(name).click();
    const modal=p.locator(".loc dialog");
    const choose=(name,label)=>modal.getByRole("combobox",{name,exact:true}).selectOption({label});
    const fill=(name,value)=>modal.getByLabel(name,{exact:true}).fill(value);
    const search=p.getByRole("searchbox");
    const tab=name=>p.locator(".loc header + div button").filter({hasText:name}).click();
    async function save(){
      await click("Review changes");
      await click("Confirm simulation");
      await modal.waitFor({state:"hidden"});
    }
    await p.goto(process.env.DASHBOARD_TEST_URL??"http://127.0.0.1:3000");
    await p.getByRole("link",{name:"Cities & Pincodes"}).click();
    await p.getByRole("heading",{name:"Cities, Localities & Pincodes"}).waitFor();
    for(const width of [1440,390,768,1024,1280,1920]){
      await p.setViewportSize({width,height:width===390?844:1024});
      await p.evaluate(()=>document.fonts.ready);
      await p.waitForTimeout(300);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.ok(await p.locator(".loc .table-scroll").evaluate(t=>t.scrollWidth<=t.clientWidth));
      if(process.env.CAPTURE_LOCATIONS && [1440,390].includes(width))
        await p.screenshot({path:"docs/screenshots/adm-09-"+width+".png",fullPage:true});
      await tab("Pincodes");
      await click("Add Pincode");
      assert.ok(await modal.evaluate(d=>d.scrollWidth<=d.clientWidth && d.getBoundingClientRect().right<=innerWidth));
      await click("Cancel");
      await tab("Service zones");
      console.log("PASS locations and mapping dialog",width);
    }
    await click("Next");
    await button("Edit Service Zone Central Zone").waitFor();
    await p.getByLabel("Filter status").selectOption("Pilot");
    assert.equal(await p.locator(".loc tbody tr").count(),1);
    await click("Reset filters");
    await p.getByLabel("City and zone").selectOption("east");
    await click("View localities");
    assert.equal(await p.locator(".loc tbody tr").count(),2);
    await click("Reset filters");
    await tab("Cities");
    await click("Add City");
    await fill("State","Gujarat");
    await fill("City name"," ahmedabad ");
    await click("Review changes");
    await modal.getByText(/already exists/).waitFor();
    await fill("City name","Test City");
    await save();
    await click("Edit City Test City");
    await fill("City name","Demo City");
    await modal.getByLabel("Active city").uncheck();
    await save();
    await p.locator("tbody").getByText("Inactive",{exact:true}).waitFor();
    await click("Edit City Demo City");
    await modal.getByLabel("Active city").check();
    await save();
    await tab("Service zones");
    await click("Add Service Zone");
    await choose("City","Demo City · Gujarat");
    await fill("Service Zone name","North");
    await save();
    await p.setViewportSize({width:390,height:844});
    await tab("Localities");
    for(const name of ["Green Park","Rose Park"]){
      await click("Add Locality");
      await choose("City","Ahmedabad · Gujarat");
      await choose("Service Zone","West Zone");
      await choose("City","Demo City · Gujarat");
      assert.equal(await modal.getByRole("combobox",{name:"Service Zone"}).inputValue(),"");
      await fill("Locality name",name);
      await click("Review changes");
      await modal.getByText(/valid city/).waitFor();
      await choose("Service Zone","North");
      await save();
    }
    await click("Edit Locality Rose Park");
    await fill("Locality name","Rose Garden");
    await save();
    await tab("Pincodes");
    for(const area of ["Green Park","Rose Garden"]){
      await click("Add Pincode");
      await choose("City","Demo City · Gujarat");
      await choose("Service Zone","North");
      await choose("Locality",area);
      for(const invalid of ["012345","12345","1234567","38A015"]){
        await fill("Pincode",invalid);
        await click("Review changes");
        await modal.getByText(/six-digit/).waitFor();
      }
      await fill("Pincode","399999");
      await save();
    }
    await search.fill("399999");
    assert.equal(await p.locator("tbody tr").count(),2);
    await button("Edit Pincode 399999").first().click();
    await choose("Locality","Rose Garden");
    await click("Review changes");
    await modal.getByText(/already mapped/).waitFor();
    await fill("Pincode","399998");
    await choose("Service availability","Disabled");
    await save();
    await p.locator("tbody").getByText("Disabled",{exact:true}).waitFor();
    await tab("Cities");
    await search.fill("Demo City");
    await click("Edit City Demo City");
    await click("Archive city");
    await click("Confirm simulation");
    await tab("Pincodes");
    await search.fill("399998");
    await p.locator("tbody").getByText("Archived",{exact:true}).waitFor();
    assert.ok(await button("Edit Pincode 399998").isDisabled());
    await search.fill("no matches");
    await p.getByText("No matching locations").waitFor();
    await click("Toggle sidebar");
    await p.getByRole("dialog").getByRole("link",{name:"Skills & Attributes"}).click();
    await p.waitForURL("**/admin/skills");
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});
