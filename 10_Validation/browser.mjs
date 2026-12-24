import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const origin = "http://127.0.0.1:4174",
  server = spawn(process.execPath, ["dist/server.mjs", "--test"], {
    stdio: ["ignore", "pipe", "inherit"],
  });
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("server stopped");
    }),
  ]);
  const post = (body, source = origin) =>
    fetch(origin + "/api", {
      method: "POST",
      headers: { origin: source, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  const state = async () => await (await fetch(origin + "/api")).json();
  for (const op of ["production", "send", "approve", "credit", "execute"])
    assert.equal((await post({ op, revision: 0 })).status, 400);
  assert.equal(
    (await post({ op: "new", revision: 0 }, "https://invalid.example")).status,
    400,
  );
  assert.equal(
    (await post({ op: "new", revision: 0, system: "production" })).status,
    400,
  );
  const competing = await Promise.all([
    post({ revision: 0, op: "new" }),
    post({ revision: 0, op: "new" }),
  ]);
  assert.deepEqual(competing.map((x) => x.status).sort(), [200, 400]);
  console.log("PASS allowlist, origin, production rejection, stale writes");
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 940 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (["error", "warning"].includes(e.type())) errors.push(e.text());
  });
  page.on("request", (req) => {
    if (!req.url().startsWith(origin + "/")) errors.push(req.url());
  });
  page.setDefaultTimeout(7000);
  const btn = (name) => page.getByRole("button", { name, exact: true }),
    click = (name) => btn(name).click(),
    see = (text) => page.getByText(text, { exact: false }).first().waitFor(),
    shot = async (name) => {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.screenshot({
        path:
          (process.env.CLAIMS_SHOTS || "dist/browser") + "/" + name + ".png",
      });
    };
  const res = await page.goto(origin);
  assert.ok(
    res.headers()["content-security-policy"].includes("connect-src 'self'"),
  );
  await see("What would");
  await page.evaluate(() => document.fonts.ready);
  console.log(
    browser.version(),
    await page.title(),
    "load ms",
    await page.evaluate(
      () => performance.getEntriesByType("navigation")[0].duration,
    ),
  );
  await page.setViewportSize({ width: 1536, height: 1024 });
  await shot("home");
  await page.setViewportSize({ width: 1360, height: 940 });
  const readOrders = async () => (await fetch(origin + "/api/orders")).json();
  const initial = await readOrders();
  await click("Open purchase order intake");
  await see("Ready to verify");
  await click("Close");
  for (const id of ["MAIL-02", "EDI-99"]) {
    await page.getByLabel("Instruction").fill("Verify " + id);
    await click("Send");
    await see(id === "EDI-99" ? "outside this sample" : "Ready to verify");
    assert.equal(
      await page.getByLabel("Inbound document").inputValue(),
      id === "EDI-99" ? "" : id,
    );
    assert.equal(await btn("Check order").isDisabled(), id === "EDI-99");
    await click("Close");
  }
  assert.deepEqual(await readOrders(), initial);
  console.log("PASS intake discovery and document selection");
  await click("Settings");
  await see("CognitionForge");
  await click("Close");
  await click("Run a simulation");
  await page.getByLabel("Playback speed").selectOption("4");
  await click("Start");
  await click("Pause");
  await click("Step forward");
  await see("identified");
  await click("Resume");
  await see("Approval required");
  async function checkApproval() {
    const approval = btn("Approve simulation");
    const target = await approval.evaluate((b) => {
      const r = b.getBoundingClientRect();
      return {
        width: r.width,
        height: r.height,
        visible: b.contains(
          document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2),
        ),
      };
    });
    assert.ok(target.visible, JSON.stringify(target));
    if (page.viewportSize().width < 620)
      assert.ok(target.height >= 44 && target.width >= 44);
    assert.equal(
      await page
        .locator(".numbers")
        .innerText()
        .then((t) => t.includes("Packed")),
      true,
    );
    await see("Shipped · Unknown");
    console.log("PASS approval visible", page.viewportSize(), target);
  }
  await checkApproval();
  await shot("approval");
  const before = await state();
  assert.equal(before.session.run.db.ReplacementOrder.length, 0);
  assert.equal(before.session.run.proposal.parameters.quantity, 3);
  await btn("Review evidence").last().click();
  await see("Invoice Line");
  await page
    .getByText("Credit Return Authorization · 1", { exact: true })
    .click();
  await see("This record shows whether a return was authorized for credit.");
  await see("RMA-01");
  await click("Close");
  await btn("Approve simulation").focus();
  await page.keyboard.press("Enter");
  await see("Expected outcome verified");
  assert.equal(
    (await post({ op: "approve", revision: before.revision })).status,
    400,
  );
  assert.equal((await state()).session.run.db.ReplacementOrder.length, 1);
  await click("Replay session");
  await click("Exit replay");
  await click("Reset");
  await see("Match account");
  assert.deepEqual((await state()).session.run.db, before.session.frames[0].db);
  await click("Stop");
  console.log(
    "PASS pause, step, resume, disclosure, approval, idempotency, replay, reset, stop",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  await click("Start guided training");
  await click("Start");
  for (const name of [
    "Match account",
    "Classify issues",
    "Retrieve records",
    "Reconcile quantities",
  ])
    await click(name);
  const answer = page.getByRole("spinbutton");
  await answer.fill("4");
  await click("Check answer");
  await see("subtract it");
  await answer.fill("3");
  await click("Check answer");
  await see("Correct.");
  await click("Build proposal");
  await click("Check approval");
  await see("Approval required");
  await checkApproval();
  await shot("mobile-approval");
  await click("Approve simulation");
  await click("Resume");
  await see("Knowledge check · 75");
  await click("Stop");
  await page.getByLabel("Instruction").fill("Investigate scenario 7");
  await click("Send");
  await see("Approval required");
  await click("Approve simulation");
  await click("Resume from checkpoint");
  await see("Expected outcome verified");
  await page.getByLabel("Instruction").fill("Which policy applies?");
  await click("Send");
  await see("Local mock");
  await click("Stop");
  await click("Review existing cases");
  await see("sessions ·");
  const search = page.getByLabel("Search cases");
  assert.ok((await search.boundingBox()).width > 200);
  await search.fill("no-such-scenario");
  await see("No matching cases");
  await search.fill("cf-demo-007");
  assert.equal(await page.locator("dialog .list").count(), 1);
  await see("CF-DEMO-007");
  await shot("history");
  console.log("PASS history filter and empty state");
  await click("Close");
  await click("Run a simulation");
  await page.getByLabel("Operating mode").selectOption("Stress test");
  await click("Start");
  await see("22 terminal outcomes");
  await click("Close");
  await click("Open tools");
  await click("Purchase order intake");
  const choose = async (id) => {
    await page.getByLabel("Inbound document").selectOption(id);
    await click("Check order");
  };
  await choose("MAIL-02");
  await see("Quantity differs");
  assert.equal(await btn("Approve simulated order").count(), 0);
  const flagged = page.locator("tr.flagged");
  assert.deepEqual(await flagged.locator("th,td").allTextContents(), [
    "Quantity",
    "10",
    "100",
  ]);
  await shot("order-mismatch");
  await page.setViewportSize({ width: 1280, height: 1050 });
  await shot("order-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Use verified PO values");
  await see("Corrected from source");
  assert.equal(await flagged.count(), 0);
  assert.deepEqual((await readOrders()).orders, initial.orders);
  await click("Approve simulated order");
  await see("Created SO-7001");
  await click("Recheck order");
  await see("Duplicate order blocked");
  await click("Route for review");
  await see("Sent to the local review queue");
  await see("Review queue · 1");
  await click("Close");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByLabel("Instruction").fill("Verify an EDI purchase order");
  await click("Send");
  await choose("EDI-01");
  await see("Operator approval required");
  await shot("edi-order");
  await click("Approve simulated order");
  await see("Created SO-7002");
  await choose("MAIL-05");
  await see("Duplicate order blocked");
  await see("Existing order · SO-7002");
  await choose("EDI-07");
  await see("Invalid or unsupported structured order");
  assert.equal(await btn("Approve simulated order").count(), 0);
  console.log(
    "PASS source correction, EDI, cross-channel duplicate, escalation and malformed EDI",
  );
  await choose("MAIL-06");
  await see("Original purchase order unavailable");
  assert.equal(await page.locator("td [aria-label=Unavailable]").count(), 5);
  assert.equal(await btn("Use verified PO values").count(), 0);
  await choose("MAIL-03");
  await see("On hold");
  assert.equal(await flagged.locator("th").innerText(), "Product");
  await choose("EDI-09");
  await see("Customer account cannot be verified");
  assert.equal(await flagged.locator("th").innerText(), "Customer");
  await choose("EDI-08");
  await see("Structured data takes priority");
  assert.equal(await flagged.count(), 0);
  await choose("EDI-10");
  await see("Existing PO has different terms");
  assert.equal(await btn("Approve simulated order").count(), 0);
  console.log(
    "PASS all ten document paths, uncertain records and blocked amendments",
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS mobile training, correction, scoring, recovery, grounded mock, history, stress, no console errors or external requests",
  );
} finally {
  await browser?.close();
  server.kill();
}
