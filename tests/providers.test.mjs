import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright-core";

const baseURL = process.env.DASHBOARD_TEST_URL ?? "http://127.0.0.1:3000";

test("ADM-03 provider filters, visibility controls and responsive directory", async () => {
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
    : { channel: "chrome" });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(baseURL);
    await page.getByRole("link", { name: "Providers & Workers" }).click();
    await page.getByRole("heading", { name: "Provider Availability & Directory" }).waitFor();

    const records = page.getByRole("table", { name: "Provider availability records" });
    for (const width of [1920, 1440, 1280, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }

    const business = records.getByRole("row").filter({ hasText: "Rajesh Electrical Services" });
    const online = page.getByRole("group", { name: "Availability" }).getByRole("button", { name: "Online Now" });
    await page.getByRole("button", { name: "Businesses (1)" }).click();
    await business.getByRole("button", { name: "Set Online" }).click();
    await online.click();
    await business.getByText("Online Now · 0m").waitFor();
    await business.getByRole("button", { name: "Manage Rajesh Electrical Services" }).click();
    const dialog = page.getByRole("dialog", { name: "Manage provider" });
    await dialog.getByRole("button", { name: "Force Offline" }).click();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.getByText("No providers found").waitFor();

    await page.getByRole("button", { name: "All Status" }).click();
    await page.getByRole("button", { name: "All (2)" }).click();
    await page.getByRole("combobox", { name: "City and zone" }).selectOption("East Zone");
    await records.getByText("Ramesh Patel").waitFor();
    assert.equal(await business.count(), 0);
    await page.reload();
    await records.getByText("Currently Offline").waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
