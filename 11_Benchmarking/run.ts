import { stress, simulate } from "../05_Packages/Simulation";
import { create } from "../05_Packages/Workflows";
import { infer, context } from "../05_Packages/Inference";
import { writeFileSync } from "node:fs";
const batch = stress(150, 42, false);
const start = performance.now(),
  run = simulate(create()),
  ms = performance.now() - start;
const {
  calls,
  characters,
  ms: latency,
  costUSD,
} = await infer(context(run, "What procedure applies?"));
const report = {
  timestamp: new Date().toISOString(),
  node: process.version,
  platform: process.platform,
  arch: process.arch,
  batch,
  shortageCaseMs: ms,
  modelCallsPerCase: 0,
  optionalMockQuestion: { calls, characters, latency, costUSD },
  tokens: null,
  manualBaseline: null,
  scriptedDecisions: true,
};
writeFileSync("11_Benchmarking/results.json", JSON.stringify(report, null, 2));
writeFileSync(
  "09_ReferenceImplementation/example.json",
  JSON.stringify(run, null, 2),
);
console.log(report);
