import { createHash } from "node:crypto";
import { z } from "zod";
import {
  executive,
  registry,
  KnowledgeBoundaryAwareness,
} from "@barros/cooperative-runtime";
import {
  intakeCommand,
  orderFields,
  receipt,
  type Fields,
} from "../../../03_Contracts/intake";
import {
  existing,
  inbound,
  type Document,
} from "../../../07_SyntheticEnterprise/inbound";
import { seed, stamp } from "../../../07_SyntheticEnterprise";
import { check } from "../../Domain";
import { tables } from "../../../03_Contracts";

const policy = "PO-VERIFY-1";
const digest = (data: unknown) =>
  createHash("sha256").update(JSON.stringify(data)).digest("hex");
const identity = (f: Fields) => f.account + "/" + f.po;
const catalog = seed(1, 42, "Demonstration");
const labels = {
  account: "Customer account",
  po: "Purchase order",
  product: "Product",
  quantity: "Quantity",
  unitCents: "Unit price",
};
const differences = (a: Fields, b: Fields) =>
  (Object.keys(labels) as (keyof Fields)[])
    .filter((k) => a[k] !== b[k])
    .map((k) => labels[k] + " differs from the source PO.");

// Strict one-line synthetic 850 profile. A malformed structured source is never replaced with OCR.
export function parse850(raw: string) {
  const segments = raw
    .trim()
    .split("~")
    .map((x) => x.trim());
  const [st, beg, buyer, item, end] = segments;
  if (
    segments.length !== 6 ||
    segments[5] ||
    !/^ST\*850\*\d{4}$/.test(st) ||
    end !== "SE*5*" + st.split("*")[2]
  )
    return null;
  const po = beg.match(/^BEG\*00\*SA\*([A-Z0-9-]+)\*\*\d{8}$/)?.[1];
  const account = buyer.match(/^N1\*BY\*[^*]+\*92\*([A-Z0-9-]+)$/)?.[1];
  const m = item.match(
    /^PO1\*1\*([1-9]\d{0,3})\*EA\*(\d{1,4})\.(\d{2})\*\*VN\*([A-Z0-9-]+)$/,
  );
  if (!m) return null;
  const parsed = orderFields.safeParse({
    po,
    account,
    quantity: Number(m[1]),
    unitCents: 100 * Number(m[2]) + Number(m[3]),
    product: m[4],
  });
  return parsed.success ? parsed.data : null;
}
function transaction(fields: Fields, id: string, document: string) {
  const purchase = tables.shape.PurchaseOrder.element.parse({
    ...stamp(fields.po, "Procurement"),
    account: fields.account,
    product: fields.product,
    quantity: fields.quantity,
  });
  const sales = tables.shape.SalesOrder.element.parse({
    ...stamp(id, "Synthetic ERP"),
    account: fields.account,
    po: fields.po,
  });
  const line = tables.shape.OrderLine.element.parse({
    ...stamp("LN-" + id, "Synthetic ERP"),
    order: id,
    product: fields.product,
    quantity: fields.quantity,
    unitCents: fields.unitCents,
  });
  return { document, key: identity(fields), fields, purchase, sales, line };
}
type Tx = ReturnType<typeof transaction>;
const codes = [
  "source",
  "customer",
  "catalog",
  "extraction",
  "duplicate",
] as const;
const checks = z.strictObject({
  id: z.enum(codes),
  status: z.enum(["ok", "missing", "conflict"]),
  issues: z.array(z.string()),
  evidence: z.array(z.string()).min(1),
});
type Result = z.infer<typeof checks>;
export async function investigate(
  doc: Document,
  orders: Tx[],
  corrected = false,
) {
  const authority =
    doc.edi !== undefined
      ? parse850(doc.edi)
      : (orderFields.safeParse(doc.original).data ?? null);
  const extracted = orderFields.safeParse(doc.extracted).data;
  const candidate =
    corrected || doc.edi !== undefined ? authority : (extracted ?? null);
  const match = authority
    ? orders.find((o) => o.key === identity(authority))
    : undefined;
  const account = catalog.CustomerAccount[0],
    sku = catalog.Product[0],
    price = catalog.OrderLine[0].unitCents;
  const result = (
    id: Result["id"],
    issues: string[],
    refs: string[] = [],
    missing = false,
  ): Result => ({
    id,
    status: issues.length ? (missing ? "missing" : "conflict") : "ok",
    issues,
    evidence: [doc.id, ...refs],
  });
  const definitions: {
    id: Result["id"];
    description: string;
    needs: string[];
    run: () => Result;
  }[] = [
    {
      id: "source",
      description: "Verify original PO",
      needs: [],
      run: () =>
        result(
          "source",
          authority
            ? []
            : [
                doc.edi !== undefined
                  ? "Invalid or unsupported structured order. Request a corrected EDI transaction."
                  : "Original purchase order unavailable. Request a verified copy.",
              ],
          [],
          true,
        ),
    },
    {
      id: "customer",
      description: "Resolve customer",
      needs: ["source"],
      run: () =>
        result(
          "customer",
          authority?.account === account.id
            ? []
            : ["Customer account cannot be verified."],
          [account.id],
          !authority,
        ),
    },
    {
      id: "catalog",
      description: "Check product and price",
      needs: ["source"],
      run: () =>
        result(
          "catalog",
          !authority
            ? ["Product and price unavailable."]
            : [
                ...(authority.product === sku.id ? [] : ["Unknown product."]),
                ...(authority.unitCents === price
                  ? []
                  : ["Price differs from the approved catalog."]),
              ],
          [sku.id],
          !authority,
        ),
    },
    {
      id: "extraction",
      description: "Reconcile fields",
      needs: ["source"],
      run: () =>
        result(
          "extraction",
          !authority || !candidate
            ? ["Cannot compare both records."]
            : differences(candidate, authority),
          [],
          !candidate || !authority,
        ),
    },
    {
      id: "duplicate",
      description: "Check transaction identity",
      needs: ["customer"],
      run: () =>
        result(
          "duplicate",
          match && authority
            ? [
                differences(match.fields, authority).length
                  ? "Existing PO has different terms. Review as an amendment."
                  : "Duplicate order blocked.",
              ]
            : authority
              ? []
              : ["Cannot establish a transaction identity."],
          match ? [match.sales.id] : [],
          !authority,
        ),
    },
  ];
  const procedures = registry(
    definitions.map((x) => ({ ...x, key: x.id, example: x.description })),
    [],
  );
  const graph = procedures.expand([...codes]);
  const { results, trace } = await executive(procedures.operations, {
    budget: 0,
  })({ document: doc.id }, graph);
  const findings = codes.map((id) => {
    const item = checks.parse(results[id]);
    check(item.id === id);
    return item;
  });
  const boundary = new KnowledgeBoundaryAwareness({
    domain: "intake",
    revision: policy,
    gaps: definitions.map((x) => ({
      id: x.id,
      missing: x.description,
      resolution: "Request source review",
    })),
  }).assess(findings, { record: false });
  const issues = findings.flatMap((f) => f.issues);
  const eligible =
    boundary.state === "verified" &&
    !!authority &&
    !!candidate &&
    !issues.length &&
    !match;
  const correctable =
    !corrected &&
    !!authority &&
    !!candidate &&
    findings.every((f) => f.id === "extraction" || f.status === "ok") &&
    !eligible;
  const snapshot = digest({
    doc,
    policy,
    authority,
    candidate,
    corrected,
    findings,
    account,
    sku,
    price,
    match,
  });
  return {
    policy,
    snapshot,
    authority,
    candidate,
    corrected,
    eligible,
    correctable,
    findings,
    issues,
    boundary,
    trace,
    existingOrder: match?.sales.id,
    ignoredOcr: doc.edi !== undefined && !!doc.extracted,
    document: doc,
  };
}
export type Review = Awaited<ReturnType<typeof investigate>>;
export type Ledger = {
  revision: number;
  evidence: Record<string, Review>;
  orders: Tx[];
  review: Review | null;
  receipts: z.infer<typeof receipt>[];
};
export function initial(): Ledger {
  return {
    revision: 0,
    evidence: {},
    orders: [transaction(existing, "SO-7000", "HISTORY")],
    review: null,
    receipts: [],
  };
}
// Stream offsets stay global for audit. Each document has its own compare-and-swap version.
export function recordView(ledger: Ledger, id: string) {
  const history = ledger.receipts.filter((r) => r.document === id);
  const last = history.at(-1);
  return {
    revision: history.length,
    review: last ? ledger.evidence[last.snapshot] : null,
    last,
  };
}
export async function transition(
  ledger: Ledger,
  raw: unknown,
  role = "operator",
  actor = "simulation operator",
): Promise<Ledger> {
  const cmd = intakeCommand.parse(raw);
  const view = recordView(ledger, cmd.document);
  // v0.4 clients sent a stream cursor on first inspection. No prior review can be overwritten.
  check(
    role === "operator" &&
      (view.revision === cmd.revision ||
        (cmd.op === "inspect" &&
          !view.revision &&
          cmd.revision === ledger.revision)),
    "Stale review",
  );
  const doc = inbound.find((x) => x.id === cmd.document);
  check(doc);
  const prior = view.review;
  if (cmd.op !== "inspect")
    check(
      prior?.document.id === doc.id &&
        cmd.snapshot === prior.snapshot &&
        ["corrected", "inspected"].includes(view.last?.result ?? ""),
    );
  let review = await investigate(
    doc,
    ledger.orders,
    cmd.op !== "inspect" && !!prior?.corrected,
  );
  if (cmd.op !== "inspect") check(cmd.snapshot === review.snapshot);
  const orders = ledger.orders.slice();
  let salesOrder: string | undefined;
  if (cmd.op === "correct") {
    check(review.correctable);
    review = await investigate(doc, orders, true);
  } else if (cmd.op === "approve") {
    const f = review.authority;
    check(review.eligible && f && !orders.some((x) => x.key === identity(f)));
    salesOrder = "SO-" + (7000 + orders.length);
    const tx = transaction(f, salesOrder, doc.id);
    check(
      !orders.some((t) => t.sales.id === salesOrder) &&
        tx.line.quantity === f.quantity &&
        tx.line.order === tx.sales.id,
    );
    orders.push(tx);
  } else if (cmd.op === "escalate") check(!review.eligible);
  const log = receipt.parse({
    id: "PO-RC-" + (ledger.revision + 1),
    at: new Date().toISOString(),
    document: doc.id,
    key: review.authority ? identity(review.authority) : "unresolved",
    snapshot: review.snapshot,
    issues: review.issues,
    result: (
      {
        inspect: "inspected",
        approve: "submitted",
        correct: "corrected",
        escalate: "escalated",
      } as const
    )[cmd.op],
    actor,
    salesOrder,
  });
  return {
    revision: ledger.revision + 1,
    evidence: { ...ledger.evidence, [review.snapshot]: review },
    orders,
    review,
    receipts: [...ledger.receipts, log],
  };
}
