import Documents from "../../05_Packages/OrderReview/Documents.jsx";
async function localDocuments(_: string, data: { op: string; body: unknown }) {
  const res = await fetch("/api/documents", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ op: data.op, body: data.body }),
  });
  if (!res.ok)
    throw Error("Check the current document and refresh before retrying.");
  return res.json();
}
import { OrderIntake } from "./OrderIntake";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  PanelLeft,
  Settings,
  ChevronDown,
  ArrowUp,
  SlidersHorizontal,
  Layers,
  FileSearch,
  Search,
  ListChecks,
  FolderOpen,
  ArrowUpRight,
  Plus,
  Pause,
  Play,
  StepForward,
  Square,
  RotateCcw,
  CircleCheck,
  X,
  ShieldCheck,
  Inbox,
  BookOpen,
  History,
  ChevronRight,
} from "lucide-react";
import { Paper } from "./Paper";
import { version } from "../../package.json";
import "./style.css";
import type { View } from "../API/server";
import type { Run } from "../../05_Packages/Workflows";
import { guidance } from "../../05_Packages/Training";
import { names, code } from "../../07_SyntheticEnterprise";
import type { stress } from "../../05_Packages/Simulation";
const modes = [
  "Demonstration",
  "Guided training",
  "Independent practice",
  "Assessment",
  "Stress test",
];
function Mark() {
  return (
    <svg className="mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <g
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M2 12 20 4l18 8-18 8z" />
        <path d="m10 16-8 4 18 8 18-8-8-4M10 24l-8 4 18 8 18-8-8-4" />
      </g>
    </svg>
  );
}
function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="row dialogTitle">
          {title === "Purchase order intake" ? (
            <Inbox />
          ) : title === "Case history" ? (
            <History />
          ) : title === "Settings" ? (
            <Settings />
          ) : (
            <Layers />
          )}
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function Json({ data }: { data: unknown }) {
  return <pre>{JSON.stringify(data, null, 2)}</pre>;
}
function Evidence({ run }: { run: Run }) {
  const d = run.db;
  return (
    <>
      {Object.entries(d)
        .filter(
          ([k, rows]) =>
            rows.length &&
            !["SimulationScenario", "TrainingSession"].includes(k) &&
            (d.Case[0].order ||
              [
                "CustomerCorrespondence",
                "CustomerAccount",
                "Case",
                "ExecutionReceipt",
              ].includes(k)),
        )
        .map(([k, rows]) => (
          <details key={k}>
            <summary>
              {k === "RMA"
                ? "Credit Return Authorization"
                : k.replace(/([a-z])([A-Z])/g, "$1 $2")}{" "}
              · {rows.length}
            </summary>
            {k === "RMA" && (
              <small>
                This record shows whether a return was authorized for credit.
                Check the credit memo to see whether credit was issued.
              </small>
            )}
            {rows.map((v) => (
              <dl key={v.id}>
                {Object.entries(v).map(([key, val]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{String(val)}</dd>
                  </div>
                ))}
              </dl>
            ))}
          </details>
        ))}
    </>
  );
}
const steps: Record<string, string> = {
  RECEIVED: "Match account",
  IDENTIFIED: "Classify issues",
  CLASSIFIED: "Retrieve records",
  INVESTIGATING: "Reconcile quantities",
  EVIDENCE_VALIDATED: "Build proposal",
  ACTION_PROPOSED: "Check approval",
  APPROVED: "Check authorization",
  EXECUTING: "Create replacement",
  VERIFYING: "Verify result",
  RESOLVED: "Close case",
  EXECUTION_FAILED: "Check recovery",
};
function App() {
  const [view, setView] = useState<View>({
      revision: 0,
      queue: [],
      session: undefined,
    }),
    [home, setHome] = useState(true),
    [panel, setPanel] = useState(""),
    [orderId, setOrderId] = useState(""),
    [search, setSearch] = useState(""),
    [text, setText] = useState(""),
    [error, setError] = useState(""),
    [speed, setSpeed] = useState(1),
    [auto, setAuto] = useState(false),
    [scenario, setScenario] = useState(1),
    [mode, setMode] = useState(modes[0]),
    [seed, setSeed] = useState("42"),
    [hard, setHard] = useState(false),
    [size, setSize] = useState("22"),
    [answer, setAnswer] = useState(""),
    [frame, setFrame] = useState(-1),
    [report, setReport] = useState<ReturnType<typeof stress>>(),
    [busy, setBusy] = useState(false);
  const lock = useRef(false),
    bottom = useRef<HTMLDivElement>(null);
  const session = view.session,
    replay = frame >= 0,
    r = home ? undefined : replay ? session?.frames[frame] : session?.run,
    d = r?.db,
    c = d?.Case[0],
    state = c?.status || "",
    training = d?.TrainingSession[0],
    guided = training?.mode === modes[1],
    assessment = training?.mode === modes[3],
    manual = training && training.mode !== modes[0],
    m = r?.summary,
    receipt = d?.ExecutionReceipt[0],
    pending = state === "APPROVAL_PENDING",
    recover = state === "RECOVERY_PENDING",
    quiz = manual && state === "EVIDENCE_VALIDATED" && !r?.answered,
    hold = !!(receipt || pending || recover || quiz),
    sc = d?.SimulationScenario[0];
  async function send(op?: string, options: Record<string, unknown> = {}) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        "/api",
        op
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ op, revision: view.revision, ...options }),
            }
          : {},
      );
      if (!res.ok) throw Error(await res.text());
      const next = await res.json();
      setView(next);
      if (op === "stress") {
        setReport(next.report);
        setPanel("Workload results");
      }
      if (["new", "reset", "branch", "select"].includes(op || "")) {
        setFrame(-1);
        setHome(false);
        setPanel("");
        setText("");
        setAnswer("");
        window.scrollTo(0, 0);
      }
      return true;
    } catch (e) {
      setError(String(e));
      setAuto(false);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    void send();
  }, []);
  useEffect(() => {
    if (!auto || busy || panel || home) return;
    if ((replay && frame + 1 >= session!.frames.length) || (!replay && hold)) {
      setAuto(false);
      return;
    }
    const timer = setTimeout(
      () => (replay ? setFrame(frame + 1) : void send("step")),
      1100 / speed,
    );
    return () => clearTimeout(timer);
  }, [auto, view, speed, busy, frame, panel, home, hold]);
  useEffect(() => {
    if (r && !panel) {
      if (!pending && document.documentElement.scrollHeight - innerHeight < 105)
        window.scrollTo(0, 0);
      else bottom.current?.scrollIntoView({ block: "nearest" });
    }
  }, [r, panel, pending]);
  function open(name: string, documentId = "") {
    setError("");
    setOrderId(documentId);
    setSearch("");
    setAuto(false);
    setPanel(name);
  }
  function setup(choice = modes[0], n = 1) {
    setMode(choice);
    setScenario(n);
    open("Simulation setup");
  }
  async function start(n = scenario, choice = mode) {
    if (choice === modes[4]) {
      await send("stress", { size: Number(size), seed: Number(seed), hard });
      return;
    }
    if (
      await send("new", { scenario: n, mode: choice, seed: Number(seed), hard })
    )
      setAuto(choice === modes[0]);
  }
  function stop() {
    setHome(true);
    setAuto(false);
    setPanel("");
    setText("");
    setFrame(-1);
    setError("");
  }
  async function submit() {
    const q = text.trim().toLowerCase();
    if (!q) return;
    if (
      /^(help|how does (this|claimsforge) work|what (can you do|is claimsforge))\??$/.test(
        q,
      )
    ) {
      open("Settings");
      setText("");
      return;
    }
    const docId = q.match(/\b(?:mail|edi)-\d+\b/i)?.[0].toUpperCase();
    if (
      !/approve|execute|send|transmit|production/.test(q) &&
      (docId ||
        /\b(edi|purchase orders?|po|order intake|order entry|ocr)\b/.test(q))
    ) {
      open("Purchase order intake", docId);
      setText("");
      return;
    }
    if (r) {
      if (
        /^(review |show |open )?(evidence|records|invoice|transactions)$/.test(
          q,
        )
      )
        open("Source records");
      else if (/^(trace|receipt|audit)$/.test(q)) open("Execution trace");
      else if (q === "pause") setAuto(false);
      else if (q === "resume" && !hold) setAuto(true);
      else if (q === "step" && !hold) await send("step");
      else if (assessment)
        setError(
          "Coaching is off during assessment. Try “records” or “trace”.",
        );
      else if (await send("ask", { value: text })) setText("");
      return;
    }
    if (/approve|execute|send|transmit|production/.test(q)) {
      setError(
        "Only synthetic investigations are available. Use the inline controls to approve a proposal.",
      );
      return;
    }
    if (/\b(inbox|investigate a claim)\b/.test(q)) {
      open("Unified inbox");
      return;
    }
    if (/history|cases|^review$|review existing/.test(q)) {
      open("Case history");
      return;
    }
    const match = q.match(/(?:demo[- ]?|scenario )0*(\d+)/);
    const n = match
      ? Number(match[1])
      : /missing (order|reference)/.test(q)
        ? 2
        : /invoice review|duplicate invoice|billing/.test(q)
          ? 14
          : /duplicate/.test(q)
            ? 3
            : /invoice/.test(q)
              ? 4
              : /stock|inventory/.test(q)
                ? 5
                : /credit/.test(q)
                  ? 6
                  : /interrupt|timeout/.test(q)
                    ? 7
                    : /multi/.test(q)
                      ? 8
                      : /procedure/.test(q)
                        ? 9
                        : /attachment/.test(q)
                          ? 10
                          : /missing shipment|never arrived/.test(q)
                            ? 11
                            : 1;
    if (
      n < 1 ||
      n > names.length ||
      (!match &&
        !/simulat|claim|train|demo|investigate|ship|quantit|receiv|order|short|practice|assess|stress/.test(
          q,
        ) &&
        n === 1)
    ) {
      setError(
        "Try “Investigate a short shipment”, “Train me” or “Review cases”. Only synthetic examples are supported.",
      );
      return;
    }
    const choice = /train|guid/.test(q)
      ? 1
      : /practice/.test(q)
        ? 2
        : /assess/.test(q)
          ? 3
          : /stress/.test(q)
            ? 4
            : 0;
    setScenario(n);
    setMode(modes[choice]);
    await start(n, modes[choice]);
  }
  const composer = (
    <div className="composer">
      <textarea
        value={text}
        maxLength={400}
        aria-label="Instruction"
        placeholder={
          r
            ? "Ask a question or give an instruction…"
            : "Describe a task or ask a question…"
        }
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void submit();
          }
        }}
      />
      <div className="row">
        <button aria-label="Open tools" onClick={() => open("Tools")}>
          <Plus />
        </button>
        <button
          aria-label="Simulation options"
          onClick={() =>
            setup(r ? training!.mode : mode, sc?.number || scenario)
          }
        >
          <SlidersHorizontal />
        </button>
        {!r && (
          <button
            className="intakeLink"
            aria-label="Open purchase order intake"
            onClick={() => open("Purchase order intake")}
          >
            <Inbox />
            <span>Purchase order intake</span>
          </button>
        )}
        <button
          className="send"
          disabled={busy || !text.trim()}
          aria-label="Send"
          onClick={() => void submit()}
        >
          <ArrowUp />
        </button>
      </div>
    </div>
  );
  const speedControl = (
    <select
      aria-label="Playback speed"
      value={speed}
      onChange={(e) => setSpeed(+e.target.value)}
    >
      {[0.5, 1, 2, 4].map((v) => (
        <option key={v} value={v}>
          {v}×
        </option>
      ))}
    </select>
  );
  const actions = [
    { label: "Run a simulation", Icon: Layers, fn: () => setup() },
    {
      label: "Investigate a claim",
      Icon: FileSearch,
      fn: () => open("Unified inbox"),
    },
    {
      label: "Start guided training",
      Icon: BookOpen,
      fn: () => setup(modes[1]),
    },
    {
      label: "Review existing cases",
      Icon: FolderOpen,
      fn: () => open("Case history"),
    },
  ];
  const filtered =
    panel === "Case history"
      ? view.queue.filter((x) =>
          [
            x.caseId,
            code(x.scenario),
            names[x.scenario - 1],
            x.mode,
            x.status.replaceAll("_", " "),
            x.receipt,
          ]
            .join(" ")
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
        )
      : [];
  const title = sc ? names[sc.number - 1] : "";
  return (
    <>
      <header>
        <button aria-label="Case history" onClick={() => open("Case history")}>
          <PanelLeft />
        </button>
        <button className="brand" onClick={stop}>
          <Mark />
          ClaimsForge
        </button>
        <button className="env" aria-label="Simulation" onClick={() => setup()}>
          <i />
          Simulation
          <ChevronDown />
        </button>
        <button aria-label="Settings" onClick={() => open("Settings")}>
          <Settings />
        </button>
      </header>
      {error && (
        <div role="alert">
          {error}
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}
      {!r || !d || !c || !sc ? (
        <main className="welcome">
          <div className="intro">
            <Paper />
            <h1>
              What would you like to <em>work on?</em>
            </h1>
            <p>
              Investigate a claim, verify a purchase order, or practice a
              workflow.
            </p>
          </div>
          {composer}
          <div className="shortcuts">
            {actions.map(({ label, Icon, fn }) => (
              <button key={label} onClick={fn}>
                <Icon />
                {label}
                <ArrowUpRight />
              </button>
            ))}
          </div>
          <p className="notice">
            <ShieldCheck />
            Synthetic environment · Live transactions disabled
          </p>
        </main>
      ) : (
        <main className="work">
          <div className="toolbar row">
            <b>{replay ? "Replay" : training?.mode}</b>
            <button
              disabled={
                !!(
                  (!replay && hold) ||
                  (replay && frame === session!.frames.length - 1)
                )
              }
              aria-label={auto ? "Pause" : "Resume"}
              onClick={() => setAuto(!auto)}
            >
              {auto ? <Pause /> : <Play />}
            </button>
            <button
              aria-label="Step forward"
              disabled={
                busy ||
                (!replay && hold) ||
                (replay && frame === session!.frames.length - 1)
              }
              onClick={() => {
                setAuto(false);
                replay ? setFrame(frame + 1) : void send("step");
              }}
            >
              <StepForward />
            </button>
            {speedControl}
            <button
              aria-label="Reset"
              onClick={() => {
                setAuto(false);
                void send("reset");
              }}
            >
              <RotateCcw />
            </button>
            <button aria-label="Stop" onClick={stop}>
              <Square />
            </button>
          </div>
          <div className="caseTitle">
            <small>
              {sc.id} · {c.id}
            </small>
            <h1>{title}</h1>
          </div>
          <div className="report">
            <small>Customer report</small>
            <p>{d.CustomerCorrespondence[0].text}</p>
          </div>
          <div className="box caseProgress">
            <div className="progressHead">
              <ListChecks />
              <h2>Investigation</h2>
            </div>
            {c.account && (
              <div className="check">
                <CircleCheck />
                {d.CustomerAccount[0].name} {c.order && " · " + c.order}
              </div>
            )}
            {d.CaseIssue.map((i) => (
              <div className="check" key={i.id}>
                <FileSearch />
                {i.kind} issue · {i.status}
              </div>
            ))}
            <div className="check" aria-live="polite">
              {state === "INVESTIGATING"
                ? "Retrieving purchase, sales, invoice and warehouse records…"
                : r.events.at(-1)?.split(" · ").slice(1).join(" · ")}
            </div>
            <div className="row wrap">
              <button onClick={() => open("Source records")}>
                <BookOpen />
                Review evidence
              </button>
              <button onClick={() => open("Execution trace")}>
                <History />
                Execution trace
              </button>
            </div>
          </div>
          {m && (
            <section className="reconciliation" aria-label="Source records">
              <h2>Source records</h2>
              <div className="counts">
                {[
                  ["Ordered", m.ordered],
                  ["Invoiced", m.invoiced],
                  ["Packed", m.packed],
                ].map(([k, v]) => (
                  <div key={k}>
                    {k}
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>
              <div className="stages">
                <span>Shipped · {m.shipped ?? "Unknown"}</span>
                <span>Delivered · {m.delivered ?? "Unknown"}</span>
                <span>Reported received · {m.received ?? "Unknown"}</span>
              </div>
            </section>
          )}
          {r.proposal && (
            <div className="box proposal" aria-live="polite">
              <div className="row">
                <h2>
                  {d.ReplacementOrder.length
                    ? "Replacement order"
                    : "Proposed replacement"}
                </h2>
                <small className={pending ? "amber" : ""}>
                  {pending ? "Approval required" : state.replaceAll("_", " ")}
                </small>
              </div>
              <div className="numbers">
                {["Ordered", "Packed", "Replacement"].map((label, i) => (
                  <div key={label}>
                    {label}
                    <strong>
                      {
                        [
                          m?.ordered,
                          m?.packed,
                          r.proposal!.parameters.quantity,
                        ][i]
                      }
                    </strong>
                  </div>
                ))}
              </div>
              <p className="reason">
                SOP-17 supports replacing {r.proposal.parameters.quantity}{" "}
                {r.proposal.parameters.quantity === 1 ? "unit" : "units"} at no
                charge.
              </p>
              {pending && !replay && (
                <div className="row wrap">
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={async () => {
                      if (await send("approve")) setAuto(!manual);
                    }}
                  >
                    Approve simulation
                  </button>
                  <button
                    className="outline"
                    onClick={() => open("Source records")}
                  >
                    Review evidence
                  </button>
                  <button onClick={() => send("deny")}>Decline</button>
                </div>
              )}
            </div>
          )}
          {r.draft && (
            <div className="box">
              <small>Customer draft · Unsent</small>
              <p>{r.draft}</p>
            </div>
          )}
          {guided && !receipt && (
            <p className="guide">Instructor (local mock) · {guidance(r)}</p>
          )}
          {!replay && quiz && (
            <form
              className="box"
              onSubmit={(e) => {
                e.preventDefault();
                void send("answer", { value: answer });
                setAnswer("");
              }}
            >
              <label>
                How many units should be replaced?
                <input
                  required
                  type="number"
                  min="0"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                />
              </label>
              <button className="primary">Check answer</button>
            </form>
          )}
          {manual && r.feedback && !r.proposal && <p>{r.feedback}</p>}
          {!replay && recover && (
            <button
              className="primary"
              onClick={async () => {
                if (await send("recover")) setAuto(!manual);
              }}
            >
              Resume from checkpoint
            </button>
          )}
          {!replay && !hold && !auto && (
            <button
              className="primary"
              disabled={busy}
              onClick={() => send("step")}
            >
              {steps[state] || "Continue"}
              <ChevronRight />
            </button>
          )}
          {receipt && (
            <div className="box">
              <h2>
                {receipt.verified
                  ? "Expected outcome verified"
                  : "Outcome differs from reference"}
              </h2>
              <p>
                {state.replaceAll("_", " ")} · {receipt.id}
              </p>
              {d.CompetencyRecord.map((x) => (
                <p key={x.id}>
                  Knowledge check · {x.score}/100 · {training?.errors} errors
                </p>
              ))}
              <details>
                <summary>Execution receipt</summary>
                <Json data={receipt} />
              </details>
              {!replay && (
                <button
                  onClick={() => {
                    setFrame(0);
                    setAuto(true);
                  }}
                >
                  <History />
                  Replay session
                </button>
              )}
            </div>
          )}
          {replay ? (
            <div className="row">
              <input
                aria-label="Replay frame"
                type="range"
                min={0}
                max={session!.frames.length - 1}
                value={frame}
                onChange={(e) => {
                  setAuto(false);
                  setFrame(+e.target.value);
                }}
              />
              <button
                onClick={() => {
                  setAuto(false);
                  setFrame(-1);
                }}
              >
                Exit replay
              </button>
            </div>
          ) : (
            <>
              {session?.chat.map((v, i) => (
                <div key={i}>
                  <div className="bubble">{v.request.question}</div>
                  <p>Local mock · {v.text}</p>
                </div>
              ))}
              <div className="dock">{composer}</div>
            </>
          )}
          <div ref={bottom} />
        </main>
      )}
      {home && (
        <footer>
          BARROS <span>/</span> ClaimsForge v{version}
        </footer>
      )}
      {panel && (
        <Modal key={panel} title={panel} close={() => setPanel("")}>
          {panel === "Simulation setup" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void start();
              }}
            >
              <label>
                Operating mode
                <select value={mode} onChange={(e) => setMode(e.target.value)}>
                  {modes.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              {mode === modes[4] ? (
                <label>
                  Cases · sequential
                  <input
                    type="number"
                    required
                    min="1"
                    max="200"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                  />
                </label>
              ) : (
                <label>
                  Scenario
                  <select
                    value={scenario}
                    onChange={(e) => setScenario(+e.target.value)}
                  >
                    {names.map((x, i) => (
                      <option key={x} value={i + 1}>
                        {code(i + 1)} · {x}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="row">
                <label>
                  Seed
                  <input
                    type="number"
                    required
                    min="0"
                    max="999999"
                    value={seed}
                    onChange={(e) => setSeed(e.target.value)}
                  />
                </label>
                <label>
                  Difficulty
                  <select
                    value={Number(hard)}
                    onChange={(e) => setHard(!!+e.target.value)}
                  >
                    <option value="0">Standard</option>
                    <option value="1">Interrupt write</option>
                  </select>
                </label>
              </div>
              {mode !== modes[4] && <label>Playback speed{speedControl}</label>}
              <p>
                {mode === modes[4]
                  ? "Isolated batches use scripted operator decisions."
                  : "Synthetic records only. Replacement requires your approval."}
              </p>
              <button className="primary" disabled={busy}>
                <Play />
                Start
              </button>
            </form>
          )}
          {panel === "Settings" && (
            <>
              <p>
                <ShieldCheck /> Synthetic environment · Loopback only
              </p>
              <p>
                ClaimsForge v{version} uses deterministic assistance and local
                CognitionForge order checks. Live integrations, outbound
                messages and production execution are disabled.
              </p>
              <p>
                Investigate a short shipment, compare source documents or
                practice a decision. The assistant understands a limited set of
                commands.
              </p>
              <details>
                <summary>What can I ask?</summary>
                <p>
                  From home, try “Investigate scenario 7”, “Review cases” or
                  “Verify MAIL-02”. During an investigation, ask “Which policy
                  applies?” or enter “records” or “trace”. Assessment turns
                  coaching off.
                </p>
                <p>
                  Order intake uses CognitionForge 0.1.0-rc.10 with prepared EDI
                  and OCR examples. Every submission requires an explicit
                  operator action.
                </p>
              </details>
              <label>Playback speed{speedControl}</label>
              <button onClick={() => setup()}>Configure simulation</button>
            </>
          )}
          {panel === "Purchase order intake" && (
            <>
              <button className="list" onClick={() => open("Scan documents")}>
                <FileSearch />
                Scan or import a purchase order
              </button>
              <small>Synthetic EDI and extraction examples</small>
              <OrderIntake initialDocument={orderId} />
            </>
          )}
          {panel === "Scan documents" && (
            <Documents
              standalone
              app={{ id: "claimsforge", ops: ["import", "inspect", "approve"] }}
              api={localDocuments}
            />
          )}
          {panel === "Tools" && (
            <>
              <button
                className="list"
                onClick={() => open("Purchase order intake")}
              >
                <Inbox />
                Purchase order intake
              </button>
              <button className="list" onClick={() => open("Scan documents")}>
                <FileSearch />
                Scan documents
              </button>
              {actions.map((a) => (
                <button className="list" key={a.label} onClick={a.fn}>
                  <a.Icon />
                  {a.label}
                </button>
              ))}
              {r && !receipt && !replay && (
                <>
                  {!d?.ReplacementOrder.length && !r.fault && (
                    <button
                      className="list"
                      onClick={() => {
                        void send("inject");
                        open("");
                      }}
                    >
                      Inject warehouse timeout
                    </button>
                  )}
                  {!r.proposal && (
                    <button className="list" onClick={() => send("branch")}>
                      Branch with interruption {r.fault ? "off" : "on"}
                    </button>
                  )}
                </>
              )}
            </>
          )}
          {panel === "Case history" && (
            <>
              <p>
                {view.queue.length} sessions ·{" "}
                {
                  view.queue.filter((x) => x.status === "APPROVAL_PENDING")
                    .length
                }{" "}
                pending approvals ·{" "}
                {
                  view.queue.filter((x) => x.receipt && x.status !== "CLOSED")
                    .length
                }{" "}
                exceptions
              </p>
              <button onClick={() => open("Unified inbox")}>
                <Inbox />
                Open synthetic inbox
              </button>
              {!view.queue.length ? (
                <p>
                  No saved cases yet. Start a simulation or choose a customer
                  report from the inbox.
                </p>
              ) : (
                <>
                  <label className="caseSearch">
                    <Search />
                    <input
                      type="search"
                      aria-label="Search cases"
                      placeholder="Search by case, scenario or status"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                  {!filtered.length && <p>No matching cases.</p>}
                </>
              )}
              {filtered.map((x) => (
                <button
                  className="list"
                  key={x.id}
                  onClick={() => send("select", { value: x.id })}
                >
                  {names[x.scenario - 1]} · {x.caseId}
                  <small>
                    {code(x.scenario)} · {x.mode} ·{" "}
                    {x.status.replaceAll("_", " ")} {x.receipt}{" "}
                    {x.score !== undefined && x.score + "/100"}
                  </small>
                </button>
              ))}
            </>
          )}
          {panel === "Unified inbox" && (
            <>
              <button
                className="list"
                onClick={() => open("Purchase order intake")}
              >
                <Inbox />
                Purchase order intake
                <small>Verify EDI and shared inbox orders</small>
              </button>
              {names.map((x, i) => (
                <button
                  key={x}
                  className="list"
                  onClick={() => start(i + 1, modes[0])}
                >
                  {x}
                  <small>{code(i + 1)} · Lumen Research Lab</small>
                </button>
              ))}
            </>
          )}
          {panel === "Source records" && r && <Evidence run={r} />}
          {panel === "Execution trace" && r && (
            <>
              <p>
                {r.id} · {state} · Seed {sc?.seed}
              </p>
              {r.events.map((e, i) => (
                <p key={i}>
                  {i} · {e}
                </p>
              ))}
              <Json
                data={{
                  clock: r.tick,
                  scheduled: r.schedule,
                  proposal: r.proposal,
                  validation: m,
                  receipt,
                  requests: replay ? [] : session?.chat,
                }}
              />
            </>
          )}
          {panel === "Workload results" && report && (
            <>
              <p>
                {report.terminal} terminal outcomes · {report.errors} unexpected
                · {report.perSecond.toFixed(1)} cases/s
              </p>
              <Json data={report} />
            </>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
