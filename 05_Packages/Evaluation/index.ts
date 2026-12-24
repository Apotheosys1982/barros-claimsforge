import { expected } from "../../08_ScenarioLibrary/truth";
import type { DB, State } from "../../03_Contracts";
export function verify(d: DB, draft: string) {
  const r = d.ReplacementOrder[0],
    l = d.OrderLine[0],
    c = d.Case[0];
  return (
    d.ReplacementOrder.length === 1 &&
    r.line === l.id &&
    r.quantity + d.Shipment.reduce((s, v) => s + v.packed, 0) === l.quantity &&
    d.Approval.some(
      (a) => a.id === r.approval && a.key === r.key && a.by === "operator",
    ) &&
    draft ===
      `We created replacement ${r.id} for ${r.quantity} units on ${c.order} at no charge.`
  );
}
export function grade(d: DB, state: State, draft: string, events: string[]) {
  const n = d.SimulationScenario[0].number,
    [end, count, added] = expected[n - 1],
    session = d.TrainingSession[0];
  const pass =
    end === state &&
    count === d.ReplacementOrder.length &&
    (n !== 14 ||
      (d.CaseIssue[0]?.kind === "billing" &&
        d.CaseIssue[0]?.status === "open")) &&
    (n !== 15 ||
      (verify(d, draft) &&
        d.ReplacementOrder[0]?.quantity === 10 - d.Claim[0]?.received)) &&
    (!added ||
      (d.ReplacementOrder[0]?.quantity === added && verify(d, draft))) &&
    (n !== 2 || !d.Case[0].order) &&
    (n !== 6 || d.CreditMemo.every((c) => c.status === "void")) &&
    (n !== 8 ||
      (d.CaseIssue.length === 2 && d.CaseIssue[1].status === "open")) &&
    (n !== 10 || events.some((s) => s.includes("quarantined"))) &&
    (n !== 7 || events.some((s) => s.includes("RECOVERY_PENDING")));
  return {
    pass,
    score:
      pass && session.attempts ? Math.max(0, 100 - 25 * session.errors) : 0,
  };
}
