// node rest.mjs <kind> <seed> <seconds> <out>: betareg, the densities of smoothRoc and rmaGlmm against likelihoods written here again,
// maximised over grids or from many starts (values: log-likelihood, higher is better)
import { writeFileSync } from "node:fs";
import { betareg } from "../../src/models/betareg.js";
import { fittedDensity } from "../../src/htest/fitDensity.js";
import { rmaGlmm } from "../../src/meta/rmaGlmm.js";
import { optim } from "../../src/optim/optim.js";
import { lgamma, setWarningHandler } from "../../src/index.js";
setWarningHandler(() => {});
const [kind, seed, seconds, out] = [process.argv[2]!, Number(process.argv[3]), Number(process.argv[4]), process.argv[5]!];
let state = (seed * 6700417) % 2147483647;
const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
const times = <T,>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
const sum = (a: readonly number[]): number => a.reduce((s, v) => s + v, 0);
const logistic = (e: number): number => 1 / (1 + Math.exp(-e));
/** Maximum of f by Nelder-Mead, restarted once */
const climb = (f: (p: number[]) => number, start: number[]): { value: number; par: number[] } => {
  const g = (p: number[]): number => { const v = -f(p); return Number.isFinite(v) ? v : 1e300; };
  const a = optim(start, g, { method: "Nelder-Mead", control: { reltol: 1e-13, maxit: 2000 } });
  const b = optim(a.par, g, { method: "Nelder-Mead", control: { reltol: 1e-13, maxit: 2000 } });
  return { value: -b.value, par: b.par };
};
interface Case { label: string; shape: string; now: () => number; best: () => number; data: unknown }

