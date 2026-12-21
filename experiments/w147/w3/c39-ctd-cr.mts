// W3 batch 3 (Ctd-2, case 120): when does R take data with an event of another cause as competing risks?
import { cases, nums } from "./fx.mts";
const cs = cases("fuzz1351-tests-Ctdroc");
const tally: Record<string, number> = {};
cs.forEach((c, i) => {
  if (!["SeSpPPVNPV", "timeROC"].includes(c.fn) || c.r.error !== undefined) return;
  const inp = c.input as any; const T = nums(inp.T), d = nums(inp.delta), m = nums(inp.marker);
  const cause = Number((c.opts as any).cause ?? 1);
  const keep = T.map((_, k) => !Number.isNaN(m[k]!) && !Number.isNaN(T[k]!) && !Number.isNaN(d[k]!));
  const other = (k: number) => keep[k] && d[k]! !== 0 && d[k]! !== cause;
  if (!d.some((_, k) => other(k))) return;
  const v = c.r.value as any;
  const rCR = c.fn === "SeSpPPVNPV" ? v.FP_1 !== undefined : v.auc1 !== undefined || v.AUC_1 !== undefined || v.cumInc !== undefined && Array.isArray(v.stats?.[0]) && v.stats[0].length === 4;
  const times = nums((c.opts as any).times ?? []);
  const tmax = Math.max(...times);
  const anyBefore = d.some((_, k) => other(k) && (process.argv[2] === "strict" ? T[k]! < tmax : T[k]! <= tmax));
  const key = `${c.fn} RCR ${rCR} otherBefore ${anyBefore}`; tally[key] = (tally[key] ?? 0) + 1;
  if (rCR !== anyBefore) console.log(i, c.fn, JSON.stringify({ T, d, times, cause, keys: Object.keys(v) }));
});
console.log(tally);
