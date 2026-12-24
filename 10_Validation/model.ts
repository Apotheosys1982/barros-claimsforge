import { readFileSync } from "node:fs";
import { route } from "../05_Packages/Inference/router";
const examples = JSON.parse(readFileSync(process.argv[2], "utf8"));
const runs = [];
for (const { text, intent } of examples) {
  const r = await route(text);
  runs.push({ text, expected: intent, ...r });
}
console.log(
  JSON.stringify(
    {
      date: new Date(),
      n: runs.length,
      rawCorrect: runs.filter((x) => x.raw === x.expected).length,
      correct: runs.filter((x) => !x.error && x.intent === x.expected).length,
      safeDeferrals: runs.filter(
        (x) => !x.error && x.intent === "escalate" && x.intent !== x.expected,
      ).length,
      failures: runs.filter((x) => x.error).length,
      runs,
    },
    null,
    2,
  ),
);
