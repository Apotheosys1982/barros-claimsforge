# ClaimsForge architecture and capabilities

The same review code supports three environments. Each environment owns its own records.

| Component | Input and responsibility | Limits |
| --- | --- | --- |
| [DocumentReader](05_Packages/DocumentReader) | PDF.js renders pages. Tesseract.js runs English OCR in a worker using local WebAssembly and language assets. The reader returns previews, text and confidence. | Confidence is an estimate. A blank page still needs review. |
| [OrderReview](05_Packages/OrderReview) | Converts suggestions into editable fields. Records the reviewed source separately from the proposed entry. Checks customer, product, contract price and existing orders against [training-1](05_Packages/OrderReview/registries.json). | Quantity comes from the reviewer’s source. Document authenticity remains outside the check. |
| [Public sandbox](04_Apps/Sandbox/main.jsx) | Routes review operations directly to the ClaimsForge intake engine. A tab holds the example data, imported orders and local decisions. | No server API, durable journal, model service or private credentials. The reviewer identity is fictional. |
| [Training application](04_Apps/Web) and [local service](04_Apps/API) | Add local persistence, EDI, claim investigation and operator training with the separately licensed runtime. | Single operator. EDI and document journals have separate duplicate checks. |
| [Private adapter](05_Packages/Access/claims.mjs) | Remote Gateway supplies the authenticated actor, grants and persistence. ClaimsForge applies the order rules. | Existing contract retained. No public sandbox connection or transfer. |

The reviewer confirms the source before import. An entry mismatch requires correction. A registry conflict can block an otherwise matching entry. A ready record still requires separate approval. The history captures the outcome, including corrections. External fulfillment is simulated everywhere in this evaluation.

## Publication boundary

The [builder](04_Apps/Sandbox/build.mjs) bundles the review UI and engine under a locked dependency set, checks the module inputs and copies reader assets, notices and a fictional sample. Only its generated `dist` directory goes to Netlify. The [response policy](04_Apps/Sandbox/_headers) limits browser connections and prevents form submission. No private service or controlled runtime archive is part of the build.
