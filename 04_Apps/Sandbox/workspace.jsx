import React, { useEffect, useState, useRef } from "react";
import {
  Layers,
  House,
  Box,
  File,
  SquareCheck,
  History,
  GraduationCap,
  Settings,
  Search,
  Sparkles,
  Upload,
  Server,
  ChevronRight,
  ArrowRight,
  PanelLeft,
  Menu,
  X,
  Send,
  CheckCircle2,
  Circle,
  TriangleAlert,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import {
  Panel,
  Status,
  Metrics,
  Modal,
  Navigation,
} from "../../05_Packages/Surface/components.jsx";
import { difference, label } from "../../05_Packages/OrderReview/orders.js";
const money = (cents) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
const total = (a) => a.quantity * a.unitPrice;
const variance = (r) => Math.abs(total(r.entry) - total(r.source));
const exception = (r) =>
  difference(r).length > 0 ||
  r.duplicate ||
  ["Duplicate", "Registry hold", "In review"].includes(r.state);
const outstanding = (r) => r.state !== "Approved";
function issue(r) {
  if (r.state !== "Pending") return r.state;
  if (r.duplicate) return "Duplicate";
  return (
    difference(r)
      .reverse()
      .map((k) => ({ sku: "SKU", unitPrice: "Price" })[k] || label[k])
      .join(" + ") || r.state
  );
}
function Tag({ r }) {
  return (
    <Status
      tone={exception(r) ? (difference(r).length > 1 ? "alt" : "warn") : ""}
    >
      {issue(r)}
    </Status>
  );
}
function Summary({ r }) {
  const price =
    r.source.quantity === r.entry.quantity &&
    r.entry.unitPrice !== r.source.unitPrice;
  const get = (o) => (price ? money(o.unitPrice) : o.quantity);
  return (
    <Metrics
      values={[
        [price ? "Source price" : "Source qty", get(r.source)],
        [price ? "Entry price" : "Proposed qty", get(r.entry)],
        ["Value difference", money(variance(r))],
      ]}
    />
  );
}
function Orders({ rows, open, overview, viewAll }) {
  return (
    <Panel
      className="list"
      title={overview ? "Purchase orders" : "Order register"}
      action={
        overview ? (
          <button className="link" onClick={viewAll}>
            View all <ArrowRight />
          </button>
        ) : (
          <small>{rows.length} records</small>
        )
      }
    >
      {rows.length ? (
        <>
          <div className="order-row labels">
            <span>Order</span>
            <span>Customer</span>
            <span>Status</span>
          </div>
          {rows.map((r) => (
            <button className="order-row" key={r.id} onClick={() => open(r)}>
              <strong>{r.order}</strong>
              <span>{r.source.customer}</span>
              <Tag r={r} />
              <ChevronRight />
            </button>
          ))}
        </>
      ) : (
        <p>All orders have been approved.</p>
      )}
    </Panel>
  );
}
function Activity({ r }) {
  const events = [];
  if (r.sample) events.push(["Example order loaded"]);
  if (r.reviewed?.digest)
    events.push([
      "Document processed",
      r.reviewed.confidence.length +
        (r.reviewed.confidence.length === 1 ? " page" : " pages") +
        " · English OCR",
    ]);
  if (r.reviewed)
    events.push([
      "Source fields reviewed",
      r.reviewed.user + " · " + new Date(r.reviewed.at).toLocaleTimeString(),
    ]);
  if (!r.validation)
    events.push([
      "Registry check pending",
      "Choose Check order to compare training records.",
      "waiting",
    ]);
  for (const event of r.history) {
    const time = new Date(event.at).toLocaleTimeString();
    if (event.action === "check")
      events.push([
        "Records reconciled",
        event.validation.authority + " · " + time,
      ]);
    events.push([
      event.result === "Mismatch"
        ? event.delta.map((k) => label[k]).join(", ") + " mismatch"
        : event.action === "correct"
          ? "Entry corrected · " + event.result
          : event.result,
      event.actor + " · " + time,
      ["Mismatch", "Registry hold", "Duplicate"].includes(event.result)
        ? "warn"
        : "ok",
    ]);
  }
  if (outstanding(r))
    events.push([
      r.state === "Ready" ? "Awaiting human approval" : "Approval unavailable",
      r.state === "Ready"
        ? "Confirm to record a local decision."
        : "Resolve checks before approval.",
      "waiting",
    ]);
  return (
    <Panel title="Processing activity">
      <ol className="events" aria-live="polite">
        {events.map(([name, info, tone], i) => (
          <li key={i}>
            {tone === "waiting" ? (
              <Circle />
            ) : tone === "warn" ? (
              <TriangleAlert />
            ) : (
              <CheckCircle2 />
            )}
            <div>
              <strong>{name}</strong>
              {info && <small>{info}</small>}
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
const queued = (rows) =>
  rows
    .filter(outstanding)
    .sort(
      (a, b) => Number(Boolean(exception(b))) - Number(Boolean(exception(a))),
    );
function answer(message, items, current) {
  const text = message.toLowerCase();
  if (/\b(approve|correct|change|submit|send|delete|reset)\b/.test(text))
    return {
      body: "I can explain a record. Only the review controls can change it.",
      rows: [],
    };
  if (/exception|attention|queue|pending|which orders/.test(text)) {
    const rows = queued(items);
    return {
      body: rows.length
        ? rows.length +
          " open. " +
          rows.filter(exception).length +
          " with differences or holds."
        : "No open orders.",
      rows,
    };
  }
  const matches = items.filter((r) =>
    [r.order, r.source.customer, r.source.sku].some((x) =>
      (" " + text.replace(/[?!,]/g, " ") + " ").includes(
        " " + x.toLowerCase() + " ",
      ),
    ),
  );
  if (!matches.length && /\b(?:PO|MAIL|DOC)[- ]?\d+|\b\d{3,}\b/i.test(message))
    return { body: "I couldn't find that order in this tab.", rows: [] };
  const r = matches[0] || current;
  if (
    !r ||
    (!matches.length &&
      !/selected|difference|quantity|price|this order|hold|status|why|mismatch/.test(
        text,
      ))
  )
    return {
      body: "Ask about this order, the review queue or an order number in this tab.",
      rows: [],
    };
  const change = difference(r)
    .map((k) => {
      const f = (o) => (k === "unitPrice" ? money(o[k]) : o[k]);
      return (
        label[k] +
        " is " +
        f(r.source) +
        " on the source and " +
        f(r.entry) +
        " in the entry."
      );
    })
    .join(" ");
  const check = r.validation
    ? Object.entries(r.validation.checks)
        .map(([k, v]) => k + " · " + v)
        .join(", ") + "."
    : "Registry check pending.";
  return {
    body:
      r.order +
      " · " +
      r.state +
      ". " +
      (change || "Entry matches the source.") +
      " Total difference " +
      money(variance(r)) +
      ". " +
      check,
    rows: matches.length ? matches : [r],
  };
}
function Assistant({ items, current, open, conversation, update }) {
  const [question, write] = useState("");
  const bottom = useRef();
  useEffect(() => {
    bottom.current.scrollIntoView({ block: "nearest" });
  }, [conversation]);
  function respond(q) {
    if (q.trim()) {
      update([
        ...conversation.slice(-19),
        { question: q, ...answer(q, items, current) },
      ]);
      write("");
    }
  }
  return (
    <>
      <p>
        Read-only answers from this tab. Responses reflect the order at the time
        you asked.
      </p>
      <div className="chat" role="log" aria-label="Replies">
        {conversation.map(({ question, body, rows }, i) => (
          <div key={i}>
            <strong>{question}</strong>
            <p>{body}</p>
            {rows.map((r) => (
              <button key={r.id} className="link" onClick={() => open(r)}>
                {r.order} · {r.source.customer} <ChevronRight />
              </button>
            ))}
          </div>
        ))}
        <span ref={bottom} />
      </div>
      <div className="suggestions">
        {["Which orders need attention?", "Explain the selected order"].map(
          (q) => (
            <button key={q} onClick={() => respond(q)}>
              {q}
            </button>
          ),
        )}
      </div>
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          respond(question);
        }}
      >
        <input
          aria-label="Question"
          autoComplete="off"
          maxLength={180}
          placeholder="Ask about an order…"
          value={question}
          onChange={(e) => write(e.target.value)}
        />
        <button
          className="primary"
          aria-label="Ask"
          disabled={!question.trim()}
        >
          <Send />
        </button>
      </form>
    </>
  );
}
export default function Workspace({
  items,
  current,
  intakePanel,
  reviewPanel,
  error,
  hasDraft,
  busy,
  selectRecord,
  navigate,
  view,
  catalog,
  source,
  approval,
  closeApproval,
}) {
  const [overlay, show] = useState(""),
    [compact, collapse] = useState(false),
    [query, search] = useState(""),
    [dark, theme] = useState(false),
    [conversation, update] = useState([]);
  const links = [
    ["Overview", House],
    ["Purchase orders", Box],
    ["Documents", File, hasDraft ? "Draft" : ""],
    ["Review queue", SquareCheck],
    ["History", History],
    ["Training registry", GraduationCap],
    ["Settings", Settings],
  ];
  const selected = view === "Order review" ? "Purchase orders" : view;
  const go = (name) => {
    show("");
    navigate(name);
  };
  const open = (r) => {
    selectRecord(r.id);
    go("Order review");
  };
  const find = () => {
    search("");
    show("Search workspace");
  };
  useEffect(() => {
    document.documentElement.dataset.mode = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    function key(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!approval) find();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [approval]);
  const queue = queued(items),
    issues = queue.filter(exception),
    featured =
      (current && exception(current) ? current : issues[0]) ||
      queue[0] ||
      current;
  const history = items
    .flatMap((r) => r.history.map((h) => ({ r, h })))
    .sort((a, b) => b.h.at.localeCompare(a.h.at));
  const results = items.filter((r) =>
    [r.order, r.source.customer, r.source.sku, r.state]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const recordsChanged = items.map((r) => r.id).join("/");
  useEffect(() => update([]), [recordsChanged]);
  return (
    <div className={"shell" + (compact ? " compact" : "")}>
      <aside>
        <div className="brand">
          <Layers />
          <span>ClaimsForge</span>
        </div>
        <Navigation
          links={links}
          current={selected}
          onSelect={go}
          compact={compact}
        />
        <div className="side-end">
          <Server />
          <span>Local sandbox</span>
          <button
            className="icon"
            aria-label={compact ? "Expand navigation" : "Collapse navigation"}
            onClick={() => collapse(!compact)}
          >
            <PanelLeft />
          </button>
        </div>
      </aside>
      <header>
        <button
          className="icon menu"
          aria-label="Open navigation"
          onClick={() => show("ClaimsForge")}
        >
          <Menu />
        </button>
        <strong className="small-brand">ClaimsForge</strong>
        <button className="search" aria-label="Search workspace" onClick={find}>
          <Search />
          <span>Search orders and customers…</span>
          <kbd>⌘ K</kbd>
        </button>
        <button
          aria-label="Ask assistant"
          onClick={() => show("Order assistant")}
        >
          <Sparkles />
          <span>Ask assistant</span>
        </button>
        <button
          className="primary upload"
          aria-label={hasDraft ? "Resume review" : "Upload document"}
          onClick={() => go("Documents")}
        >
          <Upload />
          <span>{hasDraft ? "Resume review" : "Upload document"}</span>
          <b>{hasDraft ? "Resume" : "Upload"}</b>
        </button>
      </header>
      <main>
        <h1 tabIndex={-1}>
          {view === "Overview" ? "Operations overview" : view}
        </h1>
        {view === "Overview" && (
          <>
            <p className="date">
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>
            <section className="brief">
              <h2>Review briefing</h2>
              <p>A look at orders that need your attention.</p>
              <Metrics
                values={[
                  ["Orders", items.length],
                  ["Exceptions", issues.length],
                  ["Approved", items.length - queue.length],
                ]}
              />
              <button className="primary" onClick={() => go("Review queue")}>
                Review queue <ArrowRight />
              </button>
            </section>
            <div className="split">
              <Orders
                rows={items.slice(0, 3)}
                open={open}
                overview
                viewAll={() => go("Purchase orders")}
              />
              {featured && (
                <Panel
                  className="feature"
                  title={
                    exception(featured) ? "Selected exception" : "Order summary"
                  }
                >
                  <h3>
                    {featured.order} · {featured.source.customer}
                  </h3>
                  <Summary r={featured} />
                  <button className="primary" onClick={() => open(featured)}>
                    Review order <ArrowRight />
                  </button>
                </Panel>
              )}
            </div>
          </>
        )}
        {["Purchase orders", "Review queue"].includes(view) && (
          <>
            <p>
              {view === "Review queue"
                ? "Open orders, with differences and holds first."
                : "Select an order to compare the source and proposed entry."}{" "}
              A difference can be visible before the registry check.
            </p>
            <Orders
              rows={view === "Review queue" ? queue : items}
              open={open}
            />
          </>
        )}
        {view === "Documents" && <div className="documents">{intakePanel}</div>}
        {view === "Order review" && current && (
          <>
            <button className="link back" onClick={() => go("Purchase orders")}>
              <ArrowLeft /> Purchase orders
            </button>
            {error && <p role="alert">{error}</p>}
            <div
              className={
                "split detail" + (exception(current) ? " flagged" : "")
              }
            >
              <div className="documents">{reviewPanel}</div>
              <div className="stack">
                <Panel title="Entry comparison">
                  <Summary r={current} />
                </Panel>
                <Activity r={current} />
              </div>
            </div>
          </>
        )}
        {view === "History" && (
          <Panel title="Decision history">
            {!history.length && (
              <p>No decisions yet. Check an order to create the first entry.</p>
            )}
            {history.map(({ r, h }, i) => (
              <button key={i} className="record" onClick={() => open(r)}>
                <strong>{r.order}</strong>
                <span>
                  {h.result} · {h.actor}
                </span>
                <small>{new Date(h.at).toLocaleTimeString()}</small>
                <ChevronRight />
              </button>
            ))}
          </Panel>
        )}
        {view === "Training registry" && (
          <Panel title="Contract prices">
            <p>
              Fictional records · {catalog.version}. These prices are maintained
              separately from imported orders.
            </p>
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Unit price</th>
                </tr>
              </thead>
              <tbody>
                {catalog.prices.map(([id, sku, price]) => (
                  <tr key={id + sku}>
                    <td>{catalog.customers.find((c) => c[0] === id)[1]}</td>
                    <td>{sku}</td>
                    <td>{money(price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h3>Existing orders</h3>
            {catalog.existing.map(([id, num]) => (
              <p key={num}>
                {num} · {catalog.customers.find((c) => c[0] === id)[1]}
              </p>
            ))}
          </Panel>
        )}
        {view === "Settings" && (
          <Panel title="Workspace preferences">
            <label className="toggle">
              <input
                type="checkbox"
                checked={dark}
                onChange={(e) => theme(e.target.checked)}
              />{" "}
              Dark workstation
            </label>
            <h3>Local sandbox</h3>
            <p>
              Only use fictional or redacted test data. Reloading clears all
              records, drafts, assistant messages and settings. Approvals are
              simulated. There is no connection to a private workspace.
            </p>
            <button onClick={() => show("Reset sandbox")}>Reset sandbox</button>
          </Panel>
        )}
        <footer>
          <span>
            <ShieldCheck />
            Synthetic workspace · Local processing · No live submissions
          </span>
          <a href={source} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a href="/notices.txt" target="_blank" rel="noreferrer">
            Notices
          </a>
        </footer>
      </main>
      {overlay && (
        <Modal
          title={overlay}
          kind={overlay === "Order assistant" ? "drawer" : ""}
          onClose={() => show("")}
          closeIcon={<X />}
        >
          {overlay === "ClaimsForge" && (
            <Navigation links={links} current={selected} onSelect={go} />
          )}
          {overlay === "Search workspace" && (
            <>
              <input
                autoFocus
                type="search"
                aria-label="Find orders"
                placeholder="Order ID, customer, SKU or status"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {results.length === 0 && <p>No matching orders.</p>}
              {results.map((r) => (
                <button className="record" key={r.id} onClick={() => open(r)}>
                  <strong>{r.order}</strong>
                  <span>{r.source.customer}</span>
                  <ChevronRight />
                </button>
              ))}
            </>
          )}
          {overlay === "Reset sandbox" && (
            <>
              <p>
                Remove all temporary records and drafts and restore the
                examples?
              </p>
              <button className="primary" onClick={() => location.reload()}>
                Reset and reload
              </button>
            </>
          )}
          {overlay === "Order assistant" && (
            <Assistant
              {...{ items, open, conversation, update }}
              current={view === "Overview" ? featured : current}
            />
          )}
        </Modal>
      )}
      {approval && (
        <Modal
          title="Confirm simulated approval"
          onClose={closeApproval}
          closeIcon={<X />}
        >
          <h3>
            {approval.order.order} · {approval.order.source.customer}
          </h3>
          <p>
            {approval.order.entry.quantity} × {approval.order.entry.sku} ·{" "}
            {money(total(approval.order.entry))}
          </p>
          <p>This records approval in this tab only. No order will be sent.</p>
          <div className="actions">
            <button onClick={closeApproval}>Cancel</button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => {
                closeApproval();
                approval.execute();
              }}
            >
              Confirm approval
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
