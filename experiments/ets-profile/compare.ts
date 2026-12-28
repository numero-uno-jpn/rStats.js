// Random series of several kinds: the search of 1.51.1 (fitModel) against the trial, coarse and dense.
//   node compare.mjs <part> <seconds> <out.json>
import { writeFileSync } from "node:fs";
import { fitModel, type EtsSpec } from "../../src/timeseries/ets.ts";
import { FINE, DENSE, profileFit } from "./profile.ts";
const part = +process.argv[2]!, limit = +process.argv[3]! * 1000;
let s = 40961 + part * 90001; for (let i = 0; i < 20; i++) s = (s * 48271) % 2147483647;
const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647, g = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const pick = <T,>(v: readonly T[]): T => v[Math.floor(u() * v.length)]!;
const KINDS = ["season", "walk", "cycle", "line", "outlier", "low", "integers", "missing", "far", "short"] as const;
const rows: unknown[] = [], T0 = Date.now();
while (Date.now() - T0 < limit) {
  const kind = pick(KINDS), m = pick([1, 1, 4, 7, 12, 12, 24]), n = Math.max(kind === "short" ? 8 : 20, m > 1 ? (kind === "short" ? 2 * m + 2 : 3 * m) : 0) + Math.floor(u() * (kind === "short" ? 6 : 100));
  const A = Array.from({ length: m }, () => (kind === "season" ? 4 : 1.5) * g()), drift = kind === "line" ? 0.3 * g() : 0, w = kind === "walk" ? 1.5 : 0.3, P = 5 + 15 * u();
  let l = 0;
  let y = Array.from({ length: n }, (_, t) => { l += drift + w * g(); return 30 + l + (m > 1 ? A[t % m]! : 0) + (kind === "cycle" ? 8 * Math.sin((2 * Math.PI * t) / P) : 0) + g(); });
  if (kind === "outlier" || kind === "low") for (let i = 0; i < 1 + Math.floor(u() * 2); i++) y[Math.floor(u() * n)]! *= kind === "low" ? 0.03 : pick([3, 10, 100]);
  if (kind === "integers") y = y.map((v) => 1 + (Math.abs(Math.round(v)) % 5));
  if (kind === "missing") for (let i = 0; i < n / 10; i++) y[Math.floor(u() * n)] = NaN;
  if (kind === "far") y = y.map((v) => v + 1e4);
  if (!y.every((v) => Number.isNaN(v) || v > 0)) continue;
  const trend = pick(["N", "A", "A"] as const), spec: EtsSpec = { error: pick(["A", "M"] as const), trend, damped: trend === "A" && u() < 0.5, season: m > 1 ? "A" : "N", m };
  const t0 = performance.now(); const a = fitModel(y, spec); const t1 = performance.now(); let b = null, err = ""; try { b = profileFit(y, spec, FINE); } catch (e) { err = String(e); } const t2 = performance.now(); const c = err ? null : profileFit(y, spec, DENSE);
  const f = (v: { lik: number } | null | undefined): number | null => (v && Number.isFinite(v.lik) ? -v.lik / 2 : null);
  rows.push({ kind, m, n, model: spec.error + trend + (spec.damped ? "d" : "") + spec.season, now: f(a?.filter), trial: f(b), dense: f(c), ms: [t1 - t0, t2 - t1], err, y, spec, par: [a?.par, b?.par] });
}
writeFileSync(process.argv[4]!, JSON.stringify(rows));
