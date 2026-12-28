// lmer and glmer of random data by the source of before (alias OLD) and of now: equal to the last bit, or how far apart (the largest relative difference of the log-likelihood and the fixed effects)?
// node mixed.mjs <seed> [seconds]
import * as L from "../../src/index.js";
import * as now from "../../src/entries/mixed.js";
// @ts-expect-error the alias of the bundle
import * as old from "OLD";
const [seed, seconds] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 25)];
L.setSeed(seed);
let far = 0, shown = 0;
const until = Date.now() + seconds * 1000, count = { same: 0, other: 0, error: 0 }, ms = [0, 0];
const pick = <T>(v: readonly T[]): T => v[Math.floor(L.runif(1)[0]! * v.length)]!;
for (let i = 0; Date.now() < until; i++) {
  const n = pick([40, 120, 300]), k = pick([4, 8, 15]), g = Array.from({ length: n }, (_, j) => `g${j % k}`), h = Array.from({ length: n }, () => `h${pick([1, 2, 3, 4, 5, 6])}`);
  const x1 = Array.from(L.rnorm(n)), x2 = Array.from(L.rnorm(n)), u = Array.from(L.rnorm(k)), e = Array.from(L.rnorm(n)), w = Array.from(L.runif(n), (v) => 0.5 + v);
  const eta = x1.map((v, j) => 0.3 + 0.5 * v + u[j % k]!), family = pick(["lmer", "binomial", "poisson"] as const), bar = pick(["(1 | g)", "(x1 | g)", "(1 | g) + (1 | h)", "(x1 | g) + (1 | h)"]);
  const r = Array.from(L.runif(n)), y = eta.map((v, j) => (family === "lmer" ? v + e[j]! : family === "binomial" ? Number(r[j]! < 1 / (1 + Math.exp(-v))) : Number(L.qpois(r[j]!, Math.exp(v / 2)))));
  const d = { y, x1, x2, g, h }, f = `y ~ ${pick(["1", "x1", "x1 + x2", "x1 * x2"])} + ${bar}`, weights = family === "lmer" && pick([true, false]) ? { weights: w } : {};
  const nAGQ = family !== "lmer" && bar === "(1 | g)" ? { nAGQ: pick([0, 1, 5]) } : {};
  const fits: any[] = [];
  const out = [now, old].map((V: any, j) => {
    const t = performance.now();
    let s: string, fit: any;
    try { fit = family === "lmer" ? V.lmer(f, d, weights) : V.glmer(f, d, { family, ...nAGQ }); s = JSON.stringify(fit); fits[j] = fit; } catch (q) { s = String(q); count.error += j; if (j && count.error < 3) console.log(s, f, family); }
    ms[j]! += performance.now() - t;
    return s;
  });
  if (out[0] === out[1]) count.same++;
  else {
    count.other++;
    const [a, b] = fits, of = (r: any): number[] => [r.logLik ?? r.logLikelihood, ...Object.values(r.fixef ?? r.coefficients ?? {})].map((v: any) => Number(v?.estimate ?? v));
    const [p, q] = a && b ? [of(a), of(b)] : [[1], [NaN]], gap = Math.max(...p.map((v, m) => Math.abs(v - q[m]!) / Math.max(1e-3, Math.abs(q[m]!))));
    if (!(gap < 1e-7) && shown++ < 4) console.log("differs", f, family, n, k, gap, a ? "" : out[0], b ? "" : out[1]);
    if (gap > far) far = gap;
  }
}
console.log(seed, JSON.stringify(count), "largest", far.toExponential(1), "ms now", ms[0]!.toFixed(0), "before", ms[1]!.toFixed(0));
