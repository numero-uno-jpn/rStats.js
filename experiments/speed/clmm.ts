// clmm of random data by the source of before (alias OLD) and of now: log-likelihoods, coefficients and standard errors.
// node clmm.mjs <seed> [seconds]
import * as L from "../../src/index.js";
import { clmm } from "../../src/entries/mixed.js";
// @ts-expect-error the alias of the bundle
import { clmm as old } from "OLD";
const [seed, seconds] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 40)], until = Date.now() + seconds * 1000;
L.setSeed(seed);
L.setWarningHandler?.(() => {});
const pick = <T>(v: readonly T[]): T => v[Math.floor(L.runif(1)[0]! * v.length)]!, ms = [0, 0], worst = { logLik: 0, coef: 0, se: 0 }, count = { fits: 0, higher: 0, lower: 0, codes: 0, errors: 0 };
while (Date.now() < until) {
  const n = pick([60, 120, 250]), k = pick([5, 8, 12]), sd = pick([0, 0.3, 1, 2]), g = Array.from({ length: n }, (_, i) => `g${i % k}`), h = Array.from({ length: n }, () => `h${pick([1, 2, 3, 4, 5])}`);
  const x = Array.from(L.rnorm(n)), u = Array.from(L.rnorm(k)), e = Array.from(L.rlogis(n)), y = x.map((v, i) => { const t = v / 2 + sd * u[i % k]! + e[i]!; return `L${t < -1.5 ? 1 : t < 0 ? 2 : t < 1.5 ? 3 : 4}`; });
  const f = pick(["y ~ x + (1 | g)", "y ~ x + (x | g)", "y ~ x + (1 | g) + (1 | h)"]), o = { link: pick(["logit", "probit", "cauchit", "cloglog", "loglog"] as const), threshold: pick(["flexible", "symmetric", "equidistant"] as const) };
  const fits = [clmm, old].map((fn, j) => { const t = performance.now(); try { return fn(f, { y, x, g, h }, o); } catch { return undefined; } finally { ms[j]! += performance.now() - t; } });
  const [a, b] = fits as [any, any];
  count.fits++;
  if (!a || !b) { if (a || b) { count.errors++; console.log("error in one", f, JSON.stringify(o), !!a, !!b); } continue; }
  const gap = a.logLik - b.logLik;
  worst.logLik = Math.max(worst.logLik, Math.abs(gap) > 1e-6 ? 0 : Math.abs(gap));
  if (gap > 1e-6) count.higher++;
  else if (gap < -1e-6) { count.lower++; console.log("lower", f, JSON.stringify(o), n, k, gap); }
  else if (a.convergence.code !== b.convergence.code) { count.codes++; console.log("code", f, JSON.stringify(o), a.convergence.message, "|", b.convergence.message); }
  else {
    const ses = (r: any): number[] => (r.vcov ?? r.clmmState.cov).map((row: number[], i: number) => Math.sqrt(row[i]!)), num = (v: any): number[] => Object.values(v ?? {}).flat().map(Number), far = (p: number[], q: number[]): number => Math.max(0, ...p.map((v, i) => (Number.isFinite(v) ? Math.abs(v - q[i]!) / Math.max(1, Math.abs(q[i]!)) : 0)));
    worst.coef = Math.max(worst.coef, far(num(a.coefficients), num(b.coefficients)));
    const se = far(ses(a), ses(b));
    if (se > 1e-3) console.log("se", f, JSON.stringify(o), se);
    worst.se = Math.max(worst.se, se);
  }
}
console.log(seed, JSON.stringify(count), JSON.stringify(worst), "ms now", ms[0]!.toFixed(0), "before", ms[1]!.toFixed(0));
