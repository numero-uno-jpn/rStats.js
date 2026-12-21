// W3 batch 4, reg-1: rStats.js's rlm stopped after its first iteration (maxit 1) on the seven cases, against R's records
// (R stops there near 1e-300: 42-rlm-scaled.txt), and rStats.js on the data times 2^k against R's rescaled fits
import { rlm } from "../../../src/entries/regression.js";
import { cases, nums, camelOptions } from "./fx.mts";
const rlms = cases("fuzz1351-regression-robust").filter((c) => c.fn === "rlm");
for (const i of [46, 98, 111, 124, 201, 203, 208]) {
  const c = rlms[i]!;
  const inp = c.input as Record<string, unknown>;
  const o: any = camelOptions(c.opts);
  if (Array.isArray(c.opts.init)) o.init = nums(c.opts.init);
  if (c.opts.weights !== undefined) o.weights = typeof c.opts.weights === "string" ? c.opts.weights : nums(c.opts.weights);
  const d: any = { y: nums(inp.y), x1: nums(inp.x1), x2: nums(inp.x2) };
  if (inp.w !== undefined) d.w = nums(inp.w);
  const fmt = (f: any): string => `coef ${Object.values(f.coefficients).map((v: any) => Number(v).toPrecision(10)).join(" ")} | s ${f.scale.toPrecision(10)} | conv ${f.converged} it ${f.iterations} | w ${(f.model.wtMethod === "case" ? f.workingWeights : f.robustWeights).map((v: number) => v.toPrecision(6)).join(" ")}`;
  const run = (lab: string, oo: any, dd: any = d): void => { try { console.log(`#${i}`, lab.padEnd(10), fmt(rlm("y ~ x1 + x2", dd, oo))); } catch (e) { console.log(`#${i}`, lab, "ERROR", (e as Error).message); } };
  const r = c.r.value as any;
  console.log(`#${i} R record  coef ${nums(r?.coefficients).map((v) => v.toPrecision(10)).join(" ")} | s ${nums(r?.s)[0]?.toPrecision(10)} | w ${nums(r?.w).map((v) => v.toPrecision(6)).join(" ")}`);
  run("as is", o);
  run("maxit 1", { ...o, maxit: 1 });
  const y = d.y.filter(Number.isFinite); const k = -Math.floor(Math.log2(Math.max(...y.map(Math.abs))));
  const dd = { ...d, y: d.y.map((v: number) => v * 2 ** k), x1: d.x1.map((v: number) => v * 2 ** k) };
  const oo = { ...o, ...(Array.isArray(o.init) ? { init: [o.init[0] * 2 ** k, o.init[1], o.init[2] * 2 ** k] } : {}) };
  try { const f: any = rlm("y ~ x1 + x2", dd, oo); const b = Object.values(f.coefficients) as number[]; console.log(`#${i} x2^${k}`.padEnd(14), `coef ${[b[0]! * 2 ** -k, b[1]!, b[2]! * 2 ** -k].map((v) => v.toPrecision(10)).join(" ")} | s ${(f.scale * 2 ** -k).toPrecision(10)} | conv ${f.converged} it ${f.iterations}`); } catch (e) { console.log(`#${i} x2^k ERROR`, (e as Error).message); }
}
