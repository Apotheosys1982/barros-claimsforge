import { test } from "node:test";
import assert from "node:assert/strict";
import { batch, decide, reconcile } from "../05_Packages/OrderReview/orders.js";
const order = {
  customer: "North Mill",
  sku: "AX-120",
  order: "T-3521",
  unitPrice: "12.50",
  quantity: 16,
};
for (const [change, reason, state] of [
  [{ customer: "New buyer" }, "customer", "Unknown"],
  [{ sku: "NEW" }, "product", "Unknown"],
  [{ sku: "XM-4" }, "price", "Unavailable"],
  [{ unitPrice: "12.49" }, "price", "Conflict"],
  [{ order: "PO-1540" }, "existing", "Duplicate"],
]) {
  test("Independent " + reason + " " + state, () => {
    const [row] = batch([{ ...order, ...change }]);
    const result = decide(row, "check", "test");
    assert.equal(result.validation.checks[reason], state);
    assert.throws(() =>
      decide({ ...result, state: "Ready" }, "approve", "test"),
    );
  });
}
test("Account name and ID resolve to one customer", () => {
  const [one, two] = batch([order, { ...order, customer: "NM-1" }]);
  assert.equal(reconcile(one).passed, true);
  assert.equal(reconcile(two).duplicate, true);
});
