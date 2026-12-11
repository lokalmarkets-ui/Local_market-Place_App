import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { chromium } from "playwright-core";

const baseURL = process.env.DASHBOARD_TEST_URL ?? "http://127.0.0.1:3000";
const screenshotDir = process.env.DASHBOARD_SCREENSHOT_DIR;

test("ADM-02 viewport layout and customer management interactions", { timeout: 120_000 }, async () => {
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
    : { channel: "chrome" });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    if (screenshotDir) fs.mkdirSync(screenshotDir, { recursive: true });
    const directory = page.getByRole("table", { name: "Customer records" });
    const search = page.getByRole("searchbox", { name: "Search customers" });
    const heading = page.getByRole("heading", { name: "Customer Management", exact: true });

    for (const width of [1920, 1440, 1280, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1024 });
      await page.goto(new URL("/admin/customers", baseURL).href, { waitUntil: "networkidle" });
      await heading.waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `page overflow at ${width}px`);
      assert.equal(await directory.getByRole("columnheader").count(), 6);
      if (width <= 1024) {
        const scrolls = await page.getByRole("region", { name: "Customer records" }).evaluate(region => {
          region.scrollLeft = 100;
          const scrolled = region.scrollLeft > 0;
          region.scrollLeft = 0;
          return scrolled;
        });
        assert.equal(scrolls, true, `table should scroll at ${width}px`);
      }
      if (screenshotDir && (width === 1440 || width === 390)) {
        await page.screenshot({ path: path.join(screenshotDir, `adm-02-${width}.png`), fullPage: true });
      }
      console.log(`PASS ADM-02 at ${width}px`);
    }

    const all = page.getByRole("button", { name: "All Customers (14)", exact: true });
    await all.waitFor();
    const repeat = page.getByRole("button", { name: "Repeat Bookers (10)", exact: true });
    await repeat.click();
    assert.equal(await repeat.getAttribute("aria-pressed"), "true");
    assert.equal(await directory.getByText("Mira Vora").count(), 0);
    const flagged = page.getByRole("button", { name: "Flagged / Restricted (4)", exact: true });
    await flagged.click();
    assert.equal(await directory.getByRole("row").count(), 5);
    assert.equal(await directory.getByText("Review Hold", { exact: true }).count(), 2);
    assert.equal(await directory.getByText("Restricted", { exact: true }).count(), 2);
    await all.click();

    await page.getByRole("button", { name: "Next page" }).click();
    await page.getByText(/Showing 7.12 of 14 customers/).waitFor();
    await page.getByRole("button", { name: "Next page" }).click();
    await page.getByText("Page 3 of 3").waitFor();
    assert.equal(await page.getByRole("button", { name: "Next page" }).isDisabled(), true);
    await page.getByRole("button", { name: "Previous page" }).click();
    await page.getByText("Page 2 of 3").waitFor();

    await search.fill("  priya  ");
    await directory.getByText("Priya Mehta", { exact: true }).waitFor();
    assert.equal(await directory.getByRole("row").count(), 2);
    await search.fill("+91 ••••• 33409");
    await directory.getByText("Devansh Trivedi", { exact: true }).waitFor();
    await search.fill("Ahmedabad");
    await page.getByText("All Customers (14)", { exact: true }).waitFor();
    await search.fill("unmatched customer");
    await page.getByText("No customers found").waitFor();

    await search.clear();
    await page.getByLabel("City and zone").selectOption("East Zone");
    await page.getByRole("button", { name: "All Customers (7)", exact: true }).waitFor();
    assert.equal(await directory.getByText("Priya Mehta").count(), 0);
    await page.getByLabel("City and zone").selectOption("All Zones");
    await search.fill("91024");
    const inspect = page.getByRole("button", { name: "Inspect Priya Mehta" });
    await inspect.focus();
    await page.keyboard.press("Enter");
    const details = page.getByRole("dialog", { name: "Customer details" });
    await details.waitFor();
    await details.getByText("Navrangpura, Ahmedabad", { exact: true }).waitFor();
    await details.getByText("+91 ••••• 91024", { exact: true }).waitFor();
    await details.getByText("₹14,650", { exact: true }).waitFor();
    await details.getByText("Booking summary", { exact: true }).waitFor();
    assert.equal(await details.getByText("Active", { exact: true }).count(), 1);
    await page.keyboard.press("Escape");
    await details.waitFor({ state: "hidden" });
    assert.equal(await inspect.evaluate(element => element === document.activeElement), true);

    await page.getByRole("button", { name: "Toggle sidebar" }).click();
    const mobileNav = page.getByRole("dialog", { name: "Admin navigation" });
    assert.equal(await mobileNav.getByRole("link", { name: "Customers" }).getAttribute("aria-current"), "page");
    await mobileNav.getByRole("link", { name: "Dashboard" }).click();
    await page.getByRole("heading", { name: /Admin Overview/ }).waitFor();
    await page.getByRole("button", { name: "Toggle sidebar" }).click();
    await mobileNav.getByRole("link", { name: "Customers" }).click();
    await heading.waitFor();
    assert.equal(new URL(page.url()).pathname, "/admin/customers");

    await page.setViewportSize({ width: 1440, height: 1024 });
    const desktopNav = page.getByRole("navigation", { name: "Admin modules" });
    await desktopNav.getByRole("link", { name: "Dashboard" }).click();
    await page.getByRole("heading", { name: /Admin Overview/ }).waitFor();
    await desktopNav.getByRole("link", { name: "Customers" }).click();
    await heading.waitFor();
    assert.deepEqual(errors, []);
    console.log("PASS search, filters, zone scoping, pagination, keyboard inspection and mobile and desktop navigation");
  } finally {
    await browser.close();
  }
});
