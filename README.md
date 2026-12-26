> **Local Surface preview** · [Launch instructions and review scope](SURFACE-PREVIEW.md). The public links and release evidence below describe the unchanged v0.5.1 release.

# ClaimsForge

[![Release v0.5.1](docs/badges/version.svg)](https://github.com/Apotheosys1982/barros-claimsforge/releases/tag/v0.5.1)
[![Live sandbox](docs/badges/sandbox.svg)](https://barros-claimsforge.netlify.app/)
[![Browser OCR](docs/badges/ocr.svg)](ARCHITECTURE.md)
[![48 tests passed](docs/badges/tests.svg)](BLACKBOX.md)

**Catch order errors before approval.** ClaimsForge lets a reviewer compare a purchase order with a proposed entry, check both against a separate training registry and trace each decision. The full training application also covers EDI exceptions and shortage investigations.

**[Try the live sandbox](https://barros-claimsforge.netlify.app/)** · [Sample purchase order](05_Packages/OrderReview/example.pdf) · [Mobile view](docs/screenshots/mobile.png) · [Release evidence](BLACKBOX.md)

![ClaimsForge showing a proposed order ten times larger than the source](docs/screenshots/desktop.png)

## Find the extra zero

1. Start with **MAIL-02** and select **Check order**. The source says 10 units at $25. The proposed entry says 100, raising the total from $250 to $2,500. Approval stays unavailable.
2. Select **Use verified values**, then **Approve simulated order**. Inspect the correction and approval in decision history.
3. Select **Reset sandbox**. Download **Sample scan** and drop the PDF into the reader, or try a fictional order of your own. Compare the page images with the suggested fields, correct the source, confirm your review and select **Add to sandbox**.
4. Try a different error. Enter North Mill, AX-120 at $12.49 on both sides. The registry expects $12.50, so even two matching entries stay on hold.

[See a fresh scan](docs/screenshots/scan.png) · [See the resulting decision history](docs/screenshots/approval.png)

## What runs in the browser

The public demo performs English OCR, field extraction, reconciliation and review locally. It accepts printed PDFs and JPEG or PNG images up to 15 MB and 20 pages, with one product per order. CSV and JSON imports allow 64 KB per file and up to ten orders per set.

Use synthetic or fully redacted files only. The first import replaces the examples. Reset or reload to clear the temporary review. The registry is fictional and approvals have no external effect. The site has no production connection, private login or ERP submission.

## Run the public edition locally

Use Node 22.22.3 and npm 10. Start inside the sandbox directory so the build uses its independent lockfile.

```sh
git clone --branch v0.5.1 https://github.com/Apotheosys1982/barros-claimsforge.git
cd barros-claimsforge/04_Apps/Sandbox
npm ci --ignore-scripts
npm run build
npm start
```

Open [127.0.0.1:4176](http://127.0.0.1:4176). Run `npm test` from another terminal in the same directory with Chrome installed. Stop the server with Ctrl+C.

The root training build requires a separately authorized CognitionForge archive. The public sandbox runs independently. See [installation and recovery](RECOVERY.md) and [training workflows](DOCUMENTS.md).

[Architecture](ARCHITECTURE.md) · [Changes](CHANGELOG.md) · [Agent instructions](AGENTS.md) · [Rights](LICENSE.md) · [Credits and notices](NOTICE.md)
