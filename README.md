# ClaimsForge

[![Release v0.6.0](docs/badges/version.svg)](https://github.com/Apotheosys1982/barros-claimsforge/releases/tag/v0.6.0)
[![Live sandbox](docs/badges/sandbox.svg)](https://barros-claimsforge.netlify.app/)
[![Browser OCR](docs/badges/ocr.svg)](ARCHITECTURE.md)
[![48 tests passed](docs/badges/tests.svg)](BLACKBOX.md)

**Review orders and resolve discrepancies in one workspace.** ClaimsForge lets a reviewer compare a purchase order with a proposed entry, check both against a separate training registry and trace each decision. The full training application also covers EDI exceptions and shortage investigations.

**[Try the live sandbox](https://barros-claimsforge.netlify.app/)** · [Sample purchase order](05_Packages/OrderReview/example.pdf) · [Mobile view](docs/screenshots/mobile.png) · [Release evidence](BLACKBOX.md)

![ClaimsForge showing a proposed order ten times larger than the source](docs/screenshots/desktop.png)

[Dark workstation](docs/screenshots/dark.png) · [Review activity](docs/screenshots/mismatch.png) · [Read-only assistant](docs/screenshots/assistant.png) · [Operator guide](WORKSPACE.md)

This is the first qualified consumer of [BARROS Surface v0.1.0](https://github.com/Apotheosys1982/barros-surface). Search with Command+K or Control+K. The overview shows visible discrepancies immediately. A registry result appears only when you check the order.

## Find the extra zero

1. Open **Review order** for **MAIL-02** and select **Check order**. The source says 10 units at $25. The proposed entry says 100, raising the total from $250 to $2,500. Approval stays unavailable.
2. Select **Use verified values**, then **Approve simulated order** and **Confirm approval**. Inspect the correction and approval in decision history.
3. Choose **Upload document**. Reset the examples if needed. Download **Sample scan** and drop the PDF into the reader, or try a fictional order of your own. Compare the page images with the suggested fields, correct the source, confirm your review and select **Add to sandbox**.
4. Try a different error. Enter North Mill, AX-120 at $12.49 on both sides. The registry expects $12.50, so even two matching entries stay on hold.

[See a fresh scan](docs/screenshots/scan.png) · [See the resulting decision history](docs/screenshots/approval.png)

## What runs in the browser

The public demo performs English OCR, field extraction, reconciliation and review locally. It accepts printed PDFs and JPEG or PNG images up to 15 MB and 20 pages, with one product per order. CSV and JSON imports allow 64 KB per file and up to ten orders per set.

Use synthetic or fully redacted files only. The first import replaces the examples. Reset or reload to clear the temporary review. The registry is fictional and approvals have no external effect. The site has no production connection, private login or ERP submission.

## Run the public edition locally

Use Node 22.22.3 and npm 10. Start inside the sandbox directory so the build uses its independent lockfile.

```sh
git clone --branch v0.6.0 https://github.com/Apotheosys1982/barros-claimsforge.git
cd barros-claimsforge/04_Apps/Sandbox
npm ci --ignore-scripts
npm run build
npm start
```

Open [127.0.0.1:4176](http://127.0.0.1:4176). Run `npm test` from another terminal in the same directory with Chrome installed. Stop the server with Ctrl+C.

The root training build requires a separately authorized CognitionForge archive. The public sandbox runs independently. See [installation and recovery](RECOVERY.md) and [training workflows](DOCUMENTS.md).

[Architecture](ARCHITECTURE.md) · [Changes](CHANGELOG.md) · [Agent instructions](AGENTS.md) · [Rights](LICENSE.md) · [Credits and notices](NOTICE.md)

## Public presentation

[Open ClaimsForge](https://barros-claimsforge.netlify.app/) · [Install identity and release notes](presentation/RELEASE.md)

[![Public preview for ClaimsForge](presentation/files/barros-card-1de16a71c0.jpg)](https://barros-claimsforge.netlify.app/)
