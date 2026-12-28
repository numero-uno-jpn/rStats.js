// node measure.mjs <seed> <count> <kind: two|three|un> <seconds> <out>: random meta-analyses, rmaMv against the certified maximum
import { writeFileSync } from "node:fs";
import { rmaMv } from "../../src/entries/tests.js";
import { certified, prepare, type Problem } from "./bound.js";
const [seed, count, kind, seconds, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]!, Number(process.argv[5]), process.argv[6]!];
let state = seed * 7919 + 13; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
const end = performance.now() + seconds * 1000, rows: unknown[] = [];
for (let c = 0; c < count && performance.now() < end; c++) {
  const shape = pick(["plain", "spread", "outlier", "small"] as const), groups = shape === "small" ? 3 + Math.floor(u() * 2) : 4 + Math.floor(u() * 6);
  const a: string[] = [], b: string[] = [], w: string[] = [];
  for (let g = 0; g < groups; g++) { const m = kind === "un" ? (u() < 0.75 ? 2 : 1) : 1 + Math.floor(u() * 4), one = pick([0, 1]); for (let i = 0; i < m; i++) { a.push(`g${g}`); b.push(kind === "un" ? `o${m === 1 ? one : i}` : `b${Math.floor(u() * 4)}`); w.push(`r${a.length}`); } }
  const n = a.length; if (n < 5 || new Set(b).size < 2) { c--; continue; }
  const wide = shape === "spread" ? 3 : 0.8, v = a.map(() => Number((0.05 * Math.exp(wide * z())).toPrecision(4)));
  const sd = [pick([0, 0.2, 0.6]), pick([0, 0.2, 0.6]), pick([0, 0.3])], ea: Record<string, number> = {}, eb: Record<string, number> = {};
  const y = a.map((g, i) => Number(((ea[g] ??= sd[0]! * z()) + (eb[b[i]!] ??= sd[1]! * z()) + sd[2]! * z() + Math.sqrt(v[i]!) * z()).toFixed(4)));
  if (shape === "outlier") y[Math.floor(u() * n)]! += pick([-1, 1]) * pick([2, 5]);
  const same = (f: string[]): Float64Array => Float64Array.from({ length: n * n }, (_, q) => (f[Math.floor(q / n)] === f[q % n] ? 1 : 0));
  const A = kind === "un" ? [0, 1].map((o) => Float64Array.from({ length: n * n }, (_, q) => (a[Math.floor(q / n)] === a[q % n] && b[Math.floor(q / n)] === `o${o}` && b[q % n] === `o${o}` ? 1 : 0)))
    .concat([Float64Array.from({ length: n * n }, (_, q) => (a[Math.floor(q / n)] === a[q % n] && b[Math.floor(q / n)] !== b[q % n] ? 1 : 0))]) : kind === "two" ? [same(a), same(b)] : [same(a), same(b), same(w)];
  const p: Problem = { n, v, y, A };
  if (kind === "un") {
    const least = Math.min(...v);
    // (a covariance on the scale of the two standard deviations)
    p.length = (e, f) => { const m = [0, 1].map((j) => least + Math.max(e[j]!, f[j]!)); return ((e[0]! - f[0]!) / m[0]!) ** 2 + ((e[1]! - f[1]!) / m[1]!) ** 2 + (e[2]! - f[2]!) ** 2 / (m[0]! * m[1]!); };
    p.feasible = (t) => t[0]! >= 0 && t[1]! >= 0 && t[2]! ** 2 <= t[0]! * t[1]! * (1 + 1e-12);
    p.inside = (x) => { const lo = Math.min(...x.map((t) => t[2]!)), hi = Math.max(...x.map((t) => t[2]!)), l = lo > 0 ? lo : hi < 0 ? -hi : 0; return l * l <= Math.max(...x.map((t) => t[0]!)) * Math.max(...x.map((t) => t[1]!)); };
  }
  const data = { a, b, w }, random = kind === "two" ? ["~ 1 | a", "~ 1 | b"] : kind === "three" ? ["~ 1 | a", "~ 1 | b", "~ 1 | w"] : "~ b | a";
  const t0 = performance.now(); let fit: ReturnType<typeof rmaMv> | undefined, error = "";
  try { fit = rmaMv(y, v, { random, data, ...(kind === "un" ? { struct: "UN" as const } : {}) } as never); } catch (e) { error = String(e); }
  const ms = performance.now() - t0; if (!fit) { rows.push({ c, shape, error, n }); continue; }
  const theta = kind === "un" ? [fit.tau2[0]!, fit.tau2[1]!, fit.rho[0]! * Math.sqrt(fit.tau2[0]! * fit.tau2[1]!)] : fit.sigma2.slice();
  const pre = prepare(p), here = pre.value(theta), shift = fit["fit.stats"].REML.ll - here;
  // the box: beyond B in one component the value is lower whatever the others (D is increasing, R decreasing to `floor`; larger values than 1e9 of the least v are rounding)
  const d = kind === "un" ? 2 : A.length, unit = Math.min(...v), big = A.map((_, j) => (j < d ? 1e9 * unit : 0)), floor = pre.part(big, false)!.R, limits = Array.from({ length: d }, (_, j) => { let B = unit; const e = new Array<number>(A.length).fill(0); for (let q = 0; B < 1e9 * unit; q++, B *= 2) { e[j] = B; const s = pre.part(e, false); if (s && -(s.D + floor) / 2 < here) return B; } return B; });
  const slabs = limits.map((B) => { const s: [number, number][] = [[0, unit]]; for (let x = unit; x < B; x *= 4) s.push([x, x * 4]); return s; });
  let cells: [number, number][][] = [[]]; for (const s of slabs) cells = cells.flatMap((e) => s.map((q) => [...e, q]));
  if (kind === "un") cells = cells.flatMap((e) => { const m = Math.sqrt(e[0]![1] * e[1]![1]); return Array.from({ length: 4 }, (_, q): [number, number][] => [...e, [m * (q / 2 - 1), m * ((q + 1) / 2 - 1)]]); });
  const gap = kind === "un" ? 0.01 : 1e-3, most = 3e5, t1 = performance.now(), r = certified(pre, p, cells, here, unit, gap, most), t2 = performance.now();
  // (the check: the search without rmaMv's value reaches it)
  const blind = kind === "un" ? undefined : certified(pre, p, cells, -Infinity, unit, gap, most);
  rows.push({ c, shape, n, ms, ll: here, shift, theta, best: r.best, at: r.at, done: r.done, upper: r.upper, evals: r.evals, msCertified: t2 - t1, blind: blind && blind.done ? blind.best - here : null, ...(r.best > here + 1e-3 ? { data: { a, b, y, v } } : {}) });
}
writeFileSync(out, JSON.stringify(rows));
