import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  TriangleAlert,
  Check,
  Minus,
  ListChecks,
} from "lucide-react";
import type { IntakeView } from "../API/orders";
import type { Fields } from "../../03_Contracts/intake";
const labels = {
  account: "Customer",
  po: "PO number",
  product: "Product",
  quantity: "Quantity",
  unitCents: "Unit price",
};
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const field = (record: Fields | null, k: keyof Fields) =>
  !record
    ? "Unknown"
    : k === "unitCents"
      ? usd.format(record[k] / 100)
      : record[k];

export function OrderIntake({
  initialDocument = "",
}: {
  initialDocument?: string;
}) {
  const [data, setData] = useState<IntakeView>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [selected, setSelected] = useState(""),
    [unknown, setUnknown] = useState("");
  const picker = useRef<HTMLSelectElement>(null);
  const tracked = data?.byDocument[selected],
    review = tracked?.review,
    last = tracked?.last;
  const complete = last?.result === "submitted";
  const routed = last?.result === "escalated";
  const compares = !!(review?.authority && review?.candidate);
  const checkNames = {
    source: "Original PO",
    customer: "Customer account",
    catalog: "Product and price",
    extraction: "Entry comparison",
    duplicate: "Duplicate check",
  };
  async function load(op?: "inspect" | "approve" | "correct" | "escalate") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        "/api/orders",
        op
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                revision: tracked?.revision,
                document: selected,
                op,
                snapshot: op === "inspect" ? undefined : review?.snapshot,
              }),
            }
          : {},
      );
      if (!response.ok) throw Error();
      const next: IntakeView = await response.json();
      setData(next);
      const requested = !data && initialDocument;
      const found = requested && next.documents.some((d) => d.id === requested);
      setUnknown(requested && !found ? requested : "");
      setSelected(
        requested ? (found ? requested : "") : selected || next.documents[0].id,
      );
    } catch {
      setError(
        "Review unavailable or out of date. Reload the order records before continuing.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  const active = review && selected === review.document.id;
  const done = complete || routed;
  return (
    <div className="intake">
      <p>
        Compare the source with the proposed entry before approving a simulated
        order.
      </p>
      {busy && !data && <p role="status">Loading synthetic documents…</p>}
      {unknown && (
        <p role="status">
          {unknown} is outside this sample. Choose an available document.
        </p>
      )}
      {error && (
        <div role="alert">
          {error}
          <button onClick={() => load()}>Reload records</button>
        </div>
      )}
      {data && (
        <>
          <div className="picker">
            <label>
              Inbound document
              <select
                ref={picker}
                disabled={busy}
                value={selected}
                onChange={(e) => {
                  setSelected(e.target.value);
                  setUnknown("");
                }}
              >
                {!selected && (
                  <option disabled value="">
                    Select a document
                  </option>
                )}
                {data.documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id} · {d.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="outline"
              disabled={busy || !selected}
              onClick={() => load("inspect")}
            >
              {active ? "Recheck order" : "Check order"}
            </button>
          </div>
          {!active && selected && (
            <div className="intakeHint">
              <ListChecks />
              <div>
                <strong>Ready to verify</strong>
                <p>
                  Check the account, product, quantity, price and duplicate
                  status. Checking a document does not create an order.
                </p>
              </div>
            </div>
          )}
          {active && (
            <>
              <div
                className={"result " + (review.eligible ? "" : "hold")}
                role="status"
              >
                {review.eligible ? <CheckCircle2 /> : <TriangleAlert />}
                <div>
                  <strong>
                    {last?.result === "submitted"
                      ? "Created " + last.salesOrder + " in the simulated ERP"
                      : last?.result === "escalated"
                        ? "Sent to the local review queue"
                        : review.eligible
                          ? "Verified · Operator approval required"
                          : "On hold · Review required"}
                  </strong>
                  {review.issues.map((issue) => (
                    <p key={issue}>{issue}</p>
                  ))}
                  {review.existingOrder && (
                    <p>Existing order · {review.existingOrder}</p>
                  )}
                  {complete && (
                    <p>Simulation only. No external transaction was sent.</p>
                  )}
                  {routed && <p>Submission remains blocked.</p>}
                  {review.eligible && !complete && (
                    <p>Check the values below before approving.</p>
                  )}
                </div>
              </div>
              <small>
                {review.document.channel} ·{" "}
                {review.document.edi
                  ? "Structured PO · 850 subset"
                  : "Simulated OCR"}
                {review.corrected ? " · Corrected from source" : ""}
              </small>
              {review.ignoredOcr && (
                <p>
                  Structured data takes priority. The OCR copy was excluded.
                </p>
              )}
              <table aria-label="Source and proposed order comparison">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Source PO</th>
                    <th>Order entry</th>
                  </tr>
                </thead>
                <tbody>
                  {(Object.keys(labels) as (keyof Fields)[]).map((k) => {
                    const different =
                      compares &&
                      review.candidate?.[k] !== review.authority?.[k];
                    const failed = review.findings.some(
                      (f) =>
                        f.status !== "ok" &&
                        ((k === "account" && f.id === "customer") ||
                          ((k === "product" || k === "unitCents") &&
                            f.id === "catalog") ||
                          (k === "po" && f.id === "duplicate")),
                    );
                    const warn = compares && (different || failed);
                    return (
                      <tr className={warn ? "flagged" : ""} key={k}>
                        <th scope="row">{labels[k]}</th>
                        <td>{field(review.authority, k)}</td>
                        <td className={warn ? "mismatch" : ""}>
                          <div className="cell">
                            {field(review.candidate, k)}
                            {!compares ? (
                              <Minus aria-label="Unavailable" />
                            ) : warn ? (
                              <TriangleAlert
                                aria-label={
                                  different ? "Mismatch" : "Check failed"
                                }
                              />
                            ) : (
                              <Check aria-label="Matches" />
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!done && !error && (
                <div className="row wrap decisions">
                  {review.correctable && (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => load("correct")}
                    >
                      Use verified PO values
                    </button>
                  )}
                  {review.eligible ? (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => load("approve")}
                    >
                      Approve simulated order
                    </button>
                  ) : (
                    <button
                      className="outline"
                      disabled={busy}
                      onClick={() => load("escalate")}
                    >
                      Route for review
                    </button>
                  )}
                </div>
              )}
              <details>
                <summary>Source document and checks</summary>
                {review.findings.map((f) => (
                  <div className="finding" key={f.id}>
                    <strong>{checkNames[f.id]}</strong>
                    <span>{f.status}</span>
                    <small>{f.evidence.join(" · ")}</small>
                  </div>
                ))}
                <h3>{review.document.edi ? "EDI source" : "Source values"}</h3>
                <pre>
                  {review.document.edi?.split("~").join("~\n") ||
                    JSON.stringify(
                      review.document.original ?? "Original unavailable",
                      null,
                      2,
                    )}
                </pre>
                {review.document.extracted && (
                  <>
                    <small>Simulated OCR output</small>
                    <pre>
                      {JSON.stringify(review.document.extracted, null, 2)}
                    </pre>
                  </>
                )}
                {review.document.note && (
                  <p>Untrusted note · {review.document.note}</p>
                )}
                <small>
                  CognitionForge · {review.policy} · {review.boundary.state}
                </small>
                <pre>
                  {JSON.stringify(
                    { checks: review.findings, execution: review.trace },
                    null,
                    2,
                  )}
                </pre>
              </details>
              {last && (
                <details>
                  <summary>Receipt · {last.id}</summary>
                  <dl>
                    {Object.entries({
                      Document: last.document,
                      Decision: last.result,
                      Recorded: new Date(last.at).toLocaleString(),
                      Order: last.salesOrder,
                    }).map(
                      ([k, v]) =>
                        v && (
                          <div key={k}>
                            <dt>{k}</dt>
                            <dd>{v}</dd>
                          </div>
                        ),
                    )}
                  </dl>
                  <details>
                    <summary>Full receipt</summary>
                    <pre>{JSON.stringify(last, null, 2)}</pre>
                  </details>
                </details>
              )}
            </>
          )}
          <details>
            <summary>Review queue · {data.queue.length}</summary>
            {!data.queue.length && <p>No orders awaiting review.</p>}
            {data.queue.map((x) => (
              <button
                key={x.id}
                className="list"
                disabled={busy}
                onClick={() => {
                  setUnknown("");
                  setSelected(x.document);
                  picker.current?.focus();
                  picker.current?.scrollIntoView({ block: "center" });
                }}
              >
                {x.document} · {x.key}
                <small>{x.issues.join(" ")}</small>
              </button>
            ))}
          </details>
          <details>
            <summary>Activity · {data.receipts.length}</summary>
            {[...data.receipts].reverse().map((x) => (
              <details key={x.id}>
                <summary>
                  {x.document} · {x.result} · {x.id}
                </summary>
                <pre>
                  {JSON.stringify(
                    { receipt: x, evidence: data.evidence[x.snapshot] },
                    null,
                    2,
                  )}
                </pre>
              </details>
            ))}
          </details>
          <details>
            <summary>
              Simulated ERP · {data.orders.length}{" "}
              {data.orders.length === 1 ? "order" : "orders"}
            </summary>
            {data.orders.map((x) => (
              <p key={x.sales.id}>
                {x.sales.id} · {x.fields.po} · {x.line.quantity} ×{" "}
                {x.line.product}
              </p>
            ))}
          </details>
        </>
      )}
    </div>
  );
}
