import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright-core";

const screens=[
  ["bookings","Booking Operations List"],["booking-intervention","Booking Detail / Intervention"],
  ["payments","Payment Transactions"],["refunds","Refunds / Chargebacks"],["commissions","Commissions / Platform Fees"],
  ["subscriptions","Subscriptions & Entitlements"],["payouts","Payouts / Settlements"],["promotions","Promotions / Featured Placements"],
  ["reviews","Reviews / Listing Moderation"],["support","Support Queue"],["disputes","Disputes"],["cms","Content Management"],
  ["notifications","Notification Templates / Delivery"],["analytics","Analytics"],["reports","Reports / Export Logs"],
  ["roles","Roles / Permissions"],["audit-logs","Audit Logs"],["risk-alerts","Risk / Operational Alerts"],
  ["settings","Platform Settings / Integrations"],["compliance","Compliance Register"],
];

test("ADM-11 through ADM-32 protected operations preview routes and interactions",async()=>{
  const browser=await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{channel:"chrome"});
  try{
    const page=await browser.newPage();
    const base=process.env.DASHBOARD_TEST_URL??"http://127.0.0.1:3000";
    for(const [slug,title] of screens){
      await page.goto(`${base}/admin/workspace/${slug}`);
      await page.getByRole("heading",{name:title,exact:true}).waitFor();
      await page.getByText("Preview data",{exact:true}).waitFor();
    }
    await page.goto(`${base}/admin/workspace/bookings`);
    await page.getByRole("tab",{name:"SLA At Risk (5)"}).click();
    await page.getByText("#LM-4842 · Split AC Foam Jet").waitFor();
    await page.getByRole("button",{name:"Inspect",exact:true}).first().click();
    await page.getByRole("dialog").waitFor();
    const required=page.getByRole("dialog").locator("input[required],textarea[required]");
    assert.equal(await required.count(),3);
    assert.ok(await required.first().evaluate(el=>el.required));
    await page.getByLabel("Booking ID").fill("#LM-4842");
    await page.getByLabel("Customer note").fill("Review completed for preview");
    await page.getByLabel("Audit reason").fill("Synthetic regression fixture");
    await page.getByRole("button",{name:"Save preview"}).click();
    await page.getByRole("status").filter({hasText:"session"}).waitFor();
    await page.getByLabel("Search Booking Operations List").fill("not found");
    await page.getByText("No matching records").waitFor();
    await page.setViewportSize({width:390,height:844});
    await page.getByText("Preview data",{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  }finally{await browser.close();}
});
