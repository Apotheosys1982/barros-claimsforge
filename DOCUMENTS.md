# Review environments

For the v0.5.1 public sandbox use the [independent build](RECOVERY.md). The v0.5.0 training and service contract below still applies to the controlled root application. The public demo keeps decisions in memory only.

# Authoritative workflow · 0.5.0

ClaimsForge owns the domain rule engine. 05_Packages/DocumentReader contains the domain-neutral PDF.js and Tesseract.js reader and build assets. It exposes scan(file, progress, signal) and returns page previews, OCR text and recognition confidence. No order schema or Gateway import is required. 05_Packages/OrderReview provides the intake UI, decision engine and independently maintained training-1 records. Access/claims.mjs exposes the authorized private worker. The private host supplies actor, grants and serialized persistence. The standalone API supplies a fixed local actor and file-backed transactions. The two installations have separate records.

## Evidence and review

Use synthetic data. Printed English, 15 MB, 20 pages, one line item per order. The original image and raw OCR stay in browser memory. Suggestions can be wrong. Inspect each page before saving reviewed source fields. The initial proposed entry is preserved before correction. The service records reviewed fields, actor, client-declared file digest and confidence when supplied. A digest is no proof of authenticity. Use the registry checks to distinguish entry disagreement from missing customer, product, price or existing-order conflicts. North Mill, AX-120 costs USD 12.50. At USD 12.49 matching input and source must remain on hold. PO-1540 already exists for that customer. Unknown prices require review. Quantity is checked against the reviewed source. Supplier authenticity and ordered quantity are not independently attested. External fulfillment is simulated.

EDI fixtures retain their own synthetic extraction and order journal. The Documents journal is separate. There is no global cross-journal duplicate guarantee. Inspect EDI evidence using document history. Use the target revision and snapshot for corrections and approvals. The stream revision orders receipts. Document imports check the collection revision and reviews check the item revision. On a conflict refresh the selected item and inspect its receipt. A Gateway sandbox never transfers records, credentials or drafts into a private workspace.

## Controlled recovery

Node 22.22.3 and npm 10. Obtain the owner-authorized CognitionForge rc.10 archive separately. Place vendor/barros-cooperative-runtime-0.1.0-rc.10.tgz with SHA-256 80d533007499c367922096d81ab5a9788cf3869e12efadbdb77c06506b56bfa2 before npm ci. Run npm run build (includes all 35 runtime file checks), npm test, npm run browser and node 10_Validation/scan.mjs. Test port 4174 must be free. Run npm start for local port 4173. Preserve the synthetic data directory separately before any change. The source distribution contains no customer installation. Package with npm pack from each browser package directory and compare extracted files, archive integrity and behavior at every consumer before promotion. See vendor notices and the generated notices.txt for third-party terms.

## Verification boundary

The image-only challenge creates an unpredictable order and quantity, tests an unreadable page, corrects a deliberately different proposed quantity and approves a training order. The --simulated negative control must fail specifically on recognition of the unseen order. No production, physical-device or unrestricted document accuracy claims.
