## What’s new in ClaimsForge v0.5.1

- [Open the dedicated ClaimsForge demo](https://barros-claimsforge.netlify.app/) without signing in. The first order shows how an extra zero changes $250 into $2,500.
- Try **Check order**, **Use verified values** and **Approve simulated order** to see the decision history.
- Download **Sample scan** or drop in a fictional PDF, JPEG or PNG. Read each page, correct uncertain fields and test the customer, product, price and duplicate checks.
- Build the browser demo independently using its own lockfile. The full training application still requires the separately authorized CognitionForge package.

Use synthetic or fully redacted data. English OCR supports printed orders with one line item, up to 20 pages and 15 MB. Reset or reload clears the tab. Approval has no live ERP effect.

### Verification and recovery

The public entry uses the existing ClaimsForge reader and review engine. The private Gateway adapter is unchanged. All 48 local tests passed. A fresh image-only order passed through recognition, a mismatch hold, correction and approval on the deployed site. Mobile verification used a browser viewport. Physical devices and production transactions remain outside this release.

Download the named tarball or Git bundle, source-inventory.json and SHA256SUMS. With all four files together run `shasum -a 256 -c SHA256SUMS`.

[Recovery](https://github.com/Apotheosys1982/barros-claimsforge/blob/v0.5.1/RECOVERY.md) · [BLACKBOX](https://github.com/Apotheosys1982/barros-claimsforge/blob/v0.5.1/BLACKBOX.md) · [Licenses and credits](https://github.com/Apotheosys1982/barros-claimsforge/blob/v0.5.1/NOTICE.md)
