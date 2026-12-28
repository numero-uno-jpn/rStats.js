// The search over the MA part (src/timeseries/arimaStarts.ts) for (p,d,q)(P,D,Q)m, P and Q at most 1: on the differenced series, a grid of the MA
// partial autocorrelations, Theta and Phi; given them phi and the mean by regression (the series through 1 - Phi B^m), with the innovations
// before as unknowns. The candidates by the exact likelihood (all coefficients fixed), the best few searched by method ML.
// node seasonal.mjs known <files of measure.ts...> | fresh <seed> <seconds> <out>
import { readFileSync, writeFileSync } from "node:fs";
import { arima } from "../../src/timeseries/arima.js";
import { setWarningHandler } from "../../src/index.js";
setWarningHandler(() => {});
type Three = [number, number, number];
const fromPartial = (r: readonly number[]): number[] => { let a: number[] = []; r.forEach((v, k) => { a = [...a.map((w, i) => w - v * a[k - 1 - i]!), v]; }); return a; };
const maOf = (r: readonly number[]): number[] => fromPartial(r).map((v) => -v);
const NS = [-1, -0.97, -0.8, -0.5, -0.2, 0.2, 0.5, 0.8, 0.97, 1], TH = [-1, -0.8, -0.4, 0, 0.4, 0.8, 1], PH = [-0.95, -0.7, -0.3, 0, 0.3, 0.7, 0.95];
function profile(w0: number[], p: number, m: number, withMean: boolean, L: number): (ma: readonly number[], Phi: number, P: number) => { f: number; ar: number[]; mean: number } {
  return (ma, Phi, P) => {
    const z = P ? w0.slice(m).map((v, t) => v - Phi * w0[t]!) : w0, n = z.length - p, c = L + p + (withMean ? 1 : 0), w = c + 1, u = new Float64Array(n * w), A = new Float64Array(w * w);
    const lags = ma.flatMap((v, i) => (v !== 0 ? [i + 1] : []));
    for (let t = 0; t < n; t++) { const o = t * w;
      for (let j = 0; j < L; j++) { let s = 0; for (const k of lags) s -= ma[k - 1]! * (t >= k ? u[o - k * w + j]! : t - k === -1 - j ? 1 : 0); u[o + j] = s; }
      for (let j = L; j < w; j++) { let s = j === c ? z[p + t]! : j < L + p ? z[p + t - (j - L) - 1]! : 1; for (const k of lags) if (k <= t) s -= ma[k - 1]! * u[o - k * w + j]!; u[o + j] = s; } }
    for (let j = 0; j < L; j++) A[j * w + j] = 1;
    for (let o = 0; o < n * w; o += w) for (let i = 0; i < w; i++) { const v = u[o + i]!; if (v !== 0) for (let j = 0; j <= i; j++) A[i * w + j]! += v * u[o + j]!; }
    let logDet = 0;
    for (let i = 0; i < w; i++) for (let j = 0; j <= i; j++) { const own = A[i * w + j]!; let s = own; for (let k = 0; k < j; k++) s -= A[i * w + k]! * A[j * w + k]!; if (i !== j) { A[i * w + j] = s / A[j * w + j]!; continue; } if (!(s > 1e-13 * own)) return { f: Infinity, ar: [], mean: 0 }; A[i * w + i] = Math.sqrt(s); if (i < L) logDet += Math.log(s); }
    const b = new Array<number>(c); for (let i = c - 1; i >= 0; i--) { let s = A[c * w + i]!; for (let k = i + 1; k < c; k++) s -= A[k * w + i]! * b[k]!; b[i] = s / A[i * w + i]!; }
    const ar = b.slice(L, L + p), one = (1 - ar.reduce((s, v) => s + v, 0)) * (P ? 1 - Phi : 1);
    return { f: n * Math.log(A[c * w + c]! ** 2 / n) + logDet, ar, mean: withMean && Math.abs(one) > 1e-3 ? b[c - 1]! / one : 0 };
  };
}
export function seasonalStarts(y: number[], m: number, order: Three, seasonal: Three, most: number): { starts: number[][]; ms: number[] } {
  const t0 = performance.now(), [p, d, q] = order, [P, D, Q] = seasonal, withMean = d + D === 0;
  let w = y.slice(); for (let i = 0; i < d; i++) w = w.slice(1).map((v, t) => v - w[t]!); for (let i = 0; i < D; i++) w = w.slice(m).map((v, t) => v - w[t]!);
  const level = withMean ? w.reduce((a, b) => a + b, 0) / w.length : 0; w = w.map((v) => v - level);
  const L = q + m * Q, at0 = profile(w, p, m, withMean, L), grids = [...Array.from({ length: q }, () => NS), ...(Q ? [TH] : []), ...(P ? [PH] : [])], split = (r: readonly number[]) => ({ ns: r.slice(0, q), Th: Q ? r[q]! : 0, Ph: P ? r[q + Q]! : 0 });
  const poly = (r: readonly number[]): number[] => { const { ns, Th } = split(r), th = maOf(ns), out = new Array<number>(L).fill(0); th.forEach((v, i) => { out[i]! += v; if (Q) out[m + i]! += v * Th; }); if (Q) out[m - 1]! += Th; return out; };
  const at = (r: readonly number[]) => at0(poly(r), split(r).Ph, P);
  const step = grids.map((_, k) => grids.slice(0, k).reduce((a, g) => a * g.length, 1)), size = grids.reduce((a, g) => a * g.length, 1), digits = (i: number) => grids.map((g, k) => Math.floor(i / step[k]!) % g.length);
  const values = Array.from({ length: size }, (_, i) => at(digits(i).map((j, k) => grids[k]![j]!)).f), tops: { r: number[]; f: number }[] = [], faces = new Map<string, { r: number[]; f: number }>();
  values.forEach((f, i) => { if (!Number.isFinite(f)) return; const g = digits(i), here = { r: g.map((j, k) => grids[k]![j]!), f };
    if (g.every((j, k) => (j === 0 || values[i - step[k]!]! >= f) && (j === grids[k]!.length - 1 || values[i + step[k]!]! >= f))) tops.push(here);
    g.forEach((j, k) => { if (k < q + Q && (j === 0 || j === grids[k]!.length - 1) && !((faces.get(`${k},${j}`)?.f ?? Infinity) <= f)) faces.set(`${k},${j}`, here); }); });
  const t1 = performance.now();
  const cands = [...tops.sort((a, b) => a.f - b.f).slice(0, 16), ...faces.values()].map(({ r, f }) => {
    const on = r.map((v) => Math.abs(v) === 1);
    for (let h = 0.12; h > 0.02; h /= 2) for (let k = 0, moved = true; moved && k < 4; k++) { moved = false; for (let j = 0; j < r.length; j++) if (!on[j]) for (const by of [-h, h]) { const nx = r.map((v, i) => (i === j ? Math.max(-0.99, Math.min(0.99, v + by)) : v)), g = at(nx).f; if (g < f - 1e-6) { r = nx; f = g; moved = true; } } }
    const s = at(r), th = maOf(r.slice(0, q).map((v) => 0.9995 * v)), { Th, Ph } = split(r);
    // (an AR part that is not stationary: shrunk toward 0)
    let ar = s.ar; for (let k = 0; k < 60; k++) { const a = ar; let ok = true; const b = a.slice(); for (let i = b.length - 1; i >= 0; i--) { const v = b[i]!; if (Math.abs(v) >= 0.99) { ok = false; break; } const c = b.slice(0, i); for (let j = 0; j < i; j++) b[j] = (c[j]! + v * c[i - 1 - j]!) / (1 - v * v); } if (ok) break; ar = ar.map((v, i) => v * 0.95 ** (i + 1)); }
    const start = [...ar, ...th, ...(P ? [Ph] : []), ...(Q ? [0.9995 * Th] : []), ...(withMean ? [Math.abs(s.mean) < 5 * Math.max(...w.map(Math.abs)) ? s.mean + level : level] : [])];
    let value = -Infinity; try { value = arima(y, { order, seasonal: { order: seasonal, period: m }, frequency: m, method: "ML", fixed: start, transformPars: false }).loglik; } catch { /* the others */ }
    return { r, start, value };
  }).filter((e) => Number.isFinite(e.value)).sort((a, b) => b.value - a.value), kept: typeof cands = [];
  for (const e of cands) if (kept.length < most && !kept.some((k) => k.r.every((v, i) => Math.abs(v - e.r[i]!) < 0.08 && (Math.abs(v) === 1) === (Math.abs(e.r[i]!) === 1)))) kept.push(e);
  return { starts: kept.map((e) => e.start), ms: [t1 - t0, performance.now() - t1] };
}
const tryAll = (e: { y: number[]; m: number; order: Three; seasonal: Three }): { values: number[]; ms: number[] } => {
  const { starts, ms } = seasonalStarts(e.y, e.m, e.order, e.seasonal, 4), t = performance.now();
  const values = starts.map((init) => { try { return arima(e.y, { order: e.order, seasonal: { order: e.seasonal, period: e.m }, frequency: e.m, method: "ML", init }).loglik; } catch { return -Infinity; } });
  return { values, ms: [...ms, performance.now() - t] };
};
if (process.argv[2] === "known") {
  for (const e of process.argv.slice(3).flatMap((f) => JSON.parse(readFileSync(f, "utf8")) as any[]).filter((e) => e.data && e.best > e.now + 0.01)) { const r = tryAll(e.data); console.log(e.label, `m${e.data.m}`, e.data.y.length, "now", (e.now - e.best).toFixed(3), "trial", r.values.map((v) => (v - e.best).toFixed(3)).join(" "), "ms", r.ms.map((v) => v.toFixed(0)).join(" ")); }
} else {
  const [seed, seconds, out] = [Number(process.argv[3]), Number(process.argv[4]), process.argv[5]!]; let st = seed * 86028121 % 2147483647; const u = (): number => (st = (st * 48271) % 2147483647) / 2147483647, z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
  const rows: any[] = [], end = performance.now() + seconds * 1000;
  while (performance.now() < end) {
    const m = pick([4, 12]), order = pick<Three>([[1, 0, 1], [1, 1, 1], [2, 1, 2], [0, 1, 1]]), seasonal = pick<Three>([[1, 0, 1], [0, 1, 1], [1, 0, 0], [1, 1, 1]]), n = m * pick([6, 10]), shape = pick(["plain", "walk", "outlier", "break"]), pat = Array.from({ length: m }, () => 5 * z()); let l = 60;
    const y = Array.from({ length: n }, (_, t) => { if (shape === "walk") l += 1.5 * z(); return Number((l + 0.1 * t + pat[t % m]! + (shape === "break" && t > n / 2 ? 12 : 0) + 2 * z()).toFixed(3)); }); if (shape === "outlier") y[Math.floor(u() * n)]! *= 2;
    const o = { order, seasonal: { order: seasonal, period: m }, frequency: m }; let now: number; const t0 = performance.now(); try { now = arima(y, o).loglik; } catch { continue; } const ms = performance.now() - t0;
    const r = tryAll({ y, m, order, seasonal }), pac = (k: number, s: number): number[] => fromPartial(Array.from({ length: k }, () => 0.95 * (2 * u() - 1))).map((v) => s * v), mean = y.reduce((a, b) => a + b, 0) / n;
    const random = Math.max(...Array.from({ length: 6 }, () => { try { return arima(y, { ...o, method: "ML", init: [...pac(order[0], 1), ...pac(order[2], -1), ...pac(seasonal[0], 1), ...pac(seasonal[2], -1), ...(order[1] + seasonal[1] === 0 ? [mean] : [])] }).loglik; } catch { return -Infinity; } }));
    rows.push({ label: `${order.join("")}-${seasonal.join("")}`, m, n, now, trial1: Math.max(now, r.values[0] ?? -Infinity), trial: Math.max(now, ...r.values), random: Math.max(now, random), ms, msTrial: r.ms, y });
  }
  writeFileSync(out, JSON.stringify(rows));
}
