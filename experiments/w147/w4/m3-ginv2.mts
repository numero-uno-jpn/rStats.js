import { glmer, } from "../../../src/entries/mixed.js";
import { glm } from "../../../src/entries/tests.js";
import { readFileSync } from "node:fs";
const e = JSON.parse(readFileSync("experiments/fuzz1351-gaps-mixed.json", "utf8"));
const nums = (v: unknown) => [v].flat().map((s) => (s === "NA" ? NaN : Number(s)));
const frame = (d: any) => { const o: any = {}; for (const [k, v] of Object.entries(d)) o[k] = k === "A" || k === "S" ? [v].flat() : nums(v); return o; };
for (const i of [39, 52, 88]) {
  const c = e.cases[i]; const o = c.opts; const d = frame(c.input.data);
  const off = o.offset === undefined ? undefined : Array.isArray(o.offset) ? nums(o.offset) : d[o.offset];
  const w = o.weights === undefined ? undefined : Array.isArray(o.weights) ? nums(o.weights) : d[o.weights];
  try { const g: any = glm("yg ~ x + A", d, { family: "gaussian", link: "inverse", ...(off ? { offset: off } : {}), ...(w ? { weights: w } : {}) }); console.log(i, "glm", g.coefficients, g.converged, g.iter, "eta range", Math.min(...g.linearPredictors), Math.max(...g.linearPredictors)); } catch (err) { console.log(i, "glm", String(err)); }
  for (const nAGQ of [0, 1]) {
    try { const f: any = glmer(c.input.formula, d, { family: "gaussian", link: "inverse", nAGQ, ...(off ? { offset: off } : {}), ...(w ? { weights: w } : {}) }); console.log(i, "nAGQ", nAGQ, "ok", f.theta, f.fixef); } catch (err) { console.log(i, "nAGQ", nAGQ, String(err).slice(0, 100)); }
  }
  try { const f: any = glmer(c.input.formula, d, { family: "gaussian", link: "inverse", ...(w ? { weights: w } : {}) }); console.log(i, "no offset ok", f.theta, f.fixef); } catch (err) { console.log(i, "no offset", String(err).slice(0, 100)); }
}
