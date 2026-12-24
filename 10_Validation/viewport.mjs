// Optional second engine. Use a local Playwright WebKit build.
import { webkit } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";

const origin = "http://127.0.0.1:4174";
const server = spawn(process.execPath, ["dist/server.mjs", "--test"], {
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Test service stopped");
    }),
  ]);
  browser = await webkit.launch({
    executablePath: process.env.WEBKIT_EXECUTABLE_PATH,
  });
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith(origin + "/")) errors.push(r.url());
  });
  page.setDefaultTimeout(6000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const shot = (name) =>
    page.screenshot({
      path:
        (process.env.CLAIMS_SHOTS || "dist/browser") +
        "/webkit-" +
        name +
        ".png",
    });
  const fits = async (selector) => {
    const overflow = await page
      .locator(selector)
      .evaluateAll((nodes) =>
        nodes
          .filter(
            (el) =>
              el.scrollWidth > el.clientWidth + 1 ||
              el.getBoundingClientRect().right > innerWidth + 1 ||
              el.getBoundingClientRect().left < -1,
          )
          .map((el) => el.tagName + "." + el.className + " at " + innerWidth),
      );
    assert.deepEqual(overflow, []);
  };
  await page.goto(origin);
  await button("Open purchase order intake").waitFor();
  await page.evaluate(() => document.fonts.ready);
  console.log("WebKit", browser.version());
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [667, 375],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await fits(
      "html,header,header button,.shortcuts button,.composer,.intakeLink",
    );
    if (width === 375 || width === 390) await shot(width);
    await button("Open purchase order intake").tap();
    assert.ok(
      (await page.getByLabel("Inbound document").boundingBox()).height >= 44,
    );
    await page.getByLabel("Inbound document").selectOption("MAIL-02");
    await page
      .getByRole("button", { name: /^Recheck order$|^Check order$/ })
      .tap();
    await page.locator("tr.flagged").waitFor();
    await page
      .locator("button:enabled")
      .filter({ hasText: "Use verified PO values" })
      .waitFor();
    await fits("dialog,.picker,.result,table,.decisions,td,.cell");
    assert.equal(await button("Approve simulated order").count(), 0);
    if (width === 390) await shot("review");
    await button("Close").tap();
    console.log("PASS home and held order", width, height);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Open purchase order intake").tap();
  await button("Use verified PO values").tap();
  await button("Approve simulated order").tap();
  await page.getByText("Created SO-7001", { exact: false }).waitFor();
  await page.reload();
  await button("Open purchase order intake").tap();
  await page.getByText("Receipt · PO-RC-", { exact: false }).first().waitFor();
  assert.equal(await button("Approve simulated order").count(), 0);
  await button("Close").tap();
  await button("Run a simulation").tap();
  await page.getByLabel("Playback speed").selectOption("4");
  await button("Start").tap();
  await button("Approve simulation").waitFor();
  await fits("header,.work,.toolbar,.proposal,.numbers,.dock");
  await button("Review evidence").last().tap();
  await page.getByText("Invoice Line", { exact: false }).first().waitFor();
  await button("Close").tap();
  await button("Approve simulation").tap();
  await page.getByText("Expected outcome verified").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS touch correction and approval, receipt after reload, evidence and claim approval",
  );
} finally {
  await browser?.close();
  server.kill();
}
