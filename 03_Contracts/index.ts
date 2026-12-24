import { z } from "zod";
const id = z.string().trim().min(1).max(200),
  count = z.int().nonnegative(),
  qty = z.int().positive();
export const lifecycle = [
  "RECEIVED",
  "IDENTIFIED",
  "CLASSIFIED",
  "INVESTIGATING",
  "EVIDENCE_VALIDATED",
  "ACTION_PROPOSED",
  "APPROVAL_PENDING",
  "APPROVED",
  "EXECUTING",
  "VERIFYING",
  "RESOLVED",
  "CLOSED",
  "INFORMATION_REQUIRED",
  "ESCALATED",
  "POLICY_CONFLICT",
  "AUTHORIZATION_DENIED",
  "EXECUTION_FAILED",
  "RECOVERY_PENDING",
  "VERIFICATION_FAILED",
] as const;
export type State = (typeof lifecycle)[number];
const base = {
  id,
  owner: id,
  source: id,
  version: qty,
  updated: z.iso.datetime(),
  status: id,
};
function row<T extends z.ZodRawShape>(fields: T) {
  return z.array(
    z.strictObject({ ...base, ...fields } as Omit<typeof base, keyof T> & T),
  );
}
export const action = z.strictObject({
  id,
  correlation: id,
  workflow: id,
  caseId: id,
  type: z.literal("replace"),
  system: z.literal("mock-warehouse"),
  target: id,
  parameters: z.strictObject({ quantity: qty, chargeCents: z.literal(0) }),
  snapshot: z.string().regex(/^[a-f0-9]{64}$/),
  evidence: z.array(id).min(6),
  procedure: id,
  uncertainties: z.array(id).max(0),
  resolution: id,
  approval: z.literal("operator"),
  key: id,
  transition: z.literal("APPROVED → EXECUTING"),
  verify: z.array(id).min(1),
});
export type Action = z.infer<typeof action>;
export const tables = z.strictObject({
  CustomerAccount: row({ name: id, email: z.email() }),
  CustomerCorrespondence: row({
    from: z.email(),
    text: id,
    attachment: id.optional(),
  }),
  PurchaseOrder: row({ account: id, product: id, quantity: qty }),
  SalesOrder: row({ po: id, account: id }),
  OrderLine: row({ order: id, product: id, quantity: qty, unitCents: qty }),
  Product: row({ name: id }),
  ProductBatch: row({ product: id }),
  InventoryRecord: row({
    batch: id,
    onHand: count,
    reserved: count,
    backorder: count,
  }),
  Shipment: row({
    line: id,
    batch: id,
    packed: count,
    shipped: count.nullable(),
    delivered: count.nullable(),
    dispatchRef: id.nullable(),
    deliveryRef: id.nullable(),
    verified: z.boolean(),
  }),
  Invoice: row({ order: id, totalCents: count }),
  InvoiceLine: row({ invoice: id, line: id, quantity: qty }),
  DepartmentMessage: row({ order: id, text: id }),
  Claim: row({ caseId: id, received: count }),
  Case: row({
    message: id,
    account: id.optional(),
    order: id.optional(),
    status: z.enum(lifecycle),
  }),
  CaseIssue: row({
    caseId: id,
    kind: z.enum(["quantity", "billing", "missing shipment"]),
  }),
  ReturnOrder: row({ line: id, quantity: qty }),
  RMA: row({ returnId: id }),
  ReplacementOrder: row({
    line: id,
    quantity: qty,
    key: id,
    approval: id,
    chargeCents: z.literal(0),
  }),
  CreditMemo: row({ invoice: id, cents: qty }),
  Procedure: row({ rule: id, authority: z.literal("operator") }),
  Approval: row({
    action: id,
    key: id,
    snapshot: id,
    by: z.literal("operator"),
  }),
  SimulationScenario: row({ seed: count, number: z.int().min(1).max(15) }),
  TrainingSession: row({
    caseId: id,
    mode: id,
    errors: count,
    attempts: count,
  }),
  CompetencyRecord: row({ session: id, score: count }),
  ExecutionReceipt: row({
    caseId: id,
    events: z.array(id),
    replacement: id.optional(),
    verified: z.boolean(),
    action: id.optional(),
    evidence: z.array(id),
  }),
});
export type DB = z.infer<typeof tables>;
export type Entity<K extends keyof DB> = DB[K][number];
export const command = z.strictObject({
  op: z.enum([
    "new",
    "step",
    "approve",
    "inject",
    "recover",
    "deny",
    "answer",
    "ask",
    "stress",
    "branch",
    "reset",
    "select",
  ]),
  revision: z.int().nonnegative(),
  scenario: z.int().min(1).max(15).optional(),
  seed: count.max(999999).optional(),
  mode: z
    .enum([
      "Demonstration",
      "Guided training",
      "Independent practice",
      "Assessment",
      "Stress test",
    ])
    .optional(),
  hard: z.boolean().optional(),
  value: z.string().max(400).optional(),
  size: qty.max(200).optional(),
});
