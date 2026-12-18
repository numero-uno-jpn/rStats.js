import { glmer } from "../../../src/entries/mixed.js";
import { readFileSync } from "node:fs";
const e = JSON.parse(readFileSync("experiments/fuzz1351-gaps-mixed.json", "utf8"));
const nums = (v: unknown) => [v].flat().map((s) => (s === "NA" ? NaN : Number(s)));
const frame = (d: any) => { const o: any = {}; for (const [k, v] of Object.entries(d)) o[k] = k === "A" || k === "S" ? [v].flat() : nums(v); return o; };
for (const i of process.argv.slice(2).map(Number)) {
  const c = e.cases[i]; const o = c.opts; const d = frame(c.input.data);
  const base: any = { family: o.family ?? "binomial", ...(o.link ? { link: o.link } : {}) };
  if (o.weights !== undefined) base.weights = Array.isArray(o.weights) ? nums(o.weights) : o.weights;
  if (o.offset !== undefined) base.offset = Array.isArray(o.offset) ? nums(o.offset) : o.offset;
  if (o.contrasts) base.contrasts = o.contrasts;
  if (o.levels) base.levels = o.levels;
  const r = c.r.value;
  const st = o.start ? Object.fromEntries(Object.entries(o.start).map(([k, v]) => [k, nums(v)])) : undefined;
  const runs: [string, any][] = [["as case", st ? { start: st } : {}], ["no start", {}], ["R's estimates", { start: { theta: nums(r.theta), fixef: nums(r.fixef) } }]];
  console.log(i, base.family, base.link, "R crit", Number(r.crit), "theta", nums(r.theta));
  for (const [label, extra] of runs) {
    try { const f: any = glmer(c.input.formula, d, { ...base, ...extra }); console.log("  ", label, (-2 * f.logLik).toPrecision(12), f.theta.map((t: number) => t.toPrecision(8))); } catch (err) { console.log("  ", label, String(err).slice(0, 100)); }
  }
}
