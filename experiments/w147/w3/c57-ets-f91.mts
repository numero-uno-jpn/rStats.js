// W3 batch 4, forecast 9.1.0: oracle/ets.R run on rstats-oracle-amd64:4.6.2-w147b (experiments/w147/w3/f91/ets-9.1.0.json)
// against rStats.js at R's own estimates (as test/ets.test.ts), and against the 9.0.2 fixture (test/fixtures/ets.json)
import { readFileSync } from "node:fs";
import { etsAt, forecastEts, type EtsParameters, type EtsSpec } from "../../../src/timeseries/ets.js";
const f91 = JSON.parse(readFileSync("experiments/w147/w3/f91/ets-9.1.0.json", "utf8"));
const f90 = JSON.parse(readFileSync("test/fixtures/ets.json", "utf8"));
const num = (v: unknown): number => (v === null ? NaN : Number(v));
const arr = (v: unknown): number[] => (Array.isArray(v) ? v.flat(2).map(num) : [num(v)]);
const rel = (a: number[], b: number[], s: number): number => Math.max(0, ...a.map((v, i) => Math.abs(v - b[i]!) / s));
function specOf(c: any): EtsSpec { const m = c.model as string; return { error: m[0] as "A", trend: m[1] as "N", damped: c.damped, season: m[2] as "N", m: m[2] === "N" ? 1 : num(c.frequency) }; }
function parOf(c: any): EtsParameters {
  const names = [c.par_names].flat() as string[]; const v = arr(c.par);
  const g = (n: string): number | undefined => { const i = names.indexOf(n); return i >= 0 ? v[i] : undefined; };
  const s = names.map((n, i) => (/^s\d+$/.test(n) ? v[i]! : NaN)).filter((x) => !Number.isNaN(x));
  const out: Record<string, unknown> = { alpha: g("alpha"), l: g("l") };
  for (const k of ["beta", "gamma", "phi", "b"]) if (g(k) !== undefined) out[k] = g(k);
  if (s.length) out.s = s;
  return out as unknown as EtsParameters;
}
const e = (v: number): string => v.toExponential(1);
console.log("fit: rStats.js at R 9.1.0's estimates (mean, lower/upper, amse; relative to max|x|) | 9.1.0 vs 9.0.2 (par, loglik, mean, upper, amse)");
for (const [name, c] of Object.entries(f91.fits as Record<string, any>)) {
  const x = arr(c.x), spec = specOf(c), s = Math.max(...x.map(Math.abs));
  const f = etsAt(x, spec, parOf(c), arr(c.par).length);
  const fc = forecastEts(f, { h: arr(c.mean).length, level: [80, 95] });
  const o = f90.fits[name];
  console.log(name.padEnd(11), "mean", e(rel(fc.mean, arr(c.mean), s)), "lo", e(rel(fc.lower.flat(), arr(c.lower), s)), "up", e(rel(fc.upper.flat(), arr(c.upper), s)),
    "amse", e(Math.abs(f.amse / num(c.amse) - 1)), "|", "par", e(rel(arr(c.par), arr(o.par), 1)), "ll", e(Math.abs(num(c.loglik) - num(o.loglik))),
    "mean", e(rel(arr(c.mean), arr(o.mean), s)), "up", e(rel(arr(c.upper), arr(o.upper), s)), "amse", e(Math.abs(num(c.amse) / num(o.amse) - 1)));
}
for (const [name, c] of Object.entries(f91.auto as Record<string, any>)) {
  const o = f90.auto[name];
  console.log("auto", name.padEnd(9), c.method, o.method, "aicc", num(c.aicc) - num(o.aicc));
}
