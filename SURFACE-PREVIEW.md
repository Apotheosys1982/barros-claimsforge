# ClaimsForge · BARROS Surface preview

This is an isolated study based on ClaimsForge v0.5.1. RealtyForge provided the visual reference. The public release and the original standalone training interface remain available as before.

## Try the workflow

Open **Open ClaimsForge.command** on the Mac and visit http://127.0.0.1:4176 if the browser does not open. The launcher serves the retained build on loopback. Stop it with Control+C. For a fresh checkout run `npm ci --ignore-scripts`, `npm run build` and `npm start` inside `04_Apps/Sandbox`. No root install is required for the preview.

1. Open **Review order** for MAIL-02. Compare 10 units with 100 and the $2,250 difference. Choose **Check order** to create the first registry receipt. Inspect **Processing activity**.
2. Open **Ask assistant** and select **Explain the selected order**. Requests are matched to local read-only routines. No generative model runs.
3. Choose **Use verified values**. Try canceling the approval dialog before confirming once. Look in **History** and return to **Overview** to see the updated totals.
4. Choose **Upload document**. Use only synthetic or fully redacted orders. Drop a PDF or image, review OCR against the page and confirm the source before import. The first import replaces the samples. Reset or reload clears this tab. No private connections or actual fulfillment.
5. Try Command+K or Control+K for search. On mobile open the menu at top left. Switch themes in **Settings**.

## Review scope

The [Surface package](05_Packages/Surface/README.md) contains reusable tokens, controls and interaction contracts. The sandbox owns the port artwork, order views, calculations and assistant responses. The illustration was generated for this design. All records, controls and text are live components. The shared Documents component accepts optional layout and confirmation hooks. The default path retains the training interface. No runtime, authority, schema or Gateway changes were required.

This is a local presentation preview. The historical release receipt describes v0.5.1. The preview has separate test results. A physical phone, assistive technology, private Gateway operation, production security and cross-application compatibility have not been qualified.
