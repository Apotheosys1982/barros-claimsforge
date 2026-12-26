# Credits and dependency notices

ClaimsForge is a BARROS application by John P. Barros III. The [sandbox lockfile](04_Apps/Sandbox/package-lock.json) and [training lockfile](package-lock.json) identify the separate dependency sets. Retain the upstream license files.

- React, React DOM, Scheduler and Papa Parse carry MIT terms. Lucide includes ISC and MIT notices.
- PDF.js, Tesseract.js and its core use Apache 2.0. The reader prepends a language initialization adapter to the worker. English recognition data comes from Tesseract tessdata via @tesseract.js-data/eng. The npm wrapper declares MIT and the trained data carries Apache 2.0 terms.
- Inter and Source Serif 4 use the SIL Open Font License. The training build also uses Playfair Display.
- esbuild builds the sandbox. Playwright drives installed Chrome for verification.
- [ShieldCN](https://shieldcn.dev/docs) generated the [release badges](docs/badges/sources.txt). Logos and names belong to their respective owners.

The build emits [third-party notices](https://barros-claimsforge.netlify.app/notices.txt) alongside browser assets. The full training build requires a separately obtained CognitionForge package. Its [license](vendor/CognitionForge-LICENSE.txt) and [notice](vendor/CognitionForge-NOTICE.md) remain in the repository. The package itself is excluded.

The workspace includes a verified snapshot of [BARROS Surface](05_Packages/Surface/README.md) under its [evaluation terms](05_Packages/Surface/LICENSE). The decorative shipping-port illustration was generated for ClaimsForge. No RealtyForge source or private records are bundled.
