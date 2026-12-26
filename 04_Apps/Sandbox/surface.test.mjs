import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
const errors = [],
  checks = [];
page.setDefaultTimeout(4200);
if (process.env.DEMO_URL) page.setDefaultNavigationTimeout(90000);
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (["warning", "error"].includes(m.type())) errors.push(m.text());
});
const btn = (name) => page.getByRole("button", { name, exact: true });
const click = (name) => btn(name).click();
const see = async (text) =>
  page.getByText(text, { exact: true }).first().waitFor();
const capture = async (name) => {
  if (process.env.SHOTS) {
    mkdirSync(process.env.SHOTS, { recursive: true });
    await page.evaluate(async () => {
      await document.fonts.ready;
      const banner = document.querySelector(".brief");
      if (banner) {
        const src = getComputedStyle(banner).backgroundImage
          .split('url("')[1]?.split('")')[0];
        if (!src) throw Error("Missing briefing illustration");
        const image = new Image();
        image.src = src;
        await image.decode();
      }
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => done())),
      );
    });
    await page.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
  }
};
const fits = async () =>
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    JSON.stringify(page.viewportSize()),
  );
try {
  await page.goto(process.env.DEMO_URL || "http://127.0.0.1:4176");
  await see("$2,250");
  await click("Collapse navigation");
  await click("Expand navigation");
  await page.keyboard.press("Meta+k");
  assert(
    await page
      .getByRole("searchbox")
      .evaluate((el) => el === document.activeElement),
  );
  await page.getByRole("searchbox").fill("Mesa");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await see("PO-427");
  await see("Registry check pending");
  assert.equal(await page.getByText("Records reconciled").count(), 0);
  checks.push("Keyboard search, navigation collapse and pending activity");
  await click("Upload document");
  await click("Enter an order");
  await page.getByLabel("Order ID", { exact: true }).fill("DRAFT-105");
  await click("Overview");
  await page.locator(".order-row").filter({ hasText: "MAIL-02" }).click();
  await click("Check order");
  await see("Records reconciled");
  await see("Quantity mismatch");
  await see("Approval unavailable");
  await click("Ask assistant");
  await click("Explain the selected order");
  await page.getByText(/Total difference \$2,250/).waitFor();
  await page.getByLabel("Question", { exact: true }).fill("Approve MAIL-02");
  await click("Ask");
  await page.getByText(/Only the review controls/).waitFor();
  await capture("assistant");
  await page.getByLabel("Question", { exact: true }).fill("Explain PO-999999");
  await click("Ask");
  await page.getByText(/couldn't find that order/).waitFor();
  checks.push("Explicit unavailable record response");
  await page.keyboard.press("Escape");
  await see("Mismatch");
  await click("Use verified values");
  await click("Approve simulated order");
  await capture("confirm");
  await click("Cancel");
  await see("Ready");
  assert.equal(await page.getByText("Approved", { exact: true }).count(), 0);
  await click("Approve simulated order");
  await click("Confirm approval");
  await see("Approved");
  await click("History");
  assert.equal(await page.locator(".record").count(), 3);
  await click("Overview");
  assert.equal(
    await page
      .locator(".brief dd")
      .allTextContents()
      .then((a) => a.join(",")),
    "3,1,1",
  );
  await click("Resume review");
  assert.equal(
    await page.getByLabel("Order ID", { exact: true }).inputValue(),
    "DRAFT-105",
  );
  checks.push(
    "Conflict trace and source-bound answer",
    "Rejected assistant request",
    "Cancelled approval, explicit confirmation and 3 receipts",
    "Draft retained while another order was corrected and approved",
  );
  await click("Discard");
  await click("Training registry");
  await see("PO-1540 · North Mill");
  await click("Settings");
  await page.getByRole("checkbox").check();
  await click("Overview");
  await capture("dark");
  for (const width of [1440, 1081, 1024, 768, 650, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await fits();
    if (width <= 1080) await click("Open navigation");
    await page
      .locator("nav:visible")
      .getByRole("button", { name: "Review queue", exact: true })
      .click();
    await fits();
    assert.equal(await page.locator("button.order-row").count(), 2);
    await page.locator("button.order-row").first().click();
    await fits();
    if (width === 390) await capture("dark-review");
    await click("Upload document");
    await fits();
    if (width <= 1080) await click("Open navigation");
    await click("Overview");
  }
  checks.push(
    "Light and dark theme controls",
    "Responsive navigation, queue, review and intake at 8 widths",
  );
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ checks, errors }));
} finally {
  await browser.close();
}
