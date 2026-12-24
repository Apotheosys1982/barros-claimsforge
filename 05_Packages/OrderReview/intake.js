import { batch, decide, samples } from "./orders.js";
export const ledger = (demo = false) => ({
  items: demo ? samples() : [],
  revision: 0,
  receipts: {},
});
function requireThat(ok, status = 403) {
  if (!ok) throw Object.assign(Error("Review this order again."), { status });
}
export const version = (r) => r.history.length + 1;
export function intake(store, op, body, ctx, demo = false) {
  const { user, records, scopes } = ctx;
  const visible = (r) => records === "all" || records.includes(r.id);
  requireThat(scopes.includes("orders.read"));
  if (op === "documents")
    return structuredClone({
      items: store.items
        .filter(visible)
        .map((r) => ({ ...r, revision: version(r) })),
      revision: store.revision,
    });
  requireThat(op === "import" || op === "review");
  requireThat(
    scopes.includes(
      op === "review" && body.action === "approve"
        ? "orders.approve"
        : "orders.inspect",
    ),
  );
  const { operation, revision } = body;
  requireThat(
    typeof operation === "string" && /^[a-f0-9-]{36}$/.test(operation),
    400,
  );
  if (op === "import")
    requireThat(
      records === "all" && body.reviewed === true && Array.isArray(body.rows),
      400,
    );
  else requireThat(store.items.some((r) => r.id === body.id && visible(r)));
  const prior = store.receipts[operation];
  if (prior) {
    requireThat(
      prior.user === user &&
        prior.revision === revision + 1 &&
        prior.op === op &&
        prior.input === JSON.stringify(body),
      409,
    );
    return prior.result;
  }
  if (op === "import") requireThat(revision === store.revision, 409);
  else
    requireThat(
      version(store.items.find((r) => r.id === body.id)) === revision,
      409,
    );
  let result;
  if (op === "import") {
    requireThat(records === "all" && Array.isArray(body.rows));
    const items = batch(
      body.rows,
      store.items.filter((r) => !r.sample),
      false,
      demo,
    );
    result = { id: items[items.length - body.rows.length].id };
    const provenance = body.provenance;
    if (provenance)
      requireThat(
        /^[0-9a-f]{64}$/.test(provenance.digest) &&
          Array.isArray(provenance.confidence) &&
          provenance.confidence.length <= 20 &&
          provenance.confidence.every(
            (n) => Number.isInteger(n) && n >= 0 && n <= 100,
          ),
        400,
      );
    for (const r of items.slice(-body.rows.length)) {
      r.reviewed = {
        user,
        at: new Date().toISOString(),
        method: provenance ? "client-declared OCR" : "reviewed input",
        ...(provenance
          ? { digest: provenance.digest, confidence: provenance.confidence }
          : {}),
      };
    }
    store.items = items;
  } else {
    const i = store.items.findIndex((x) => x.id === body.id && visible(x));
    requireThat(i >= 0);
    requireThat(
      ["check", "correct", "route", "approve"].includes(body.action),
      400,
    );
    store.items[i] = decide(store.items[i], body.action, user);
    result = { id: body.id, status: store.items[i].state };
  }
  store.revision++;
  store.receipts[operation] = {
    revision: revision + 1,
    op,
    user,
    input: JSON.stringify(body),
    result,
  };
  return result;
}
