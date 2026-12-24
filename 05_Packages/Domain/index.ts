import { tables, type DB } from "../../03_Contracts";
export function check(ok: unknown, why = "Invalid relationship"): asserts ok {
  if (!ok) throw Error(why);
}
export function validate(db: DB) {
  tables.parse(db);
  const ids = Object.values(db)
    .flat()
    .map((r) => r.id);
  check(new Set(ids).size === ids.length, "Duplicate ID");
  function ref<K extends keyof DB>(k: K, id: string): DB[K][number] {
    const v = db[k].find((x) => x.id === id);
    check(v);
    return v;
  }
  for (const rows of [
    db.Case,
    db.CustomerCorrespondence,
    db.SimulationScenario,
    db.TrainingSession,
  ])
    check(rows.length === 1, "One case per simulation");
  for (const msg of db.DepartmentMessage) ref("SalesOrder", msg.order);
  for (const p of db.PurchaseOrder) {
    ref("CustomerAccount", p.account);
    ref("Product", p.product);
  }
  for (const s of db.SalesOrder)
    check(ref("PurchaseOrder", s.po).account === s.account);
  for (const l of db.OrderLine) {
    ref("SalesOrder", l.order);
    ref("Product", l.product);
  }
  for (const b of db.ProductBatch) ref("Product", b.product);
  for (const i of db.InventoryRecord) {
    ref("ProductBatch", i.batch);
    check(i.reserved <= i.onHand);
  }
  for (const s of db.Shipment) {
    check(
      (s.shipped === null) === (s.dispatchRef === null) &&
        (s.delivered === null) === (s.deliveryRef === null),
      "Missing stage evidence",
    );
    check(
      ref("OrderLine", s.line).product === ref("ProductBatch", s.batch).product,
    );
  }
  for (const i of db.Invoice) ref("SalesOrder", i.order);
  for (const l of db.InvoiceLine)
    check(ref("Invoice", l.invoice).order === ref("OrderLine", l.line).order);
  for (const c of db.Case) {
    ref("CustomerCorrespondence", c.message);
    if (c.account)
      check(
        ref("CustomerAccount", c.account).email ===
          ref("CustomerCorrespondence", c.message).from,
      );
    if (c.order) check(ref("SalesOrder", c.order).account === c.account);
  }
  for (const r of [
    ...db.Claim,
    ...db.CaseIssue,
    ...db.TrainingSession,
    ...db.ExecutionReceipt,
  ])
    ref("Case", r.caseId);
  for (const r of db.ExecutionReceipt) {
    if (r.replacement) ref("ReplacementOrder", r.replacement);
    for (const e of r.evidence) check(ids.includes(e));
  }
  for (const r of db.CompetencyRecord) ref("TrainingSession", r.session);
  for (const r of db.ReturnOrder) ref("OrderLine", r.line);
  for (const r of db.RMA) ref("ReturnOrder", r.returnId);
  for (const r of db.CreditMemo) ref("Invoice", r.invoice);
  const keys = new Set();
  for (const r of db.ReplacementOrder) {
    check(
      ref("OrderLine", r.line).quantity >= r.quantity &&
        ref("Approval", r.approval).key === r.key &&
        !keys.has(r.key),
    );
    keys.add(r.key);
  }
}
