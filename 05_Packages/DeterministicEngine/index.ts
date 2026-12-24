import { createHash } from "node:crypto";
import { action, type DB } from "../../03_Contracts";
import { records } from "../Integrations";
export function reconcile(d: DB) {
  const { line, po, billing, invoices, packs, stock } = records(d);
  const sum = (rows: { quantity: number }[]) =>
    rows.reduce((a, b) => a + b.quantity, 0);
  const known = (field: "shipped" | "delivered") =>
    packs.length && packs.every((p) => p[field] !== null)
      ? packs.reduce((n, p) => n + p[field]!, 0)
      : null;
  const shipped = known("shipped"),
    delivered = known("delivered"),
    received = d.Claim[0]?.received,
    packed = packs.reduce((n, p) => n + p.packed, 0),
    ordered = line.quantity,
    invoiced = sum(billing),
    gap = ordered - packed;
  const available = stock.reduce((v, s) => v + s.onHand - s.reserved, 0);
  const valid =
    [po, line, ...billing, ...invoices, ...stock].every(
      (row) => row.status === "active",
    ) &&
    po.quantity === ordered &&
    po.product === line.product &&
    ordered === invoiced &&
    invoices.every(
      (i) =>
        i.totalCents ===
        sum(billing.filter((l) => l.invoice === i.id)) * line.unitCents,
    ) &&
    packs.length > 0 &&
    packs.every((p) => p.verified && p.status === "confirmed") &&
    packed === received &&
    d.Claim.length === 1 &&
    Number(d.CustomerCorrespondence[0].text.match(/received (\d+)/)?.[1]) ===
      received &&
    (shipped === null || shipped === packed) &&
    (delivered === null || delivered === received) &&
    packs.every(
      (p) =>
        (p.shipped === null || p.shipped === p.packed) &&
        (p.delivered === null || p.delivered === p.packed),
    ) &&
    gap > 0;
  return {
    ordered,
    invoiced,
    packed,
    shipped,
    delivered,
    received,
    gap,
    available,
    valid,
  };
}
export function propose(d: DB, run: string) {
  const { refs, line } = records(d),
    { valid, available, gap } = reconcile(d),
    caseId = d.Case[0].id;
  if (
    !valid ||
    d.Procedure.length !== 1 ||
    available < gap ||
    d.Procedure[0]?.id !== "SOP-17" ||
    d.Procedure[0].status !== "active" ||
    d.ReplacementOrder.some((r) => r.line === line.id) ||
    d.CustomerCorrespondence[0].text.includes("Issue a credit")
  )
    throw Error("Unsupported proposal");
  const evidence = Object.values(d)
    .flat()
    .filter((v) => refs.includes(v.id));
  const snapshot = createHash("sha256")
    .update(JSON.stringify(evidence))
    .digest("hex");
  return action.parse({
    snapshot,
    id: "ACT-" + run,
    correlation: run,
    workflow: "shortage-v1",
    caseId,
    type: "replace",
    system: "mock-warehouse",
    target: line.id,
    parameters: { quantity: gap, chargeCents: 0 },
    evidence: refs,
    procedure: d.Procedure[0].id,
    uncertainties: [],
    resolution: "No-charge replacement",
    approval: d.Procedure[0].authority,
    key: "replace/" + line.id,
    transition: "APPROVED → EXECUTING",
    verify: ["quantity", "approval", "unique line", "draft"],
  });
}
