import type { Run } from "../Workflows";
export function guidance(r: Run) {
  const state = r.db.Case[0].status;
  switch (state) {
    case "RECEIVED":
      return "You are the claims investigator. Match the sender and both order references before using transaction records.";
    case "IDENTIFIED":
      return "Read the customer message. Separate shipping and billing concerns into individual issues.";
    case "CLASSIFIED":
      return "Retrieve the purchase order, sales line, invoice and packing confirmation.";
    case "INVESTIGATING":
      return "Compare ordered and billed units, then check the warehouse count against the reported delivery.";
    case "EVIDENCE_VALIDATED":
      return "Subtract packed units from ordered units. Check free stock and the replacement procedure before proposing a remedy.";
    case "ACTION_PROPOSED":
      return "Validate the evidence references and confirm the proposed quantity.";
    case "APPROVAL_PENDING":
      return "As the simulated reviewer, inspect the proposal and decide whether to authorize it.";
    case "EXECUTION_FAILED":
    case "RECOVERY_PENDING":
      return "Look for an existing replacement by idempotency key before retrying.";
    default:
      return r.events.at(-1)!.split(" · ").slice(1).join(" · ");
  }
}
