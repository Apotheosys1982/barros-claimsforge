import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { orderService } from "../04_Apps/API/orders";
import { inbound } from "../07_SyntheticEnterprise/inbound";
import {
  initial,
  investigate,
  parse850,
  transition,
  type Ledger,
} from "../05_Packages/Workflows/OrderIngestionAndVerification";
const inspect = (document: string, state = initial()) =>
  transition(state, { op: "inspect", revision: state.revision, document });
const command = (l: Ledger, op = "approve") => ({
  op,
  revision: l.revision,
  document: l.review!.document.id,
  snapshot: l.review!.snapshot,
});
test("verified structured input takes precedence over conflicting OCR", async () => {
  const l = await inspect("EDI-08");
  assert.deepEqual(l.review?.candidate, {
    account: "AC-22",
    po: "PO-4108",
    product: "SKU-14",
    quantity: 10,
    unitCents: 2450,
  });
  assert.equal(l.review?.ignoredOcr, true);
  assert.equal(l.review?.boundary.state, "verified");
  assert.equal(l.review?.trace.calls, 0);
  assert.deepEqual(l.review?.trace.waves, [
    ["source"],
    ["customer", "catalog", "extraction"],
    ["duplicate"],
  ]);
  assert.equal(l.orders.length, 1);
  const r = await transition(l, command(l));
  assert.equal(r.orders.length, 2);
  assert.equal(r.orders[1].line.quantity, 10);
  assert.equal(r.evidence[r.receipts[1].snapshot].authority?.po, "PO-4108");
});
for (const id of ["MAIL-02", "MAIL-03"])
  test(id + " requires a correction and a fresh approval", async () => {
    const l = await inspect(id);
    assert.equal(l.review?.correctable, true);
    await assert.rejects(transition(l, command(l)));
    const next = await transition(l, command(l, "correct"));
    assert.deepEqual(next.review?.candidate, next.review?.authority);
    assert.equal(next.orders.length, 1);
    await assert.rejects(
      transition(next, { ...command(l), revision: next.revision }),
    );
    assert.equal((await transition(next, command(next))).orders.length, 2);
  });
for (const id of ["EDI-04", "MAIL-06", "EDI-07", "EDI-09", "EDI-10"])
  test(id + " blocks approval and routes to review", async () => {
    const l = await inspect(id);
    await assert.rejects(transition(l, command(l)));
    await assert.rejects(transition(l, command(l, "correct")));
    const hold = await transition(l, command(l, "escalate"));
    assert.equal(hold.receipts.at(-1)?.result, "escalated");
    assert.equal(hold.orders.length, 1);
    assert.ok(hold.review?.issues.length);
  });
test("no raw fields, automatic approval or stale commands", async () => {
  const l = await inspect("EDI-01");
  await assert.rejects(transition(l, { ...command(l), quantity: 23 }));
  await assert.rejects(transition(l, command(l), "model"));
  await assert.rejects(
    transition(l, { ...command(l), snapshot: "0".repeat(64) }),
  );
  await assert.rejects(transition(l, { ...command(l), revision: 0 }));
  await assert.rejects(transition(l, { ...command(l), document: "MAIL-05" }));
});
test("same PO through another channel plus restart and concurrent submissions", async () => {
  const dir = mkdtempSync(tmpdir() + "/orders-");
  try {
    const service = orderService(dir, false);
    const l = await service.apply({
      op: "inspect",
      revision: 0,
      document: "EDI-01",
    });
    const responses = await Promise.allSettled(
      Array.from({ length: 12 }, () => service.apply(command(l))),
    );
    assert.equal(responses.filter((r) => r.status === "fulfilled").length, 1);
    const restored = orderService(dir, false);
    const next = await restored.apply({
      op: "inspect",
      revision: 2,
      document: "MAIL-05",
    });
    assert.equal(next.review?.existingOrder, "SO-7001");
    await assert.rejects(restored.apply(command(next)));
    assert.equal(restored.view().orders.length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("bad envelopes, unsupported quantities and additional lines fail closed", async () => {
  const raw = inbound[0].edi!;
  for (const bad of [
    raw + raw,
    raw.replace("5*0001", "5*0099"),
    raw.replace("10*EA", "0*EA"),
    raw.replace("10*EA", "1e2*EA"),
    raw.replace("SE*", "PO1*2~SE*"),
  ])
    assert.equal(parse850(bad), null);
  for (const edi of [
    raw.replace("24.50", "25.00"),
    raw.replace("SKU-14", "SKU-99"),
  ])
    assert.equal(
      (await investigate({ ...inbound[0], edi }, [])).eligible,
      false,
    );
});
