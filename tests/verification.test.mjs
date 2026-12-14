import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

test("ADM-05 queue, responsive navigation and simulated decisions", async () => {
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?
    { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : { channel: "chrome" });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    const click = name => p.getByRole("button", { name, exact:true }).click();
    const see = text => p.getByText(text, {exact:true}).first().waitFor();
    const review = () => p.locator("tbody button").first().click();
    await p.goto(process.env.DASHBOARD_TEST_URL ?? "http://127.0.0.1:3000");
    await p.getByRole("link",{name:"Verification Queue"}).click();
    await see("Verification Queue (18)");
    for (const width of [1920,1440,1280,1024,768,390]) {
      await p.setViewportSize({width,height:width===390 ? 844 : 1024});
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(250);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth),width);
      assert.ok(await p.locator(".vq .table-scroll").evaluate(el => el.scrollWidth <= el.clientWidth));
      if (process.env.CAPTURE_QUEUE && [390,1440].includes(width))
        await p.screenshot({path:"docs/screenshots/adm-05-"+width+".png",fullPage:true});
      await review();
      await see("Previous remarks");
      await p.keyboard.press("Escape");
      await p.locator(".vq dialog").waitFor({state:"hidden"});
    }
    await click("Toggle sidebar");
    await p.getByRole("dialog").getByRole("link",{name:"Verification Queue"}).waitFor();
    await click("Close sidebar");
    await click("Next");
    assert.match(await p.locator(".vq footer").innerText(), /Page 2 of 3/);
    await click("Professional Business (7)");
    await see("Showing 6 of 7 submissions");
    await click("SLA Breach (3)");
    await see("Showing 3 of 3 submissions");
    await p.getByLabel("City and zone").selectOption("East Zone");
    await see("Showing 2 of 2 submissions");
    await p.locator("input[type=date]").fill("2026-12-12");
    await see("No verification requests");
    await click("Reset filters");
    const search = p.getByRole("searchbox");
    await search.fill("PRO-4489");
    async function act(action, note="") {
      await review();
      await click(action);
      if (action==="Reject") {
        await p.locator("textarea").fill("  ");
        await click("Confirm simulation");
        await see("Enter a rejection reason.");
      }
      await p.locator("textarea").fill(note);
      await click("Confirm simulation");
      await p.locator(".vq dialog").waitFor({state:"hidden"});
    }
    await act("Add remark","Check category");
    await act("Start review");
    await click("Under review 3");
    await review();
    await see("Add remark — Check category");
    assert.ok(await p.getByRole("button",{name:"Approve",exact:true}).isDisabled());
    await p.getByRole("link",{name:/Review documents/}).click();
    for (const card of [0,1]) {
      await p.locator(".dr-grid article").nth(card).getByRole("button",{name:"Approve",exact:true}).click();
      await click("Confirm simulation");
    }
    await p.getByRole("link",{name:"Back to Verification Queue"}).click();
    await review();
    await click("Approve");
    await click("Cancel");
    await click("Close");
    await act("Approve");
    await click("Approved 3");
    await p.locator("tbody th").filter({hasText:"Kiran Joshi"}).waitFor();
    await click("Reset filters");
    await act("Reject","Wrong service");
    await click("Rejected 3");
    await p.locator("tbody th").filter({hasText:"CoolCare AHM — Bodakdev Branch"}).waitFor();
    await click("Reset filters");
    await act("Request additional documents","Updated certificate");
    await see("Documents requested");
    await p.reload();
    await see("Verification Queue (18)");
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
});
