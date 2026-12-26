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

# ClaimsForge 0.5.1 · 26 December 2026

Published a dedicated browser sandbox with separate dependencies, temporary order review and a practice registry. Added independent OCR-to-approval checks, desktop and mobile captures, release verification and recovery instructions. Retained the existing training and Gateway code.

# ClaimsForge 0.5.0 · Document review

Open **+ → Scan documents** to read a printed English order in a PDF, JPEG or PNG. Review each page and correct uncertain values. Compare the proposed entry with the reviewed source and the training registry before separate approval. Try the included two-page sample or a new redacted test document.

The isolated application and Gateway use the same reader and reconciliation packages. Changes to one EDI review no longer replace another document’s review. Shared writes check record revisions. The standalone installation remains single-operator. All approvals affect synthetic records only.

# 0.1.0
Initial synthetic shortage investigation prototype.

# 0.2.0
Separated packing, dispatch, delivery and receipt. Added four scenarios, approval checks, fault tests, independent reconstruction receipts and a separate local classifier experiment.

# 0.3.0 · Local order intake
Added verified CognitionForge runtime integration, purchase order checks, review and approval, duplicate prevention across channels, local order receipts and the Credit Return Authorization label. Prior release archives remain unchanged.

# 0.4.0 · Operator workspace
Refined the Minimal Operator Shell with a local vector illustration, responsive typography, direct intake shortcut, document lookup, searchable history and help. Added an explicit held-order comparison, readable receipt summary and claim reconciliation view. The existing execution engine, approval gates, local storage format and synthetic documents remain unchanged. Added browser coverage for all order examples, history search and mobile WebKit layouts.
