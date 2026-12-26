# ClaimsForge 0.5.1 · 26 December 2026

[Machine-readable results and asset digests](BLACKBOX.json) · [Browser experiment](04_Apps/Sandbox/test.mjs)

The release uses application commit `8b7c5bd877a47fb56fc47bafe7458c5d9a45a78f`. The final tag adds documentation and captures. The release inventory binds every tracked file to the tagged commit.

| Experiment | Observed result |
| --- | --- |
| Baseline recovery | All 105 prior source files agreed with the v0.5.0 distribution and preserved checkout. The bundle recovered the original commit. |
| Controlled training build | 35 runtime files matched. All 48 Node tests passed. The browser suite exercised ten document paths, history, correction, duplicate handling and responsive controls. |
| Training scan | A new image-only order 690250 yielded 83 units. The static reader substitution failed specifically on the unseen order. |
| Public sandbox | Local and deployed runs used independently generated image-only PDFs with a blank second page. The live run recovered 491373 and 58 units. Approval was unavailable for a proposed 580. Correction enabled a separate local approval. |
| Negative checks | Unconfirmed import stayed disabled. CSV duplicate and wrong-price cases were held. The blank page triggered a warning. |
| Responsive review | Chrome desktop 1440 × 1000 and mobile layout 390 × 844. The mobile flow processed the two-page example through approval. |
| Delivery | A separate checkout reproduced the build. All 14 served files matched after stripping the hosting comment from HTML. The host consumes _headers separately. No API, package manifest, Git config or controlled archive was served at the tested paths. |

The first live pass exposed a hosting toolbar conflicting with the content policy. Disabling the toolbar and repeating the workflow yielded zero captured console warnings or errors. The final browser trace contained 40 same-origin HTTP GETs and no document POST. The independent checks cover the observed flows only. No physical phone, live ERP or private Gateway deployment was qualified in this release.

# ClaimsForge 0.5.0 · 24 December 2026

Mac, Node 22.22.3, Chrome. All 48 Node tests passed including six new registry cases. Existing browser exercises passed for the 10 fixture paths, operator controls, history and desktop/mobile layouts. The scan challenge read a random order and quantity in an image-only PDF. A blank page triggered uncertainty. A changed proposal was held until corrected and separately approved. Substituting a static recognizer failed on the unseen order. No raw scan appeared in the observed request bodies.

The private Gateway checks used isolated virtual credentials, separate EDI and intake reviews, stale writes, scoped denial, attribution, restart and recovery. Public sandbox results do not qualify private operations. See [Gateway acceptance evidence](https://github.com/Apotheosys1982/barros-remote-gateway/blob/v0.1.0-rc.2/BLACKBOX.md). No claim of live ERP access, general OCR accuracy or physical device qualification.
