import { readFileSync } from "node:fs";
import { glmer } from "../../../src/models/glmer.ts";
import { glm } from "../../../src/models/glm.ts";
// the smallN glmer cases where glmer fails: is their fixed part separated (glm warns, coefficients far out)?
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
  try { glmer(c.input.formula, data as any, { family: "binomial", ...(c.input.nAGQ ? { nAGQ: Number(c.input.nAGQ) } : {}) } as any); continue; } catch { /* the failures */ }
  const fixed = c.input.formula.replace(/ \+ \(1 \| S\)/, "");
  const g = glm(fixed, data as any, { family: "binomial" });
  const gs = glm(fixed + " + S", data as any, { family: "binomial" });
  console.log(c.input.formula, "glm coef", g.coefficients.map((v) => +v.toFixed(2)), g.warnings, "| with S", gs.coefficients.map((v) => +v.toFixed(2)), gs.warnings.length);
}
