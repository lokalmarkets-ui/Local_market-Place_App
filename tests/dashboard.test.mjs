import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { chromium } from "playwright-core";

const baseURL = process.env.DASHBOARD_TEST_URL ?? "http://127.0.0.1:3000";
const screenshotDir = process.env.DASHBOARD_SCREENSHOT_DIR;

test("ADM-01 viewport layout and local approval workflow", async () => {
  const browser = await chromium.launch({
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : { channel: "chrome" }),
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    if (screenshotDir) fs.mkdirSync(screenshotDir, { recursive: true });
    for (const width of [1920, 1440, 1280, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1024 });
      await page.goto(baseURL, { waitUntil: "networkidle" });
      await page.getByRole("heading", { name: /Admin Overview/ }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const dimensions = await page.evaluate(() => ({
        full: document.documentElement.scrollWidth,
        viewport: innerWidth,
        grid: getComputedStyle(document.querySelector(".stat-grid")).gridTemplateColumns.split(" ").length,
        tableScroll: document.querySelector(".table-scroll").scrollWidth > document.querySelector(".table-scroll").clientWidth,
      }));
      assert.equal(dimensions.full, dimensions.viewport, `page overflow at ${width}`);
      assert.equal(dimensions.grid, width > 1150 ? 4 : 2);
      assert.equal(dimensions.tableScroll, width <= 1024);
      if (screenshotDir && (width === 1440 || width === 390)) {
        await page.screenshot({ path: path.join(screenshotDir, `adm-01-${width}.png`), fullPage: true });
      }
      const toggle = page.getByRole("button", { name: "Toggle sidebar" });
      if (width <= 820) {
        await toggle.click();
        await page.getByRole("dialog", { name: "Admin navigation" }).waitFor();
        await page.keyboard.press("Escape");
        await page.getByRole("dialog", { name: "Admin navigation" }).waitFor({ state: "hidden" });
      } else {
        await toggle.click();
        assert.equal(await toggle.getAttribute("aria-expanded"), "false");
        await toggle.click();
        assert.equal(await toggle.getAttribute("aria-expanded"), "true");
      }
      console.log(`PASS ${width}px | ${dimensions.grid} card columns | table overflow ${dimensions.tableScroll}`);
    }
    await page.getByLabel("City and zone").selectOption("West Zone");
    assert.equal(await page.getByText("7,210", { exact: true }).count(), 1);
    assert.equal(await page.getByText("Rameshbhai Patel").count(), 0);
    await page.getByRole("banner").locator('summary[aria-label="Notifications"]').click();
    await page.getByText(/21 demo providers/).waitFor();
    await page.getByRole("banner").locator('summary[aria-label="Notifications"]').click();
    await page.getByLabel("Super Admin profile", { exact: true }).click();
    await page.getByText("Local demo session").waitFor();
    await page.getByLabel("Super Admin profile", { exact: true }).click();
    await page.getByRole("button", { name: "Open Verification Queue (21)" }).click();
    assert.equal(await page.getByText("Urban Spark Electricals").count(), 0);
    await page.getByRole("button", { name: "Review Docs" }).click();
    await page.getByRole("dialog", { name: "Review demo documents" }).waitFor();
    await page.getByRole("button", { name: "Mark documents reviewed" }).click();
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await page.getByText("No pending demo records").waitFor();
    await page.getByRole("button", { name: "Show All Activity" }).click();
    await page.getByRole("button", { name: "Open Verification Queue (20)" }).waitFor();
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await page.getByLabel("City and zone").inputValue(), "All Zones");
    await page.getByRole("button", { name: "Open Verification Queue (38)" }).waitFor();
    assert.deepEqual(errors, []);
    console.log("PASS zone selector, notifications, profile, queue filter, document review, approval, empty state and reload reset");
  } finally {
    await browser.close();
  }
});
