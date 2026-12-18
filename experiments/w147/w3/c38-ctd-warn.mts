// W3 batch 3 (Ctd-2, case 86): which rule gives R's "no non-missing arguments to max" of SeSpPPVNPV with iid?
// A (rStats.js's): a single time or a time without a case; B: a single time or a time before every observed time
// (of the subjects with a marker)
import { cases, nums } from "./fx.mts";
const cs = cases("fuzz1351-tests-Ctdroc");
let n = 0; const tally: Record<string, number> = {};
cs.forEach((c, i) => {
  if (c.fn !== "SeSpPPVNPV" || !(c.opts as any).iid || c.r.error !== undefined) return;
  const inp = c.input as any; const T = nums(inp.T), d = nums(inp.delta), m = nums(inp.marker);
  const keep = T.map((_, k) => !Number.isNaN(m[k]!) && !Number.isNaN(T[k]!) && !Number.isNaN(d[k]!));
  const times = nums((c.opts as any).times ?? []);
  const cause = Number((c.opts as any).cause ?? 1);
  const tk = T.filter((_, k) => keep[k]), dk = d.filter((_, k) => keep[k]);
  const single = times.length === 1;
  const ruleA = single || times.some((t) => !tk.some((v, k) => v <= t && dk[k] === cause));
  const ruleB = single || times.some((t) => !tk.some((v) => v <= t));
  const rw = (c.r.warnings ?? []).some((w) => /no non-missing arguments to max/.test(w));
  const key = `R ${rw} A ${ruleA} B ${ruleB}`; tally[key] = (tally[key] ?? 0) + 1; n++;
  if (rw !== ruleB) console.log("B misses", i, JSON.stringify({ T: tk, d: dk, times, cause, axes: c.axes }));
});
console.log(n, tally);
