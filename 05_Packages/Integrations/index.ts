import type { DB, Action } from "../../03_Contracts";
import { check } from "../Domain";
import { stamp } from "../../07_SyntheticEnterprise";
export function records(d: DB) {
  const c = d.Case[0],
    order = d.SalesOrder.find(
      (o) => o.id === c.order && o.account === c.account,
    );
  check(order, "Unassociated order");
  const lines = d.OrderLine.filter((l) => l.order === order.id);
  check(lines.length === 1, "Ambiguous line");
  const line = lines[0],
    po = d.PurchaseOrder.find((p) => p.id === order.po)!;
  const invoices = d.Invoice.filter((i) => i.order === order.id),
    billing = d.InvoiceLine.filter((l) => l.line === line.id),
    packs = d.Shipment.filter((s) => s.line === line.id);
  const stock = d.InventoryRecord.filter((i) =>
    d.ProductBatch.some((b) => b.id === i.batch && b.product === line.product),
  );
  return {
    order,
    line,
    po,
    invoices,
    billing,
    packs,
    stock,
    refs: [
      c.message,
      c.account!,
      po.id,
      order.id,
      line.id,
      ...[
        ...invoices,
        ...billing,
        ...packs,
        ...stock,
        ...d.Claim,
        ...d.Procedure,
        ...d.DepartmentMessage,
        ...d.Product,
        ...d.ProductBatch,
      ].map((r) => r.id),
    ],
  };
}
export function commitReplacement(d: DB, a: Action, tick: number) {
  const permit = d.Approval.find(
    (p) =>
      p.key === a.key &&
      p.action === a.id &&
      p.snapshot === a.snapshot &&
      p.by === "operator" &&
      p.status === "approved",
  );
  check(
    d.Case[0].status === "EXECUTING" &&
      permit &&
      !d.ReplacementOrder.some((r) => r.line === a.target || r.key === a.key),
    "Denied or duplicate",
  );
  d.ReplacementOrder.push({
    ...stamp("RP-" + a.caseId, "ERP", "created", tick),
    line: a.target,
    key: a.key,
    quantity: a.parameters.quantity,
    approval: permit.id,
    chargeCents: 0,
  });
}
