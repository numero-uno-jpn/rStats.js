import { readFileSync } from "node:fs";
import { glmer } from "../../../src/models/glmer.ts";
const cases = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as any[];
const seen = new Set<string>();
for (const c of cases) {
  const key = JSON.stringify(c.input);
  if (seen.has(key)) continue;
  seen.add(key);
  const data: Record<string, unknown[]> = {};
  for (const [k, v] of Object.entries(c.input.data as Record<string, string[]>)) {
    const nums = v.map((s) => (s === "NA" ? NaN : Number(s)));
    data[k] = nums.every((x, i) => !Number.isNaN(x) || v[i] === "NA") ? nums : v.map((s) => (s === "NA" ? null : s));
  }
  const t0 = performance.now();
  try {
    const f = glmer(c.input.formula, data as any, { family: "binomial", ...(c.input.nAGQ ? { nAGQ: Number(c.input.nAGQ) } : {}) } as any);
    console.log("OK ", c.fn, c.input.formula, "theta", f.theta, "R", c.theta, "crit", (f as any).deviance ?? "", "Rcrit", c.crit, (performance.now() - t0).toFixed(0) + "ms");
  } catch (e) {
    console.log("ERR", c.fn, c.input.formula, (e as Error).message.slice(0, 90), "R theta", c.theta, "crit", c.crit, JSON.stringify(c.input.data).slice(0, 300));
  }
}
