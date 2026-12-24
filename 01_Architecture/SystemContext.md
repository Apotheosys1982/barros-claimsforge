# Ownership and construction

Browser → loopback command endpoint → workflow state machine → deterministic rules → synthetic adapter. The workflow owns transitions. The adapter can create only synthetic no-charge replacements. The server validates a cloned session and replaces the checkpoint file before acknowledging the command. Global revision checks reject simultaneous stale changes. The browser holds a read model. Playback reads prior frames. A branch forks the current pre-proposal checkpoint into an independent universe. Each case has its own seed, synthetic clock and isolated transaction keys.

CustomerAccount 1 → many PurchaseOrders → many SalesOrders → many OrderLines. Each line refers to one Product. Product batches link inventory and confirmed packs. A sales order may have multiple invoices with lines referring back to order lines. The normalized model supports partial packs and split invoices. The resolver selects one unambiguous line per scenario. One inbound message per run leads to one Case with zero or more independently tracked issues. Claim quantities describe the report. Returns link to lines, RMAs to returns, credits to invoices and replacements to approvals. Case closure requires every issue resolved.

CRM owns identity and case state, Procurement the purchase order, ERP the sales line, Warehouse the packed count and free stock, Accounting the billed count and Quality the procedure. Client messages supply claims only. References plus a SHA-256 digest bind the proposed evidence versions to approval. A second lookup before write blocks changed evidence. Only the evaluator imports 08_ScenarioLibrary/truth.ts. The provider receives a minimized projection, cannot call a transaction tool and never evaluates its own answer.

Conventional code owns all arithmetic, policy and state. Specialized learned extraction is deferred. The text provider interface currently invokes only deterministic local responses. Model choice and adapters are source-level extension points. No remote inference or enterprise execution is available.


For v0.5.0 see [standalone document review and package ownership](../DOCUMENTS.md). Run the independent scan challenge before accepting an OCR change. Keep the older training fixtures labeled.
