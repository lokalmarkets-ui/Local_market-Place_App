import assert from "node:assert/strict";
import test from "node:test";
import {chromium} from "playwright-core";

test("ADM-08 skills, attribute validation, ordering and ADM-07 consistency",async()=>{
  const browser=await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?
    {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{channel:"chrome"});
  try {
    const p=await browser.newPage();
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(10000);
    const btn=name=>p.getByRole("button",{name,exact:true});
    const click=name=>btn(name).click();
    const nav=async name=>{
      if(p.viewportSize().width<800) await click("Toggle sidebar");
      await p.getByRole("link",{name,exact:true}).click();
    };
    const dialog=p.locator("dialog[open]").last();
    const field=name=>["Category","Subcategory","Field type"].includes(name)
      ? dialog.getByRole("combobox",{name,exact:true}) : dialog.getByLabel(name,{exact:true});
    const save=()=>click("Save demo");
    const filter=p.getByLabel("Filter by category");
    const box=p.getByRole("searchbox");
    await p.goto(process.env.DASHBOARD_TEST_URL??"http://127.0.0.1:3000");
    await nav("Skills & Attributes");
    await btn("Split AC Foam Jet").waitFor();
    for (const width of [1440,390,768,1024,1280,1920]) {
      await p.setViewportSize({width,height:width===390?844:1024});
      await p.evaluate(()=>document.fonts.ready);
      await p.waitForTimeout(300);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      if(process.env.CAPTURE_SKILLS && [1440,390].includes(width))
        await p.screenshot({path:"docs/screenshots/adm-08-"+width+".png",fullPage:true});
      await click("Add Attribute");
      await field("Field type").selectOption("Multiple selection");
      assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth && d.getBoundingClientRect().right<=innerWidth));
      await click("Cancel");
      await click("Add Skill Tag");
      assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth));
      await click("Cancel");
      console.log("PASS skills layout and editors",width);
    }
    await click("Next Skill page");
    await btn("Switchboard Wiring").waitFor();
    await click("Inactive 2");
    await btn("Door Fitting").waitFor();
    await click("Total 11");
    await box.fill("unmatched query");
    await p.getByText("No skills found").waitFor();
    await box.fill("");
    await filter.selectOption({label:"AC & Appliance"});
    await click("Add Skill Tag");
    await field("Name").fill("  split  AC foam JET ");
    await save();
    await dialog.getByText(/already exists/).waitFor();
    await field("Name").fill("Demo skill");
    await field("Subcategory").selectOption({label:"Fridge"});
    await field("Category").selectOption({label:"Electrical"});
    assert.equal(await field("Subcategory").inputValue(),"");
    assert.equal(await field("Subcategory").locator("option",{hasText:"Fridge"}).count(),0);
    await field("Subcategory").selectOption({label:"Fan"});
    await field("Display order").fill("1");
    await save();
    await click("Demo skill");
    await field("Name").fill("Ceiling Fan");
    await save();
    await btn("Inspect Ceiling Fan").getByText(/Electrical \/ Fan/).waitFor();
    for(const action of ["Deactivate","Activate","Archive"]){
      await click("Ceiling Fan");
      await click(action);
      await click("Confirm "+action.toLowerCase());
    }
    await click("Ceiling Fan");
    assert.ok(await field("Name").isDisabled());
    await click("Close");
    await p.setViewportSize({width:390,height:844});
    await click("Add Attribute");
    await field("Name").fill("Finish");
    await field("Field type").selectOption("Dropdown");
    const options=dialog.getByLabel(/Options/);
    await options.fill("Gloss");
    await save();
    await dialog.getByText(/2 to 30/).waitFor();
    await options.fill("Gloss\n gloss ");
    await save();
    await dialog.getByText(/must be unique/).waitFor();
    await options.fill("Gloss\nMatte");
    await field("Required").check();
    await field("Display order").fill("1");
    await save();
    assert.match(await btn("Inspect Finish").innerText(),/Mandatory/);
    await click("Inspect Finish");
    await field("Field type").selectOption("Multiple selection");
    await options.fill("Gloss\nMatte\nSatin");
    await field("Display order").fill("2");
    await save();
    assert.match(await btn("Inspect Finish").innerText(),/2\. Finish/);
    assert.match(await btn("Inspect Finish").innerText(),/3 options/);
    await click("Inspect Finish");
    await click("Deactivate");
    await click("Confirm deactivate");
    await nav("Service Categories");
    await click("Edit Electrical");
    await field("Name").fill("Electrical demo");
    await save();
    await nav("Skills & Attributes");
    await filter.selectOption({label:"Electrical demo"});
    await btn("Inspect Finish").waitFor();
    await nav("Service Categories");
    await click("Edit Electrical demo");
    await click("Archive");
    await click("Confirm archive");
    await nav("Skills & Attributes");
    await filter.selectOption({label:"Electrical demo (archived)"});
    assert.ok(await btn("Add Skill Tag").isDisabled());
    await filter.selectOption("");
    await click("Add Skill Tag");
    assert.ok(await field("Category").locator("option",{hasText:"Electrical demo"}).isDisabled());
    await click("Cancel");
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});
