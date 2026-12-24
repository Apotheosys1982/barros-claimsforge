import fs from "node:fs";
import { intake, ledger } from "../../05_Packages/OrderReview/intake.js";
export function documents(dir: string, testing: boolean) {
  const file = dir + "/documents.json";
  let state =
    !testing && fs.existsSync(file)
      ? JSON.parse(fs.readFileSync(file, "utf8"))
      : ledger();
  const actor = {
    user: "Local operator",
    records: "all",
    scopes: ["orders.read", "orders.inspect", "orders.approve"],
  };
  return ({ op, body }: { op: string; body: unknown }) => {
    const next = structuredClone(state);
    const result = intake(next, op, body, actor);
    if (op !== "documents") {
      fs.writeFileSync(file + ".tmp", JSON.stringify(next), {
        mode: 0o600,
        flush: true,
      });
      fs.renameSync(file + ".tmp", file);
      state = next;
    }
    return result;
  };
}
