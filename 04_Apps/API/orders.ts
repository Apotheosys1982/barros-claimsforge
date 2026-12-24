import { readFileSync, existsSync, writeFileSync, renameSync } from "node:fs";
import {
  initial,
  transition,
  recordView,
  type Ledger,
} from "../../05_Packages/Workflows/OrderIngestionAndVerification";
import { check } from "../../05_Packages/Domain";
import { inbound } from "../../07_SyntheticEnterprise/inbound";
const documents = inbound.map(({ id, label, channel }) => ({
  id,
  label,
  channel,
}));
export function orderService(dir: string, testing: boolean) {
  const path = dir + "/orders.json";
  let ledger: Ledger =
    !testing && existsSync(path)
      ? JSON.parse(readFileSync(path, "utf8"))
      : initial();
  const view = () => {
    const pending = new Map<string, Ledger["receipts"][number]>();
    for (const event of ledger.receipts) {
      if (event.result === "escalated") pending.set(event.document, event);
      if (event.result === "submitted") pending.delete(event.document);
    }
    return {
      ...ledger,
      byDocument: Object.fromEntries(
        documents.map((d) => [d.id, recordView(ledger, d.id)]),
      ),
      documents,
      queue: [...pending.values()],
    };
  };
  let queue = Promise.resolve();
  return {
    view,
    apply(command: unknown) {
      const run = queue.then(async () => {
        const before = ledger;
        const next = await transition(before, command);
        check(ledger === before, "Stale review");
        writeFileSync(path + ".tmp", JSON.stringify(next), {
          mode: 0o600,
          flush: true,
        });
        renameSync(path + ".tmp", path);
        ledger = next;
        return view();
      });
      queue = run.then(
        () => {},
        () => {},
      );
      return run;
    },
  };
}
export type IntakeView = ReturnType<ReturnType<typeof orderService>["view"]>;
