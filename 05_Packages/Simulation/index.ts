import { create, advance, type Run } from "../Workflows";
export function simulate(r: Run) {
  for (let i = 0; i < 20 && !r.db.ExecutionReceipt.length; i++) {
    const state = r.db.Case[0].status;
    advance(
      r,
      state === "APPROVAL_PENDING"
        ? "approve"
        : state === "RECOVERY_PENDING"
          ? "recover"
          : "step",
    );
  }
  return r;
}
export function stress(size: number, seed: number, hard: boolean) {
  const start = performance.now();
  let errors = 0,
    recovered = 0,
    interruptions = 0,
    approvals = 0,
    duplicates = 0,
    bytes = 0,
    terminal = 0;
  for (let i = 0; i < size; i++) {
    const r = simulate(
      create(1 + (i % 15), seed + i, "Stress test", "batch-" + i, hard),
    );
    if (!r.db.ExecutionReceipt[0]?.verified) errors++;
    if (r.db.ExecutionReceipt.length) terminal++;
    if (r.events.some((e) => e.startsWith("EXECUTION_FAILED"))) {
      interruptions++;
      if (r.db.ExecutionReceipt[0]?.verified) recovered++;
    }
    if (r.events.some((e) => e.startsWith("APPROVED"))) approvals++;
    if (r.events.some((e) => e.includes("Duplicate blocked"))) duplicates++;
    bytes += JSON.stringify(r).length;
  }
  const ms = performance.now() - start;
  return {
    size,
    terminal,
    errors,
    errorRate: errors / size,
    recovered,
    interruptions,
    approvals,
    duplicates,
    bytes,
    ms,
    meanMs: ms / size,
    perSecond: (size * 1000) / ms,
    heapBytes: process.memoryUsage().heapUsed,
  };
}
