// pDunnettUpper by the trapezoidal rule against the adaptive integration of 1.51.1 (OLD: its file): the values and the times
import { pDunnettUpper as now } from "../../src/htest/dunnett.js";
import { pDunnettUpper as old } from "OLD";
import { runif, setSeed } from "../../src/index.js";
setSeed(Number(process.argv[2] ?? 1));
const u = (): number => runif(1)[0]!, end = Date.now() + 45000;
const worst: { rel: number; what: string }[] = [], times = [0, 0], most = [0, 0];
let n = 0, nan = 0;
const nans: string[] = [];
while (Date.now() < end) {
  const m = 1 + Math.floor(u() * 9), kind = Math.floor(u() * 4), control = 2 + Math.floor(u() * 30);
  const lambda = Array.from({ length: m }, () => (kind === 0 ? 0.5 : kind === 3 ? 0.97 + 0.0299 * u() : (() => { const k = 2 + Math.floor(u() * (kind === 1 ? 30 : 300)); return k / (k + control); })()));
  const df = [1, 2, 3, 5, 8, 15, 40, 200, 5000, 1e6, Infinity][Math.floor(u() * 11)]!, two = u() < 0.5, c = (u() < 0.2 ? 30 : u() < 0.1 ? 0.01 : 5) * (two ? u() : 2 * u() - 1);
  const t0 = performance.now(), a = now(c, lambda, df, two), t1 = performance.now(), b = old(c, lambda, df, two), t2 = performance.now();
  n++; times[0]! += t1 - t0; times[1]! += t2 - t1; most[0] = Math.max(most[0]!, t1 - t0); most[1] = Math.max(most[1]!, t2 - t1);
  if (Number.isNaN(a) || Number.isNaN(b)) { if (Number.isNaN(a) !== Number.isNaN(b)) { nan++; nans.push(`NaN: now ${a} old ${b} c ${c} df ${df} two ${two} lambda ${lambda.join()}`); } continue; }
  const rel = a === b ? 0 : Math.abs(a - b) / Math.max(a, b);
  if (rel > 1e-12) worst.push({ rel, what: `${rel.toExponential(1)} now ${a} old ${b} c ${c.toFixed(4)} df ${df} two ${two} m ${m} largest lambda ${Math.max(...lambda).toFixed(4)}` });
}
console.log(n, "cases; ms", times.map((t) => (t / n).toFixed(3)).join(" old "), "most", most.map((t) => t.toFixed(1)).join(" old "), "; NaN in one", nan, "; beyond 1e-12:", worst.length, "1e-10:", worst.filter((e) => e.rel > 1e-10).length);
for (const e of worst.sort((a, b) => b.rel - a.rel).slice(0, 12)) console.log(e.what);
for (const w of nans) console.log(w);
