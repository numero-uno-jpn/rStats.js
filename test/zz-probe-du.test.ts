import { test } from "vitest";
import { writeFileSync } from "node:fs";
import { survfit } from "../src/index.js";
test("p", () => {
  const d = { time: [5, 8, 3, 12, 7, 9, 4, 11, 6, 10], st: ["dead", "alive", "dead", "dead", "lost", "alive", "dead", "dead", "alive", "dead"], g: ["a", "b", "a", "b", "a", "z", "b", "a", "b", "a"] };
  const r = survfit("Surv(time, st) ~ strata(g)", d, { levels: { st: ["alive", "dead"], g: ["a", "b"] } }) as any;
  const r2 = survfit("Surv(time, st) ~ g", d, { levels: { st: ["alive", "dead"], g: ["a", "b"] } }) as any;
  writeFileSync(process.env.PROBE_OUT!, JSON.stringify([r.dataUsage, r2.dataUsage], null, 1));
});
