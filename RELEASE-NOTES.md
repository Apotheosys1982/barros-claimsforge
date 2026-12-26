## What’s new in ClaimsForge v0.6.0

- [Open the new operations overview](https://barros-claimsforge.netlify.app/) to see open orders, exceptions and approval counts.
- Search by customer, order or product with Command+K or Control+K. Select **Review order** to understand the $2,250 difference in MAIL-02.
- Use **Upload document** for in-browser OCR and field review. Return to a draft after inspecting another order.
- Open **Ask assistant** to explain the selected record. The read-only assistant cannot approve or correct orders.
- Inspect actual registry checks, cancel or confirm simulated approval, review decision history and switch to dark mode in Settings.

### Verification and limits

This is the first application using [BARROS Surface v0.1.0](https://github.com/Apotheosys1982/barros-surface/releases/tag/v0.1.0). The full local training application still needs the separately authorized CognitionForge archive. The browser sandbox has its own lockfile. Use fictional or redacted documents only. Reload clears the temporary workspace. No ERP or private records are connected.

All 48 original tests passed. Browser tests cover fresh image-only PDF recognition, mismatch holds, correction, separate confirmation, draft continuity and eight viewport widths. Physical iPhone, screen-reader and private Gateway acceptance were not exercised in this release.

[Verification](https://github.com/Apotheosys1982/barros-claimsforge/blob/v0.6.0/BLACKBOX.md) · [Recovery](https://github.com/Apotheosys1982/barros-claimsforge/blob/v0.6.0/RECOVERY.md) · [Credits](https://github.com/Apotheosys1982/barros-claimsforge/blob/v0.6.0/NOTICE.md)

Download the named source tarball, Git bundle, source-inventory.json and SHA256SUMS. Run `shasum -a 256 -c SHA256SUMS` with all files together.