/** log of the integral of exp(f(t)) over t ~ N(m, tau^2), by the trapezoidal rule over 8 standard deviations each side */
const marginal = (f: (t: number) => number, m: number, tau: number): number => {
  if (tau < 1e-9) return f(m);
  const h = 0.05, v = times(321, (i) => { const x = -8 + i * h; return f(m + tau * x) - x * x / 2; }), top = Math.max(...v);
  return top + Math.log(sum(v.map((w) => Math.exp(w - top))) * h / Math.sqrt(2 * Math.PI));
};
const choose = (n: number, k: number): number => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);
const glmm = (measure: "PLO" | "IRLN" | "OR"): Case => {
  const k = pick([4, 6, 10]), sd = pick([0, 0.3, 1, 2]), centre = pick([0, -2, -3.5]), size = pick([10, 30, 100]), far = u() < 0.25;
  const effects = times(k, (i) => centre + sd * z() + (far && i === 0 ? 5 : 0));
  const n = times(k, () => 4 + Math.floor(size * u() * 2)), draw = (m: number, p: number): number => times(m, () => (u() < p ? 1 : 0)).reduce((a, b) => a + b, 0 as number);
  let options: any, study: ((t: number) => number)[];
  if (measure === "PLO") {
    const x = n.map((m, i) => draw(m, logistic(effects[i]!)));
    options = { xi: x, ni: n };
    study = x.map((v, i) => (t) => choose(n[i]!, v) + v * t - n[i]! * Math.log1p(Math.exp(t)));
  } else if (measure === "IRLN") {
    const x = n.map((m, i) => draw(m * 5, Math.min(0.9, Math.exp(effects[i]!) / 5)));
    options = { xi: x, ti: n };
    study = x.map((v, i) => (t) => v * (t + Math.log(n[i]!)) - n[i]! * Math.exp(t) - lgamma(v + 1));
  } else {
    const n2 = times(k, () => 4 + Math.floor(size * u() * 2)), base = times(k, () => -1 + z());
    const a = n.map((m, i) => draw(m, logistic(base[i]! + effects[i]! + 2))), c = n2.map((m, i) => draw(m, logistic(base[i]!)));
    options = { ai: a, n1i: n, ci: c, n2i: n2, model: "CM.EL" };
    study = a.map((v, i) => {
      const s = v + c[i]!, lo = Math.max(0, s - n2[i]!), hi = Math.min(n[i]!, s), w = times(hi - lo + 1, (j) => choose(n[i]!, lo + j) + choose(n2[i]!, s - lo - j));
      return (t) => { const e = w.map((q, j) => q + (lo + j) * t), top = Math.max(...e); return e[v - lo]! - top - Math.log(sum(e.map((q) => Math.exp(q - top)))); };
    });
  }
  const loglik = ([b, tau]: number[]): number => sum(study.map((f) => marginal(f, b!, Math.abs(tau!))));
  return {
    label: measure, shape: `${far ? "far " : ""}sd${sd} n${size}`, data: options,
    now: () => { const f = rmaGlmm({ measure, ...options }); return loglik([f.beta[0]!, Math.sqrt(f.tau2)]); },
    best: () => Math.max(...[0.01, 0.3, 1, 2.5, 6].flatMap((tau) => [centre + (measure === "OR" ? 2 : 0), centre + 3].map((b) => climb(loglik, [b, tau]).value))),
  };
};
const density = (name: "cauchy" | "logistic" | "gamma"): Case => {
  const n = pick([4, 6, 10, 20, 50]), shape = pick(["plain", "two groups", "heavy", "ties"]);
  const raw = times(n, () => (shape === "two groups" ? (u() < 0.5 ? 0 : 6) + z() : shape === "heavy" ? z() / Math.abs(z()) : shape === "ties" ? Math.round(2 * z()) : z()));
  const x = name === "gamma" ? raw.map((v) => Number(Math.exp(Math.max(-8, Math.min(8, v))).toPrecision(4))) : raw.map((v) => Number(v.toFixed(3)));
  if (new Set(x).size < 3) return density(name);
  const log: Record<string, (v: number, p: number[]) => number> = {
    cauchy: (v, [m, s]) => -Math.log(Math.PI) - s! - Math.log1p(((v - m!) / Math.exp(s!)) ** 2),
    logistic: (v, [m, s]) => { const t = -Math.abs(v - m!) / Math.exp(s!); return t - s! - 2 * Math.log1p(Math.exp(t)); },
    gamma: (v, [a, s]) => (Math.exp(a!) - 1) * Math.log(v) - v / Math.exp(s!) - Math.exp(a!) * s! - lgamma(Math.exp(a!)),
  };
  const loglik = (p: number[]): number => sum(x.map((v) => log[name]!(v, p)));
  const sd = Math.sqrt(sum(x.map((v) => (v - sum(x) / n) ** 2)) / n);
  const starts = name === "gamma" ? times(12, () => [2 * z(), Math.log(sum(x) / n) + 2 * z()])
    : [...new Set(x)].slice(0, 25).flatMap((m) => [0.02, 0.2, 1].map((s) => [m, Math.log(s * sd)]));
  return { label: name, shape: `${shape} n${n}`, data: x, now: () => sum(fittedDensity(name, x)(x).map(Math.log)), best: () => Math.max(...starts.map((s) => climb(loglik, s).value)) };
};
const make: Record<string, () => Case> = {
  cauchy: () => density("cauchy"), logistic: () => density("logistic"), gamma: () => density("gamma"),
  plo: () => glmm("PLO"), irln: () => glmm("IRLN"), or: () => glmm("OR"),
  betareg: () => {
    const n = pick([12, 25, 60]), hasZ = u() < 0.5, shape = pick(["plain", "outlier", "small phi"]), phi = shape === "small phi" ? 1 : pick([5, 50]);
    const x = times(n, () => Number(z().toFixed(2))), w = times(n, () => Number(z().toFixed(2)));
    // (a logit-normal response of about that precision)
    const y = x.map((v, i) => Math.min(0.9999, Math.max(0.0001, Number(logistic(0.3 + 0.8 * v + (2 / Math.sqrt(phi)) * Math.exp(hasZ ? -0.4 * w[i]! : 0) * z()).toFixed(4)))));
    if (shape === "outlier") y[0] = pick([0.0005, 0.9995]);
    const loglik = (p: number[]): number => sum(y.map((v, i) => {
      const m = logistic(p[0]! + p[1]! * x[i]!), f = Math.exp(p[2]! + (hasZ ? p[3]! * w[i]! : 0)), a = m * f, b = (1 - m) * f;
      return lgamma(f) - lgamma(a) - lgamma(b) + (a - 1) * Math.log(v) + (b - 1) * Math.log1p(-v);
    }));
    return {
      label: hasZ ? "x | w" : "x", shape: `${shape} n${n}`, data: { x, y, w },
      now: () => { const { mean, precision } = betareg(hasZ ? "y ~ x | w" : "y ~ x", { y, x, w }).coefficients; return loglik([...mean, hasZ ? precision[0]! : Math.log(precision[0]!), ...(hasZ ? [precision[1]!] : [])]); },
      best: () => Math.max(...times(8, () => climb(loglik, [z(), 2 * z(), 2 + 2 * z(), ...(hasZ ? [z()] : [])]).value)),
    };
  },
};
const rows: any[] = [], errors: Record<string, number> = {}, until = Date.now() + 1000 * seconds;
while (Date.now() < until) {
  const c = make[kind]!(), t0 = performance.now();
  let now: number;
  try { now = c.now(); } catch (e) { const m = (e as Error).message.slice(0, 90); errors[m] = (errors[m] ?? 0) + 1; continue; }
  rows.push({ label: c.label, shape: c.shape, ms: performance.now() - t0, gap: c.best() - now, now, data: c.data });
}
writeFileSync(out, JSON.stringify(rows));
const bad = (d: number): number => rows.filter((r) => !(r.gap < d)).length, worst = rows.toSorted((a, b) => b.gap - a.gap).slice(0, 4);
console.log(kind, rows.length, "cases; below by .01:", bad(0.01), " by .25:", bad(0.25), " lowest gap", Math.min(...rows.map((r) => r.gap)).toExponential(1), JSON.stringify(errors));
for (const r of worst) console.log("  ", r.label, r.shape, r.gap.toFixed(4), JSON.stringify(r.data).slice(0, 180));
