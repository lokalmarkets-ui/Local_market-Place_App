import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright-core";

test("ADM-07 category hierarchy, validation, order, archive and responsive controls", async () => {
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?
    {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE} : {channel:"chrome"});
  try {
    const p = await browser.newPage();
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    p.setDefaultTimeout(8000);
    const button = name => p.getByRole("button",{name,exact:true});
    const click = name => button(name).click();
    const dialog = p.locator(".cat dialog");
    const search = p.getByRole("searchbox");
    const name = dialog.getByLabel("Name",{exact:true});
    const order = dialog.getByLabel("Display order");
    const save = async text => {
      await name.fill(text);
      await click("Save demo");
    };
    const duplicate = async text => {
      await save(text);
      await dialog.getByText("That name already exists at this level.").waitFor();
    };
    await p.goto(process.env.DASHBOARD_TEST_URL ?? "http://127.0.0.1:3000");
    await p.getByRole("link",{name:"Service Categories"}).click();
    await p.getByRole("heading",{name:"Service Categories Management"}).waitFor();
    for (const width of [1440,390,768,1024,1280,1920]) {
      await p.setViewportSize({width,height:width===390 ? 844:1024});
      await p.evaluate(()=>document.fonts.ready);
      await p.waitForTimeout(300);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.ok(await p.locator(".cat .table-scroll").evaluate(el=>el.scrollWidth<=el.clientWidth));
      if(process.env.CAPTURE_CATEGORIES && [1440,390].includes(width))
        await p.screenshot({path:"docs/screenshots/adm-07-"+width+".png",fullPage:true});
      await click("Inactive 2");
      assert.equal(await p.locator(".cat tbody tr").count(),2);
      await click("Total 10");
      await click("Add Service Category");
      assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth));
      await click("Cancel");
      console.log("PASS categories",width);
    }
    await click("Next");
    await button("Edit Pest Control").waitFor();
    await search.fill("No match");
    await p.getByText("No categories found").waitFor();
    await click("Clear filters");
    await search.fill("Switchboard");
    await button("Edit Electrical").waitFor();
    await search.fill("");
    await click("Add Service Category");
    await duplicate("  HOME    Cleaning ");
    await order.fill("1");
    await dialog.getByLabel("Icon").selectOption("Professional");
    await dialog.getByLabel("Card background").selectOption("Sky Blue");
    await dialog.getByLabel("Description").fill("Fictional service");
    await save("Consulting");
    assert.match(await p.locator(".cat tbody tr").first().innerText(),/Consulting/);
    await click("Edit Consulting");
    await duplicate("Electrical");
    await order.fill("2");
    await save("Advice");
    assert.match(await p.locator(".cat tbody tr").nth(1).innerText(),/Advice/);
    await click("Deactivate Advice");
    await click("Confirm deactivate");
    await click("Activate Advice");
    await click("Confirm activate");
    await p.setViewportSize({width:390,height:844});
    await click("Manage subcategories for Advice");
    await click("Add Subcategory");
    await save("Wiring");
    assert.equal(await p.locator(".cat-children").count(),0);
    await click("Add Subcategory");
    await duplicate(" wiring ");
    await save("Design");
    await click("Edit Design");
    await save("Drafting");
    await button("Edit Drafting").waitFor();
    await click("All service categories");
    await click("Edit Electrical");
    await click("Archive");
    await click("Cancel");
    await click("Edit Electrical");
    await click("Archive");
    await click("Confirm archive");
    await click("Archived 1");
    await p.getByText(/services · .* providers/).waitFor();
    await click("Manage subcategories for Electrical");
    assert.equal(await button("Add Subcategory").count(),0);
    assert.ok(await button("View Wiring").isDisabled());
    await p.reload();
    await button("Total 10").waitFor();
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
});
