---
name: claimsforge-publication
description: Qualify a ClaimsForge browser release with fresh order evidence and a clean recovery.
---

# Public review qualification

Use for changes to the public demo or its dependencies. Require an isolated checkout, Node 22, npm 10, Chrome and synthetic inputs. Require separate owner authorization for publication.

1. Compare the prior tag and archive. Review all reachable source, dependency rights, lockfiles and assets. Exclude operator data and the controlled archive.
2. In 04_Apps/Sandbox run `npm ci --ignore-scripts`, `npm run build` and `npm start`. In another terminal run `npm test` in that directory. Retain the test JSON. The fresh raster order and quantity must match. Require a blank-page warning, a disabled unchecked import, a blocked mismatch, a corrected approval, duplicate and price holds, reset and both viewport sizes.
3. For the authorized training build follow DOCUMENTS.md. Run `node 10_Validation/scan.mjs --simulated` as a negative control. Require a recognition assertion failure. Dependency or launch failures do not count.
4. Deploy only the sandbox dist directory when authorized. Run `DEMO_URL=https://barros-claimsforge.netlify.app node test.mjs` from the sandbox. Inspect errors, console warnings, response policy and requests. Reject uploads or injected application scripts. Compare the served assets with a clean build, accounting for host headers and documented comments.
5. Verify anonymous release downloads against the checksum file. Reconstruct the tagged tree independently and compare every inventory entry. Preserve prior tags. Record the application commit, artifacts, environment, failures and scope. Stop on drift or exposed material.

Never substitute a sample screenshot, simulated reader, successful page load or green build for an independent end-to-end order.
