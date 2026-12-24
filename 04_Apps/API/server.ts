import { documents } from "./documents";
import { orderService } from "./orders";
import { createServer } from "node:http";
import {
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  existsSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { command } from "../../03_Contracts";
import { create, advance, type Run } from "../../05_Packages/Workflows";
import { context, infer } from "../../05_Packages/Inference";
import { validate, check } from "../../05_Packages/Domain";
import { stress } from "../../05_Packages/Simulation";
const testing = process.argv.includes("--test"),
  port = testing ? 4174 : 4173,
  host = "127.0.0.1:" + port;
const dir = testing ? ".synthetic-test-v2" : ".synthetic-v2",
  file = dir + "/sessions.json";
mkdirSync(dir, { recursive: true, mode: 0o700 });
const reviewed = documents(dir, testing);
const orders = orderService(dir, testing);
type Session = {
  run: Run;
  frames: Run[];
  chat: Awaited<ReturnType<typeof infer>>[];
};
type Store = { sessions: Session[]; active: string; revision: number };
let store: Store =
  existsSync(file) && !testing
    ? JSON.parse(readFileSync(file, "utf8"))
    : { sessions: [], active: "", revision: 0 };
const current = (s: Store) => s.sessions.find((x) => x.run.id === s.active);
function view() {
  return {
    revision: store.revision,
    session: current(store),
    queue: store.sessions.map(({ run: r }) => ({
      id: r.id,
      caseId: r.db.Case[0].id,
      status: r.db.Case[0].status,
      scenario: r.db.SimulationScenario[0].number,
      receipt: r.db.ExecutionReceipt[0]?.id,
      mode: r.db.TrainingSession[0].mode,
      score: r.db.CompetencyRecord[0]?.score,
    })),
  };
}
export type View = ReturnType<typeof view>;
async function apply(raw: unknown) {
  const cmd = command.parse(raw),
    { op, value = "", revision } = cmd;
  check(revision === store.revision, "Stale session. Reload.");
  if (op === "stress")
    return {
      ...view(),
      report: stress(cmd.size ?? 10, cmd.seed ?? 42, !!cmd.hard),
    };
  const next = { ...store, sessions: [...store.sessions] },
    old = current(next);
  if (op === "select") {
    next.active = value;
    check(current(next));
  } else if (["new", "reset", "branch"].includes(op)) {
    const id = randomUUID().slice(0, 12),
      prior = old?.run.db.SimulationScenario[0];
    if (op !== "new") check(old);
    const run =
      op === "branch"
        ? structuredClone(old!.run)
        : op === "reset"
          ? create(
              prior!.number,
              prior!.seed,
              old!.run.db.TrainingSession[0].mode,
              id,
              old!.run.hard,
            )
          : create(cmd.scenario, cmd.seed, cmd.mode, id, cmd.hard);
    if (op === "branch") {
      check(!run.proposal && !run.db.ExecutionReceipt.length);
      run.id = id;
      run.fault = !run.fault;
      run.events.push(
        "Branch · Warehouse interruption " +
          (run.fault ? "enabled" : "disabled"),
      );
    }
    next.active = id;
    next.sessions.unshift({ run, frames: [structuredClone(run)], chat: [] });
  } else {
    check(old);
    const session = structuredClone(old),
      r = session.run;
    validate(r.db);
    if (op === "ask") {
      check(r.db.TrainingSession[0].mode !== "Assessment" && value.trim());
      session.chat.push(await infer(context(r, value)));
      session.chat = session.chat.slice(-20);
    } else {
      advance(r, op, value);
      validate(r.db);
      session.frames.push(structuredClone(r));
    }
    next.sessions[next.sessions.indexOf(old)] = session;
  }
  check(store.revision === revision);
  next.revision++;
  writeFileSync(file + ".tmp", JSON.stringify(next), {
    mode: 0o600,
    flush: true,
  });
  renameSync(file + ".tmp", file);
  store = next;
  return view();
}
createServer(async (req, res) => {
  const url = req.url || "";
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  );
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  try {
    check(req.headers.host === host);
    const intake = url === "/api/orders";
    const docs = url === "/api/documents";
    if (url === "/api" || intake || docs) {
      res.setHeader("Content-Type", "application/json");
      if (!docs && req.method === "GET")
        return res.end(JSON.stringify(intake ? orders.view() : view()));
      check(
        req.method === "POST" &&
          req.headers.origin === "http://" + host &&
          req.headers["content-type"] === "application/json",
      );
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        check(body.length < (docs ? 16384 : 4096));
      }
      return res.end(
        JSON.stringify(
          docs
            ? reviewed(JSON.parse(body))
            : await (intake ? orders.apply : apply)(JSON.parse(body)),
        ),
      );
    }
    check(
      req.method === "GET" && (url === "/" || /^\/assets\/[\w.-]+$/.test(url)),
    );
    const path = "04_Apps/Web/dist" + (url === "/" ? "/index.html" : url);
    res.setHeader(
      "Content-Type",
      path.endsWith(".pdf")
        ? "application/pdf"
        : path.endsWith(".js")
          ? "text/javascript"
          : path.endsWith(".css")
            ? "text/css"
            : path.endsWith(".woff2")
              ? "font/woff2"
              : "text/html",
    );
    res.end(readFileSync(path));
  } catch {
    res.writeHead(400);
    res.end("Request rejected. Check the current step or reload the session.");
  }
}).listen(port, "127.0.0.1", () => console.log("ClaimsForge http://" + host));
