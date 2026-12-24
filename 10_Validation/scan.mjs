// Generate a one-off raster order in memory. No PDF text operators, no stored expected output.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomInt } from "node:crypto";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
const order = String(randomInt(222222, 999999)),
  qty = String(randomInt(25, 88));
const server = spawn(process.execPath, ["dist/server.mjs", "--test"], {
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Test host failed");
    }),
  ]);
  browser = await chromium.launch({ channel: "chrome" });
  const p = await browser.newPage({ viewport: { width: 1080, height: 940 } });
  p.setDefaultTimeout(12000);
  const btn = (name) => p.getByRole("button", { name, exact: true });
  if (process.argv.includes("--simulated"))
    await p.route("**/assets/read-document-*.js", (route) => {
      console.log("SUBSTITUTED reader");
      return route.fulfill({
        contentType: "application/javascript",
        body: 'export async function scan(){return [{text:"Order ID: 111111",confidence:99,url:"data:,"}]}',
      });
    });
  await p.goto("http://127.0.0.1:4174");
  await btn("Open tools").click();
  await btn("Scan documents").click();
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
  let raw = false;
  p.on("request", (r) => {
    if (
      r.method() === "POST" &&
      /base64|PURCHASE ORDER|%PDF/.test(r.postData() || "")
    )
      raw = true;
  });
  await p
    .locator("input[type=file]")
    .setInputFiles({
      name: "holdout.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(file, "latin1"),
    });
  await p.locator(".proof pre").waitFor({ timeout: 60000 });
  assert.ok(
    (await p.locator(".proof pre").innerText()).includes(order),
    "independent order was not read",
  );
  assert.equal(await p.getByLabel("Source Quantity").inputValue(), qty);
  await p.getByText(/Low confidence or unreadable/).waitFor();
  await btn("Next page").click();
  await p.getByText(/No readable text/).waitFor();
  assert(await btn("Save reviewed fields").isDisabled());
  await p.getByLabel("Entry Quantity").fill(qty + "0");
  await p.getByRole("checkbox", { name: /I checked/ }).check();
  await btn("Save reviewed fields").click();
  await btn("Check order").click();
  await p.getByText("Mismatch", { exact: true }).waitFor();
  await btn("Use verified values").click();
  await btn("Approve simulated order").click();
  await p.getByText(/Approved by Local operator/).waitFor();
  assert(!raw);
  if (process.env.SHOTS)
    await p.screenshot({ path: process.env.SHOTS + "/standalone.png" });
  console.log(
    "PASS standalone raster-only PDF, random ID",
    order,
    "quantity",
    qty,
    "blank page uncertainty, supervised correction, registry and approval",
  );
} finally {
  await browser?.close();
  server.kill();
}
