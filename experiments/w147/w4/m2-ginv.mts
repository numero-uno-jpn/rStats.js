import { glmer } from "../../../src/entries/mixed.js";
import { readFileSync } from "node:fs";
const e = JSON.parse(readFileSync("experiments/fuzz1351-gaps-mixed.json", "utf8"));
const nums = (v: unknown) => [v].flat().map((s) => (s === "NA" ? NaN : Number(s)));
const frame = (d: any) => { const o: any = {}; for (const [k, v] of Object.entries(d)) o[k] = k === "A" || k === "S" ? [v].flat() : nums(v); return o; };
const starts: Record<number, any> = { 39: { theta: [1e-4], fixef: [0.079728028, 0.016707406, 0.097669465, -0.094355214] }, 52: { theta: [0.21678372], fixef: [0.56568963, -0.03800664, -0.045767346] }, 88: { theta: [0.37320641], fixef: [-0.19236743, 0.074569097, -0.10849836] } };
for (const i of [39, 52, 88]) {
  const c = e.cases[i]; const o = c.opts;
  const base: any = { family: o.family, link: o.link };
  if (o.weights !== undefined) base.weights = Array.isArray(o.weights) ? nums(o.weights) : o.weights;
  if (o.offset !== undefined) base.offset = Array.isArray(o.offset) ? nums(o.offset) : o.offset;
  if (o.contrasts) base.contrasts = o.contrasts;
  if (o.levels) base.levels = o.levels;
  const d = frame(c.input.data);
  console.log(i, c.input.formula, JSON.stringify(o).slice(0, 200));
  console.log("  y range", Math.min(...d.yg), Math.max(...d.yg), "n", d.yg.length);
  for (const [label, extra] of [["as is", o.start ? { start: Object.fromEntries(Object.entries(o.start).map(([k, v]) => [k, nums(v)])) } : {}], ["no start", {}], ["R's estimates", { start: starts[i] }]] as const) {
    try { const f: any = glmer(c.input.formula, d, { ...base, ...extra }); console.log("  ", label, "ok", -2 * f.logLik, f.theta, f.fixef); } catch (err) { console.log("  ", label, String(err).slice(0, 120)); }
  }
}
