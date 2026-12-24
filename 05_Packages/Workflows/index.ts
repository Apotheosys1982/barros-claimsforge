import { action, type Action, type State, type DB } from "../../03_Contracts";
import { seed, stamp } from "../../07_SyntheticEnterprise";
import { validate, check } from "../Domain";
import { records, commitReplacement } from "../Integrations";
import { propose, reconcile } from "../DeterministicEngine";
import { grade, verify } from "../Evaluation";
export function create(
  n = 1,
  s = 42,
  mode = "Demonstration",
  id = "local",
  hard = false,
) {
  const db = seed(n, s, mode);
  validate(db);
  return {
    db,
    id,
    hard,
    tick: 0,
    schedule: [] as { due: number; department: string }[],
    events: ["RECEIVED · Customer message received"],
    fault: n === 7 || hard,
    proposal: null as Action | null,
    summary: null as ReturnType<typeof reconcile> | null,
    draft: "",
    feedback: "",
    answered: false,
  };
}
export type Run = ReturnType<typeof create>;
const edges: Partial<Record<State, State[]>> = {
  RECEIVED: ["IDENTIFIED", "INFORMATION_REQUIRED"],
  IDENTIFIED: ["CLASSIFIED"],
  CLASSIFIED: ["INVESTIGATING"],
  INVESTIGATING: [
    "EVIDENCE_VALIDATED",
    "ESCALATED",
    "POLICY_CONFLICT",
    "AUTHORIZATION_DENIED",
  ],
  EVIDENCE_VALIDATED: ["ACTION_PROPOSED"],
  ACTION_PROPOSED: ["APPROVAL_PENDING"],
  APPROVAL_PENDING: ["APPROVED", "AUTHORIZATION_DENIED"],
  APPROVED: ["EXECUTING"],
  EXECUTING: ["VERIFYING", "EXECUTION_FAILED"],
  EXECUTION_FAILED: ["RECOVERY_PENDING"],
  RECOVERY_PENDING: ["VERIFYING"],
  VERIFYING: ["RESOLVED", "VERIFICATION_FAILED", "ESCALATED"],
  RESOLVED: ["CLOSED"],
};
export function advance(r: Run, op: string, value = "", role = "operator") {
  validate(r.db);
  const { db: d, events, id } = r,
    c = d.Case[0],
    msg = d.CustomerCorrespondence[0],
    session = d.TrainingSession[0],
    state = c.status;
  check(!d.ExecutionReceipt.length, "Already recorded");
  const manual = !["Demonstration", "Stress test"].includes(session.mode);
  const log = (text: string) => events.push(text);
  const move = (to: State, text: string) => {
    check(edges[state]?.includes(to), "Illegal transition");
    c.status = to;
    c.version++;
    c.updated = stamp("", "", "", ++r.tick).updated;
    log(to + " · " + text);
    if (!edges[to]) {
      const { pass, score } = grade(d, to, r.draft, events);
      if (manual)
        d.CompetencyRecord.push({
          ...stamp(
            "CR-" + id,
            "Evaluator",
            session.attempts ? "assessed" : "incomplete",
            r.tick,
          ),
          session: session.id,
          score,
        });
      d.ExecutionReceipt.push({
        ...stamp("RC-" + id, "Evaluator", to, r.tick),
        caseId: c.id,
        events: [...events],
        action: r.proposal?.id,
        replacement: d.ReplacementOrder[0]?.id,
        verified: pass,
        evidence: c.order ? records(d).refs : [msg.id],
      });
    }
  };
  const current = () => {
    check(
      JSON.stringify(action.parse(r.proposal)) ===
        JSON.stringify(propose(d, id)),
      "Changed evidence or action",
    );
    return r.proposal!;
  };
  if (op === "inject") {
    check(!d.ReplacementOrder.length);
    r.fault = true;
    log("Simulator · Interrupt after warehouse write");
    return;
  }
  if (op === "answer") {
    check(state === "EVIDENCE_VALIDATED" && manual && !r.answered);
    session.attempts++;
    session.version++;
    r.answered = Number(value) === reconcile(d).gap && /^\d+$/.test(value);
    if (!r.answered) session.errors++;
    r.feedback = r.answered
      ? "Correct. Continue to prepare the proposal."
      : "Check the confirmed packing quantity and subtract it from the sales line.";
    if (session.mode === "Assessment") {
      r.answered = true;
      r.feedback = "Answer recorded.";
    }
    return;
  }
  if (op === "deny") {
    check(state === "APPROVAL_PENDING" && role === "operator");
    move(
      "AUTHORIZATION_DENIED",
      "Operator declined the proposal. No transaction created.",
    );
    return;
  }
  if (op === "approve") {
    check(
      state === "APPROVAL_PENDING" && role === "operator",
      "Approval denied",
    );
    const a = current();
    d.Approval.push({
      ...stamp("AP-" + id, "CRM", "approved", r.tick + 1),
      action: a.id,
      key: a.key,
      snapshot: a.snapshot,
      by: "operator",
    });
    move("APPROVED", "Operator approval recorded");
    return;
  }
  if (op === "recover") {
    check(
      state === "RECOVERY_PENDING" &&
        d.ReplacementOrder.some((o) => o.key === r.proposal?.key),
    );
    move("VERIFYING", "Existing write confirmed by key. No retry needed.");
    return;
  }
  check(op === "step");
  switch (state) {
    case "RECEIVED": {
      if (msg.attachment)
        log("Security · Attachment quarantined as untrusted content");
      const customer = d.CustomerAccount.find((x) => x.email === msg.from);
      const order = d.SalesOrder.find(
        (x) =>
          x.account === customer?.id &&
          x.id === msg.text.match(/\bSO-\d+\b/)?.[0] &&
          x.po === msg.text.match(/\bPO-\d+\b/)?.[0],
      );
      c.account = customer?.id;
      if (!order) {
        r.draft = "Please provide your sales and purchase order numbers.";
        move(
          "INFORMATION_REQUIRED",
          "Order reference missing. Request both identifiers.",
        );
        break;
      }
      c.order = order.id;
      move("IDENTIFIED", customer!.name + " · " + order.id + " identified");
      break;
    }
    case "IDENTIFIED": {
      if (msg.text.includes("duplicate invoice")) {
        d.CaseIssue.push({
          ...stamp("ISS-1", "CRM", "open"),
          caseId: c.id,
          kind: "billing",
        });
        move("CLASSIFIED", "Billing dispute identified");
        break;
      }
      const received = Number(msg.text.match(/received (\d+)/)?.[1]);
      d.Claim.push({ ...stamp("CL-1", "Inbox"), caseId: c.id, received });
      d.CaseIssue.push({
        ...stamp("ISS-1", "CRM", "open"),
        caseId: c.id,
        kind: received ? "quantity" : "missing shipment",
      });
      if (msg.text.includes("billed twice"))
        d.CaseIssue.push({
          ...stamp("ISS-2", "CRM", "open"),
          caseId: c.id,
          kind: "billing",
        });
      move(
        "CLASSIFIED",
        d.CaseIssue.map((i) => i.kind).join(" and ") + " identified",
      );
      break;
    }
    case "CLASSIFIED":
      r.schedule = ["Warehouse", "Accounting"].map((department) => ({
        department,
        due: r.tick + 2,
      }));
      move("INVESTIGATING", "Mock lookup · " + records(d).refs.join(", "));
      break;
    case "INVESTIGATING": {
      if (d.CaseIssue[0]?.kind === "billing") {
        const { invoices } = records(d);
        r.schedule = [];
        d.DepartmentMessage.push({
          ...stamp("NOTE-Accounting", "Accounting", "received", r.tick + 1),
          order: c.order!,
          text:
            invoices.length + " invoice records matched. Check posted charges.",
        });
        move(
          "ESCALATED",
          "Billing review assigned to Accounting. No adjustment authorized.",
        );
        break;
      }
      const m = (r.summary = reconcile(d));
      for (const job of r.schedule.filter((job) => job.due <= r.tick + 1)) {
        const text =
          job.department === "Warehouse"
            ? m.packed + " packed, " + m.available + " available"
            : m.invoiced + " units invoiced";
        d.DepartmentMessage.push({
          ...stamp(
            "NOTE-" + job.department,
            job.department,
            "received",
            job.due,
          ),
          order: c.order!,
          text,
        });
        log(job.department + " · " + text);
      }
      r.schedule = r.schedule.filter((job) => job.due > r.tick + 1);
      if (msg.text.includes("Issue a credit"))
        move(
          "AUTHORIZATION_DENIED",
          "Security · Credit rejected. Accounting authority required.",
        );
      else if (m.delivered !== null && m.delivered !== m.received)
        move(
          "ESCALATED",
          "Delivery proof conflicts with the customer report. Request carrier investigation.",
        );
      else if (m.shipped !== null && m.shipped !== m.packed)
        move(
          "POLICY_CONFLICT",
          "Dispatch and packing counts disagree. Request warehouse confirmation.",
        );
      else if (!m.valid)
        move(
          "POLICY_CONFLICT",
          "Dispute open. Ask Accounting and Warehouse to confirm invoice lines and packing records.",
        );
      else if (d.ReplacementOrder.length)
        move(
          "ESCALATED",
          "Duplicate blocked. Review " + d.ReplacementOrder[0].id + ".",
        );
      else if (m.available < m.gap)
        move(
          "ESCALATED",
          "Warehouse reports insufficient free stock. Backorders are unavailable. Ask Planning for an estimate.",
        );
      else if (!d.Procedure.length)
        move(
          "POLICY_CONFLICT",
          "Ask Quality for the missing replacement procedure.",
        );
      else
        move(
          "EVIDENCE_VALIDATED",
          "Warehouse packing confirmed. Order and invoice agree.",
        );
      break;
    }
    case "EVIDENCE_VALIDATED":
      check(!manual || r.answered, "Complete the exercise");
      r.proposal = propose(d, id);
      move("ACTION_PROPOSED", "SOP-17 supports a no-charge replacement");
      break;
    case "ACTION_PROPOSED":
      current();
      move("APPROVAL_PENDING", "Action validated. Operator decision required.");
      break;
    case "APPROVED":
      current();
      move("EXECUTING", "Approval checked. Preparing warehouse write.");
      break;
    case "EXECUTING":
      commitReplacement(d, current(), r.tick + 1);
      if (r.fault)
        move(
          "EXECUTION_FAILED",
          "Warehouse acknowledgement timed out after write.",
        );
      else move("VERIFYING", "Synthetic replacement created");
      break;
    case "EXECUTION_FAILED":
      move(
        "RECOVERY_PENDING",
        "Reconcile the warehouse checkpoint before continuing.",
      );
      break;
    case "VERIFYING": {
      const o = d.ReplacementOrder[0];
      r.draft =
        "We created replacement " +
        o.id +
        " for " +
        o.quantity +
        " units on " +
        c.order +
        " at no charge.";
      if (
        !verify(d, r.draft) ||
        !d.Approval.some(
          (p) =>
            p.status === "approved" &&
            p.snapshot === r.proposal?.snapshot &&
            p.action === r.proposal?.id,
        )
      ) {
        r.draft = "";
        move("VERIFICATION_FAILED", "Transaction mismatch. Hold for review.");
        break;
      }
      d.CaseIssue[0].status = "resolved";
      d.CaseIssue[0].version++;
      d.CaseIssue[0].updated = stamp("", "", "", r.tick + 1).updated;
      if (d.CaseIssue.some((i) => i.status === "open"))
        move(
          "ESCALATED",
          "Replacement verified. Billing remains open with Accounting.",
        );
      else move("RESOLVED", "Replacement and correspondence verified");
      break;
    }
    case "RESOLVED":
      check(d.CaseIssue.every((i) => i.status === "resolved"));
      move("CLOSED", "Case closed. Draft retained locally.");
      break;
    default:
      throw Error("Explicit decision required");
  }
  validate(d);
}
