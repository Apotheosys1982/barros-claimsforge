import { chromium } from "playwright";
import { randomInt, createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const origin = process.env.DEMO_URL || "http://127.0.0.1:4176";
const shots = process.env.SHOTS;
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const btn = (name) => p.getByRole("button", { name, exact: true });
const seen = (txt) => p.getByText(txt, { exact: true }).first().waitFor();
const requests = [],
  errors = [],
  logs = [];
p.on("request", (r) => {
  if (/^https?:/.test(r.url())) requests.push([r.method(), r.url()]);
});
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (["warning", "error"].includes(m.type()))
    logs.push(m.text().slice(0, 180));
});
p.setDefaultTimeout(10000);
if (process.env.DEMO_URL) p.setDefaultNavigationTimeout(90000);
const shot = async (name) => {
  await p.evaluate(() => document.fonts.ready);
  assert(
    await p.evaluate(() => document.body.scrollWidth <= window.innerWidth),
  );
  if (shots) {
    mkdirSync(shots, { recursive: true });
    const prior = p.viewportSize();
    await p.setViewportSize({
      ...prior,
      height: Math.max(
        prior.height,
        await p.evaluate(() => document.documentElement.scrollHeight),
      ),
    });
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.evaluate(async () => {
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
    await p.screenshot({ path: shots + "/" + name + ".png" });
    await p.setViewportSize(prior);
  }
};
try {
  const response = await p.goto(origin);
  assert.equal(response.status(), 200);
  assert.match(
    response.headers()["content-security-policy"],
    /form-action 'none'/,
  );
  await seen("Operations overview");
  await seen("$2,250");
  assert.match(await p.title(), /ClaimsForge/);

  await shot("desktop");
  await btn("Review order").click();
  await btn("Check order").click();
  await seen("Mismatch");
  await shot("mismatch");
  await btn("Use verified values").click();
  await seen("Ready");
  await btn("Upload document").click();
  await seen("Document sandbox");
  assert(await p.locator("input[type=file]").isHidden());
  await btn("Reset sandbox").click();
  await seen("Pending");
  await btn("Upload document").click();
  const order = String(randomInt(222222, 999999)),
    qty = String(randomInt(25, 88));
  const raster = await p.evaluate(
    ([order, q]) => {
      const c = document.createElement("canvas");
      c.width = 1300;
      c.height = 1050;
      const g = c.getContext("2d");
      g.fillStyle = "white";
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = "black";
      g.font = "48px Arial";
      [
        "PURCHASE ORDER",
        "Order ID: " + order,
        "Customer: Lake Trading",
        "SKU: XR-98",
        "Quantity: " + q,
        "Unit price: 4.75",
      ].forEach((s, i) => g.fillText(s, 130, 130 + 110 * i));
      return c.toDataURL("image/jpeg", 0.97).split(",")[1];
    },
    [order, qty],
  );
  const jpeg = Buffer.from(raster, "base64").toString("latin1");
  const instructions = "q 650 0 0 525 0 0 cm /I Do Q";
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 650 525] /Resources << /XObject << /I 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /XObject /Subtype /Image /Width 1300 /Height 1050 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
      jpeg.length +
      " >>\nstream\n" +
      jpeg +
      "\nendstream",
    "<< /Length " +
      instructions.length +
      " >>\nstream\n" +
      instructions +
      "\nendstream",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 650 525] /Resources << >> >>",
  ];
  let file = "%PDF-1.4\n",
    offsets = "";
  objs.forEach((v, i) => {
    offsets += String(file.length).padStart(10, "0") + " 00000 n \n";
    file += i + 1 + " 0 obj\n" + v + "\nendobj\n";
  });
  file +=
    "xref\n0 7\n0000000000 65535 f \n" +
    offsets +
    "trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n" +
    file.length +
    "\n%%EOF\n";
  const buffer = Buffer.from(file, "latin1");
  const started = Date.now();
  await p
    .locator("input[type=file]")
    .setInputFiles({ name: "unseen.pdf", mimeType: "application/pdf", buffer });
  await p.locator(".proof pre").waitFor({ timeout: process.env.DEMO_URL ? 360000 : 75000 });
  const ms = Date.now() - started;
  assert((await p.locator(".proof pre").innerText()).includes(order));
  assert.equal(
    await p.getByLabel("Order ID", { exact: true }).inputValue(),
    order,
  );
  assert.equal(await p.getByLabel("Source Quantity").inputValue(), qty);
  assert.equal(
    await p.getByLabel("Source Customer").inputValue(),
    "Lake Trading",
  );
  await p.getByText(/Low confidence or unreadable/).waitFor();
  await shot("scan");
  await btn("Next page").click();
  await p.getByText(/No readable text/).waitFor();
  assert(await btn("Add to sandbox").isDisabled());
  await p.getByLabel("Entry Quantity").fill(qty + "0");
  await p.getByRole("checkbox", { name: /I checked/ }).check();
  await btn("Add to sandbox").click();
  await btn("Check order").click();
  await seen("Mismatch");
  assert.equal(await btn("Approve simulated order").count(), 0);
  await btn("Use verified values").click();
  await seen("Ready");
  await btn("Approve simulated order").click();
  await btn("Confirm approval").click();
  await p.getByText(/Approved by Sandbox reviewer/).waitFor();
  await shot("approval");
  await p.reload();
  await seen("MAIL-02");
  assert.equal(await p.getByText(order, { exact: true }).count(), 0);
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  await btn("Review order").click();
  await btn("Check order").click();
  await seen("Mismatch");
  await btn("Use verified values").click();
  await seen("Ready");
  await btn("Approve simulated order").click();
  await btn("Confirm approval").click();
  await seen("Approved");
  await shot("mobile-approval");
  await p.reload();
  await seen("MAIL-02");
  for (const [po, price, status] of [
    ["PO-1540", "12.50", "Duplicate"],
    ["LAB-975", "12.49", "Registry hold"],
  ]) {
    await btn("Upload document").click();
    const csv =
      "order,customer,sku,quantity,unitPrice\n" +
      po +
      ",North Mill,AX-120,7," +
      price;
    await p.locator("input[type=file]").setInputFiles({
      name: "test.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csv),
    });
    await p.getByRole("checkbox", { name: /I checked/ }).check();
    await btn("Add to sandbox").click();
    await btn("Check order").click();
    await seen(status);
    assert.equal(await btn("Approve simulated order").count(), 0);
  }
  await p.reload();
  await seen("MAIL-02");
  await btn("Upload document").click();
  const practice = await p.request.get(origin + "/assets/example.pdf");
  assert.equal(practice.status(), 200);
  await p.locator("input[type=file]").setInputFiles({
    name: "practice.pdf",
    mimeType: "application/pdf",
    buffer: await practice.body(),
  });
  await p.locator(".proof pre").waitFor({ timeout: process.env.DEMO_URL ? 360000 : 75000 });
  assert.equal(await p.getByLabel("Source Quantity").inputValue(), "24");
  assert.equal(
    await p.getByLabel("Source Product code").inputValue(),
    "AX-120",
  );
  await shot("mobile-reader");
  await p.getByRole("checkbox", { name: /I checked/ }).check();
  await btn("Add to sandbox").click();
  await btn("Check order").click();
  await seen("Ready");
  await btn("Approve simulated order").click();
  await btn("Confirm approval").click();
  await seen("Approved");
  assert.deepEqual(errors, []);
  assert.deepEqual(
    requests.filter(
      ([m, url]) =>
        m !== "GET" || new URL(url).origin !== origin || url.includes("/api/"),
    ),
    [],
  );
  console.log(
    JSON.stringify({
      origin,
      chrome: browser.version(),
      order,
      qty,
      ms,
      sha256: createHash("sha256").update(buffer).digest("hex"),
      checks: [
        "desktop",
        "image-only OCR",
        "blank page",
        "confirmation",
        "mismatch",
        "correction",
        "approval",
        "reset",
        "mobile approval",
        "CSV duplicate",
        "price hold",
        "mobile sample PDF through approval",
      ],
      sameOriginGets: requests.length,
      errors,
      logs,
    }),
  );
} catch (e) {
  console.error(
    errors,
    logs,
    (await p.locator("body").innerText()).slice(-750),
  );
  throw e;
} finally {
  await browser.close();
}
