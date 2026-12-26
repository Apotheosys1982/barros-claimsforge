import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const base = new URL("../../05_Packages/Surface/", import.meta.url);
const lock = readFileSync(new URL("manifest.json", base));
const manifest = JSON.parse(lock);
assert.equal(
  createHash("sha256").update(lock).digest("hex"),
  "a178287563a754086ddbe8148061ad606fa4c57bba37399628d53e377123f621",
);
for (const [name, digest] of Object.entries(manifest.files)) {
  assert.equal(
    createHash("sha256")
      .update(readFileSync(new URL(name, base)))
      .digest("hex"),
    digest,
    name,
  );
}
console.log(
  manifest.owner,
  manifest.tag,
  Object.keys(manifest.files).length,
  "verified files",
);
