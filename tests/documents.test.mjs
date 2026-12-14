import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

test("ADM-06 synthetic previews, review decisions, approval guard and queue sync", async () => {
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?
    {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE} : {channel:"chrome"});
  try {
    const page = await browser.newPage();
    const base = process.env.DASHBOARD_TEST_URL ?? "http://127.0.0.1:3000";
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", req => { if (/storage\/v1|provider-kyc|supabase\.co/.test(req.url())) errors.push("Storage request"); });
    page.setDefaultTimeout(10000);
    const button = (name, scope=page) => scope.getByRole("button",{name,exact:true});
    const card = page.locator(".dr-grid article").first();
    const second = page.locator(".dr-grid article").last();
    const modal = page.locator(".dr dialog");
    const final = button("Approve Tier 2");
    const back = () => page.getByRole("link",{name:"Back to Verification Queue"}).click();
    async function confirm(note="") {
      await modal.locator("textarea").fill(note);
      await button("Confirm simulation").click();
      await modal.waitFor({state:"hidden"});
    }
    await page.goto(base+"/admin/verification");
    await page.getByRole("searchbox").fill("Kiran");
    await page.getByRole("link",{name:/0\/2 verified/}).click();
    await page.waitForURL("**/KYC-4489/documents");
    await page.getByRole("heading",{name:/Private Document Review.*Kiran Joshi/}).waitFor();
    assert.ok(await final.isDisabled());
    for (const width of [1440,390,768,1024,1280,1920]) {
      await page.setViewportSize({width,height:width===390?844:1024});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      if (process.env.CAPTURE_DOCUMENTS && [1440,390].includes(width))
        await page.screenshot({path:"docs/screenshots/adm-06-"+width+".png",fullPage:true});
      await button("Preview & log access",card).click();
      await button("Zoom in").click();
      await button("Rotate clockwise").click();
      assert.match(await modal.innerText(),/125%/);
      assert.match(await modal.innerText(),/90°/);
      assert.ok(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth && el.clientWidth<=innerWidth));
      await button("Zoom out").click();
      await button("Close",modal).click();
      await button("Reject",card).click();
      await button("Cancel").click();
      console.log("PASS preview, dialog and layout",width);
    }
    await button("Reject",card).click();
    await modal.locator("textarea").fill("   ");
    await button("Confirm simulation").click();
    await modal.getByRole("alert").filter({hasText:"Enter a rejection reason."}).waitFor();
    await confirm("Incorrect category");
    assert.ok(await button("Approve",card).isDisabled());
    await button("Resubmit",card).click();
    await confirm("Replace sample");
    await back();
    await page.getByText("Documents requested",{exact:true}).waitFor();
    assert.equal(await page.getByRole("searchbox").inputValue(),"Kiran");
    await page.getByRole("link",{name:/KYC-4489/}).click();
    await page.setViewportSize({width:390,height:844});
    await button("Simulate replacement",card).click();
    await confirm();
    await button("Approve",card).click();
    await confirm();
    assert.ok(await final.isDisabled());
    await button("Approve",second).click();
    await confirm();
    await button("Add internal remark").click();
    await confirm("Category checked");
    assert.match(await page.locator(".dr > article").innerText(),/Incorrect category/);
    await final.click();
    await confirm();
    await back();
    await page.getByRole("link",{name:/2\/2 verified/}).waitFor();
    await page.locator("tbody").getByText("Approved",{exact:true}).waitFor();
    await page.goto(base+"/admin/verification/unknown/documents");
    await page.getByText("Verification request unavailable").waitFor();
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
});
