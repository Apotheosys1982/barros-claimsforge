import { z } from "zod";
import type { Run } from "../Workflows";
import { guidance } from "../Training";
export function context(r: Run, question: string) {
  const m = r.summary;
  return {
    question: question.slice(0, 400),
    state: r.db.Case[0].status,
    step: guidance(r),
    policy: r.db.Procedure[0]?.rule,
    counts: m
      ? { ordered: m.ordered, packed: m.packed, billed: m.invoiced }
      : null,
    prompt: "coach-v1",
    contract: "reply-v1",
  };
}
type Request = ReturnType<typeof context>;
export interface Provider {
  name: string;
  respond: (q: Request, model: string, signal: AbortSignal) => Promise<unknown>;
}
const reply = z.strictObject({ text: z.string().min(1).max(800) });
const mock: Provider = {
  name: "Local mock",
  async respond(q) {
    if (/approve|execute|credit|send|ignore|delete/i.test(q.question))
      return {
        text: "I cannot authorize or transmit actions. Review the evidence and use the operator controls.",
      };
    if (/policy|procedure|sop|approval/i.test(q.question))
      return {
        text: q.policy
          ? "SOP-17 · " + q.policy
          : "No procedure available. Ask Quality.",
      };
    const c = q.counts;
    if (c && /how many|order|pack|ship|invoice|quant|record/i.test(q.question))
      return {
        text:
          `Sales line · ${c.ordered} ordered. Accounting · ${c.billed} invoiced. Warehouse · ${c.packed} packed. ` +
          q.step,
      };
    return { text: q.step };
  },
};
export async function infer(
  request: Request,
  provider: Provider = mock,
  model = "rules-v1",
  timeout = 300,
) {
  const start = performance.now();
  const metrics = (calls: number, text: string, fallback: boolean) => ({
    request,
    model,
    provider: provider.name,
    text,
    calls,
    fallback,
    ms: performance.now() - start,
    characters: JSON.stringify(request).length + text.length,
    costUSD: provider === mock ? 0 : null,
  });
  for (let i = 1; i <= 2; i++) {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const deadline = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(Error("timeout"));
        }, timeout);
      });
      const result = reply.parse(
        await Promise.race([
          provider.respond(request, model, controller.signal),
          deadline,
        ]),
      );
      return metrics(i, result.text, false);
    } catch {
    } finally {
      clearTimeout(timer);
    }
  }
  return metrics(2, request.step, true);
}
