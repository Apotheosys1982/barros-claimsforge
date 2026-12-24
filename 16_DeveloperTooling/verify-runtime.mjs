import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const archive = readFileSync(
  "vendor/barros-cooperative-runtime-0.1.0-rc.10.tgz",
);
const digest = createHash("sha256").update(archive).digest("hex");
assert.equal(
  digest,
  "80d533007499c367922096d81ab5a9788cf3869e12efadbdb77c06506b56bfa2",
);
const files = JSON.parse(
  readFileSync(new URL("./runtime-blobs.json", import.meta.url)),
);
assert.equal(Object.keys(files).length, 35);
for (const [path, sha] of Object.entries(files)) {
  const bytes = readFileSync(
    "node_modules/@barros/cooperative-runtime/" + path,
  );
  assert.equal(
    createHash("sha1")
      .update("blob " + bytes.length + "\0")
      .update(bytes)
      .digest("hex"),
    sha,
    path,
  );
}
console.log(
  new Date().toISOString(),
  process.version,
  digest,
  "PASS 35 installed files match CognitionForge v0.1.0-rc.10 Git blobs",
);
