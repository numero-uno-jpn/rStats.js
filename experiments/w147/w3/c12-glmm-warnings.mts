// W3 batch 2, UNRESOLVED-meta-2: rma.glmm's warnings in the fuzz cases, R's against rStats.js's (distinct pairs)
import { cases, nums } from "./fx.mts";
import { rmaGlmm } from "../../../src/entries/tests.js";
const cs = cases("fuzz1351-tests-meta");
const pairs = new Map<string, number[]>();
const DATA = ["ai", "bi", "ci", "di", "n1i", "n2i", "x1i", "t1i", "x2i", "t2i", "xi", "mi", "ni", "ti"];
cs.forEach((c, i) => {
  if (c.fn !== "rma.glmm" || c.r.error !== undefined) return;
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(c.opts)) o[k.replace(/\.(\w)/g, (_, a) => a.toUpperCase())] = Array.isArray(v) ? nums(v) : v;
  for (const k of DATA) if (c.input[k] !== undefined) o[k] = nums(c.input[k]);
  let js: string[];
  try { js = rmaGlmm(o as never).warnings; } catch (e) { js = ["ERROR " + (e as Error).message]; }
  const r = c.r.warnings.filter((w) => /yi\/vi|omitted|Recoded|Hessian/.test(w));
  const j = js.filter((w) => /yi\/vi|omitted|Recoded|Hessian/.test(w));
  const key = JSON.stringify(r) + " | " + JSON.stringify(j);
  pairs.set(key, [...(pairs.get(key) ?? []), i]);
});
for (const [k, v] of pairs) console.log(v.length, k, v.slice(0, 5).join(","));
