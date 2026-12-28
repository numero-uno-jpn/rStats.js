// smoothSpline and lowess of random data by the source of before (alias OLD) and of now: node smoothers.mjs <seed> [seconds]
import * as L from "../../src/index.js";
import * as now from "../../src/entries/smoothing.js";
// @ts-expect-error the alias of the bundle
import * as old from "OLD";
const [seed, seconds] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 20)];
L.setSeed(seed);
const pick = <T>(v: readonly T[]): T => v[Math.floor(L.runif(1)[0]! * v.length)]!, flat = (v: any): number[] => (typeof v === "number" ? [v] : Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v as any).flatMap(flat) : v && typeof v === "object" ? Object.values(v).flatMap(flat) : []);
const far = (a: any, b: any): number => { const p = flat(a), q = flat(b), size = Math.max(1e-300, ...q.filter(Number.isFinite).map(Math.abs)); return p.length !== q.length ? Infinity : Math.max(0, ...p.map((v, i) => (Object.is(v, q[i]) || v === q[i] ? 0 : Math.abs(v - q[i]!) / size))); };
for (const what of ["smoothSpline", "lowess"] as const) {
  const until = Date.now() + (seconds * 1000) / 2, ms = [0, 0];
  let count = 0, errors = 0, worst = 0, at = "";
  while (Date.now() < until) {
    const n = pick([6, 12, 40, 150, 600]), ties = pick([0, 0, 5]), x = Array.from(L.runif(n), (v) => (ties ? Math.round(v * n / 2) : v * 10)), y = x.map((v, i) => Math.sin(v) + L.rnorm(1)[0]! / 3 + (i === 3 ? pick([0, 0, 20]) : 0));
    const o = what === "lowess" ? { f: pick([0.2, 0.5, 2 / 3, 1]), iter: pick([0, 3]), ...pick([{}, { delta: 0 }]) } : pick([{}, { df: 4 }, { spar: pick([-0.5, 0.2, 0.8, 1.4]) }, { lambda: pick([1e-9, 1e-4, 1]) }, { cv: true }, { allKnots: true }, { w: Array.from(L.runif(n)) }]);
    const r = [now, old].map((V: any, j) => { const t = performance.now(); try { return V[what](x, y, o); } catch (e) { return String(e); } finally { ms[j]! += performance.now() - t; } });
    count++;
    if (typeof r[0] === "string" || typeof r[1] === "string") { if (r[0] !== r[1]) errors++; continue; }
    const f = far(what === "lowess" ? r[0].y : [r[0].fitted, r[0].lev.map((v: number) => v), r[0].df], what === "lowess" ? r[1].y : [r[1].fitted, r[1].lev, r[1].df]);
    if (f > worst) { worst = f; at = `${JSON.stringify(o).slice(0, 60)} n ${n} ties ${ties}`; }
  }
  console.log(what, count, "errors in one", errors, "largest relative difference", worst.toExponential(1), at, "ms now", ms[0]!.toFixed(0), "before", ms[1]!.toFixed(0));
}
