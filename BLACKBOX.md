# ClaimsForge v0.6.0 · Verification

**December 26, 2026** · [Live evaluation](https://barros-claimsforge.netlify.app/) · [Results and served hashes](BLACKBOX.json) · [Recovery](RECOVERY.md)

Chrome exercised the public deployment and a local build. Layout checks covered 320, 360, 390, 650, 768, 1024, 1081 and 1440 CSS pixels. Capture checks wait for the briefing artwork to decode. Physical iPhone and screen-reader acceptance remain open.

All 48 existing tests passed without skips. The controlled training build and browser tests passed, including ten EDI paths. The independent scan challenge rejected simulated recognition. Existing Gateway integration was retained. Private Gateway operation was outside this run.

The live browser supplied a fresh raster PDF for order **933715**, quantity **46**. Both values matched. The test also checked blank-page handling, review before intake, a blocked discrepancy, correction, cancellation, explicit approval, duplicate and price holds, retained draft, mobile review and assistant denial. The assistant has read access only. Approval creates a synthetic local result.

An initial live attempt exceeded 75 seconds during cold English OCR loading. Separate download probes returned partial responses. Larger files were checked using reassembled HTTP byte ranges. The successful browser run took 121237 ms from file selection to recognition. Public tests allow six minutes for network transfer and OCR. Local tests retain 75 seconds. A slow or interrupted transfer can delay first use.

## Reconstruction

From 04_Apps/Sandbox, use `npm ci --ignore-scripts` and `npm run build`. With Chrome installed, run `DEMO_URL=https://barros-claimsforge.netlify.app npm test`. Tests use fictional records. Clean local checkouts reused the npm cache. A cold installation requires registry access.

Compared all 13 served files to the build after removing the Netlify hosting comment from HTML. Checked response policy separately and required 404 for five restricted paths. Release assets carry the final source identity. The runtime checkpoint in the receipt predates test capture and documentation updates.
