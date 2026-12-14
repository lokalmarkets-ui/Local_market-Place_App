import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright-core";

const baseURL = process.env.DASHBOARD_TEST_URL ?? "http://127.0.0.1:3000";

test("ADM-04 business search, filtering, inspection, demo controls and pagination", async () => {
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
    : { channel: "chrome" });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(baseURL);
    await page.getByRole("link", { name: "Professional Businesses" }).click();
    await page.getByRole("heading", { name: "Business Organizations (6)" }).waitFor();
    const table = page.getByRole("table", { name: "Business organizations" });
    const search = page.getByRole("searchbox", { name: "Search businesses" });

    for (const width of [1920, 1440, 1280, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }

    await page.getByRole("button", { name: "Next page" }).click();
    await table.getByText("Westline Home Services").waitFor();
    await search.fill("demo-gst-204");
    const coolCare = table.getByRole("row").filter({ hasText: "CoolCare AHM Pvt. Ltd." });
    await coolCare.getByRole("button", { name: "View organization CoolCare AHM Pvt. Ltd." }).click();
    const drawer = page.getByRole("dialog", { name: "Organization details" });
    await drawer.getByText("DEMO-GST-204").waitFor();
    await drawer.getByRole("button", { name: "Approve pending branch" }).click();
    await drawer.getByText("3 Approved", { exact: true }).waitFor();
    await drawer.getByRole("combobox", { name: "GST verification status" }).selectOption("GST Pending");
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "hidden" });
    await coolCare.getByText("GST Pending").waitFor();

    await search.clear();
    await page.getByRole("combobox", { name: "GST status", exact: true }).selectOption("GST Pending");
    await page.getByRole("combobox", { name: "Branch type" }).selectOption("multi");
    await coolCare.waitFor();
    assert.equal(await table.getByRole("row").count(), 2);
    await page.getByRole("combobox", { name: "City and zone" }).selectOption("East Zone");
    await page.getByText("No businesses found").waitFor();

    await page.reload();
    await coolCare.getByText("Tier 2 Verified").waitFor();
    await coolCare.getByText("2 Approved (1 Pending)").waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
