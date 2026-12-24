# Operator guide

Choose Run a simulation → Start. The default CF-DEMO-001 stops at approval. Inspect Invoice, Invoice Line and Shipment under Review evidence. Compare ten ordered and billed to seven packed. Approve simulation to create one synthetic order for three units. The local draft is never sent. Inspect Execution receipt or Replay session. Declining produces a different outcome from the expected demo. A verified exception means the safe hold was correct, not that the customer's dispute is resolved.

Open the Simulation menu to choose another scenario, seed, speed or mode. Use the toolbar to pause, resume, advance, reset or stop. Stop retains the checkpoint under Case history. Use + before proposing to branch or inject a timeout. CF-DEMO-007 pauses again after the write. Resume from checkpoint to verify it. CF-DEMO-008 leaves billing unresolved.

Open Settings or enter “help” to review supported commands. Search Case history by scenario name, scenario code, case ID, receipt, training mode or status. Select a result to reopen it.

Try “Investigate scenario 7”, “Train me” or “Review cases” from home. In a session try “records”, “trace”, “Which policy applies?” or “How many packed?”. Keywords route to fixed synthetic examples. Guided training explains steps. Practice offers optional help. Assessment disables coaching and records one response. A verified exercise starts at 100 and deducts 25 per wrong answer. Cases without a quantity question are incomplete for scoring. Stress test runs 1–200 cases sequentially with scripted decisions.

Version 0.2 distinguishes packing from dispatch, proof of delivery and customer-reported receipt. Unknown means no evidence at that stage. Scenarios 12 and 13 demonstrate conflicting dispatch and delivery facts. Scenario 14 hands an invoice-only dispute to Accounting. Scenario 15 varies the short pack by seed. Every approval affects simulation only.

## Purchase order intake

Choose Purchase order intake below the instruction field or from the + menu. Entering “Verify MAIL-02” selects that example without running a check. An unknown document ID requires manual selection. It is also available under Investigate a claim. Pick a document and select Check order.

- MAIL-02 compares 100 extracted units with 10 on the original. Inspect the source, use verified PO values, then approve the simulated order. A correction alone never submits it.
- EDI-01 and MAIL-05 represent one PO through two channels. Approve either and inspect the other. Confirm the existing sales order link and route the duplicate for review.
- EDI-04 is already on file. EDI-10 changes that order's terms. MAIL-06 lacks a trusted original. EDI-07 has a malformed quantity. EDI-08 shows why a structured order takes precedence over OCR.
- Open activity to review historical evidence snapshots and receipts. Check the simulated ERP for submitted quantities. The order ledger is .synthetic-v2/orders.json. To repeat from scratch, stop the app and move that file to a backup location before restarting. Claims and case histories remain separate.


For v0.5.0 see [standalone document review and package ownership](../DOCUMENTS.md). Run the independent scan challenge before accepting an OCR change. Keep the older training fixtures labeled.
