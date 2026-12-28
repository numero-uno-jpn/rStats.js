// node models.mjs <kind> <seed> <seconds> <out>: as measure.ts, for the models fitted from a formula: the default fit against many starts
// given by the option (values: log-likelihood or -deviance / 2 on that scale, higher is better)
import { writeFileSync } from "node:fs";
import { lmer } from "../../src/models/lmer.js";
import { glmer } from "../../src/models/glmer.js";
import { clmm } from "../../src/models/clmm.js";
import { coxme } from "../../src/models/coxme.js";
import { nls } from "../../src/models/nls.js";
import { polr } from "../../src/models/polr.js";
import { survreg } from "../../src/models/survreg.js";
import { setWarningHandler } from "../../src/index.js";
setWarningHandler(() => {});
const [kind, seed, seconds, out] = [process.argv[2]!, Number(process.argv[3]), Number(process.argv[4]), process.argv[5]!];
let state = seed * 6700417 % 2147483647; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647, z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!, times = <T,>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i)), wide = (): number => 10 ** (3 * u() - 2);
interface Case { label: string; shape: string; fit: () => number; others: (() => number)[]; data: any }
/** rows in groups g, crossed with h, a covariate x, random intercepts and slopes; some with an outlier or a group far off */
const grouped = (): { g: string[]; h: string[]; x: number[]; eta: number[]; shape: string } => {
  const G = pick([4, 6, 10]), per = pick([3, 5, 8]), H = pick([3, 5]), n = G * per, shape = pick(["plain", "plain", "far group", "small"]), sd = shape === "small" ? 0.2 : pick([0.5, 1.5]), a = times(G, () => sd * z()), b = times(G, () => 0.6 * sd * z()), c = times(H, () => sd * z());
  if (shape === "far group") a[0]! += 5;
  const g = times(n, (i) => `g${Math.floor(i / per)}`), h = times(n, () => `h${Math.floor(u() * H)}`), x = times(n, () => Number(z().toFixed(2)));
  return { g, h, x, shape, eta: x.map((v, i) => 0.5 * v + a[Number(g[i]!.slice(1))]! + b[Number(g[i]!.slice(1))]! * v + c[Number(h[i]!.slice(1))]!) };
};
const TERMS = [["(1 | g)", 1], ["(x | g)", 3], ["(1 | g) + (1 | h)", 2], ["(x | g) + (1 | h)", 4]] as const;
/** theta of the order of the terms: (x | g) has a lower triangle by column */
const theta = (terms: string): number[] => terms.startsWith("(x") ? [wide(), 2 * z() * wide(), wide(), ...(terms.includes("h") ? [wide()] : [])] : times(terms.includes("h") ? 2 : 1, wide);
const make: Record<string, () => Case> = {
  lmer: () => {
    const { g, h, x, eta, shape } = grouped(), [terms] = pick(TERMS), outlier = u() < 0.3, y = eta.map((e) => Number((e + pick([0.5, 1]) * z()).toFixed(3))), REML = u() < 0.6; if (outlier) y[Math.floor(u() * y.length)]! += 12;
    const d = { y, x, g, h }, formula = `y ~ x + ${terms}`, value = (o = {}): number => { const f = lmer(formula, d, { REML, ...o }); return REML ? -f.REMLcrit / 2 : f.logLik; };
    return { label: `${terms} ${REML ? "REML" : "ML"}`, shape: outlier ? "outlier" : shape, fit: () => value(), others: times(10, () => { const t = theta(terms); return () => value({ start: { theta: t } }); }), data: { formula, d, REML } };
  },
  glmer: () => {
    const { g, h, x, eta, shape } = grouped(), [terms] = pick(TERMS), family = pick(["binomial", "poisson"] as const), y = eta.map((e) => family === "binomial" ? (u() < 1 / (1 + Math.exp(-e)) ? 1 : 0) : Math.min(200, Math.floor(Math.exp(Math.min(5, e)) * (0.4 + 1.2 * u()) + u())));
    if (new Set(y).size < 2) return make.glmer!();
    const d = { y, x, g, h }, formula = `y ~ x + ${terms}`, value = (o = {}): number => glmer(formula, d, { family, ...o }).logLik;
    return { label: `${terms} ${family}`, shape, fit: () => value(), others: times(6, () => { const t = theta(terms); return () => value({ start: { theta: t } }); }), data: { formula, d, family } };
  },
  clmm: () => {
    const { g, h, x, eta, shape } = grouped(), slope = u() < 0.4, y = eta.map((e) => { const v = e + Math.log(1 / u() - 1); return v < -1 ? "a" : v < 1 ? "b" : "c"; }); if (new Set(y).size < 3) return make.clmm!();
    const d = { y, x, g, h }, formula = `y ~ x + ${slope ? "(x | g)" : "(1 | g)"}`, value = (o = {}): number => clmm(formula, d, o).logLik;
    return { label: slope ? "(x | g)" : "(1 | g)", shape, fit: () => value(), others: times(6, () => { const a = z(), start = [a, a + 0.3 + 2 * u(), z(), ...(slope ? [wide(), z() * wide(), wide()] : [Math.log(wide())])]; return () => value({ start }); }), data: { formula, d } };
  },
  coxme: () => {
    const { g, h, x, eta, shape } = grouped(), crossed = u() < 0.4, time = eta.map((e) => Number((-Math.log(u()) * Math.exp(-Math.max(-6, Math.min(6, e)))).toPrecision(4))), status = time.map(() => (u() < 0.75 ? 1 : 0));
    const d = { time, status, x, g, h }, formula = `Surv(time, status) ~ x + (1 | g)${crossed ? " + (1 | h)" : ""}`, value = (o = {}): number => coxme(formula, d, o).loglik[1]!;
    return { label: crossed ? "crossed" : "(1 | g)", shape, fit: () => value(), others: times(6, () => { const vinit = times(crossed ? 2 : 1, () => wide() ** 2); return () => value({ vinit }); }), data: { formula, d } };
  },
  nls: () => {
    // the self-starting models on data of the model, of another one or with an outlier
    const M: Record<string, [string, (x: number, p: number[]) => number, number[]]> = {
      SSlogis: ["Asym, xmid, scal", (x, [a, b, c]) => a! / (1 + Math.exp((b! - x) / c!)), [10, 5, 1.5]], SSfpl: ["A, B, xmid, scal", (x, [a, b, m, s]) => a! + (b! - a!) / (1 + Math.exp((m! - x) / s!)), [2, 10, 5, 1.5]],
      SSmicmen: ["Vm, K", (x, [v, k]) => (v! * x) / (k! + x), [10, 2]], SSasymp: ["Asym, R0, lrc", (x, [a, r, l]) => a! + (r! - a!) * Math.exp(-Math.exp(l!) * x), [10, 1, -1]],
      SSgompertz: ["Asym, b2, b3", (x, [a, b, c]) => a! * Math.exp(-b! * c! ** x), [10, 4, 0.6]], SSweibull: ["Asym, Drop, lrc, pwr", (x, [a, d, l, p]) => a! - d! * Math.exp(-Math.exp(l!) * x ** p!), [10, 8, -3, 2]],
      SSbiexp: ["A1, lrc1, A2, lrc2", (x, [a, l, b, m]) => a! * Math.exp(-Math.exp(l!) * x) + b! * Math.exp(-Math.exp(m!) * x), [8, 0.5, 3, -1.5]] };
    const name = pick(Object.keys(M)), [args, f, p0] = M[name]!, names = args.split(", "), n = pick([10, 16, 30]), noise = pick([0.1, 0.4, 1]), shape = pick(["plain", "plain", "outlier"]), p = p0.map((v) => v * (0.7 + 0.6 * u())), x = times(n, (i) => Number(((10 * (i + 1)) / n).toFixed(3))), y = x.map((v) => Number((f(v, p) + noise * z()).toFixed(4)));
    if (shape === "outlier") y[Math.floor(u() * n)]! += pick([-5, 5]);
    const d = { x, y }, formula = `y ~ ${name}(x, ${args})`, value = (o = {}): number => -(n / 2) * Math.log(nls(formula, d, o).deviance), started = (q: number[]) => () => value({ start: Object.fromEntries(names.map((k, i) => [k, q[i]!])) });
    return { label: name, shape: `${shape} ${noise}`, fit: () => value(), others: [started(p), ...times(20, () => started(p.map((v) => v * (0.3 + 1.7 * u()) + 0.3 * z())))], data: { formula, d } };
  },
  polr: () => {
    const n = pick([20, 50]), method = pick(["cauchit", "cauchit", "logistic", "cloglog"] as const), x = times(n, () => Number(z().toFixed(2))), w = times(n, () => Number(z().toFixed(2))), y = x.map((v, i) => { const e = v + 0.5 * w[i]! + (u() < 0.1 ? 8 * z() : 0) + z(); return e < -0.7 ? "a" : e < 0.7 ? "b" : "c"; }); if (new Set(y).size < 3) return make.polr!();
    const d = { y, x, w }, formula = "y ~ x + w", value = (o = {}): number => polr(formula, d, { method, ...o }).logLik;
    return { label: method, shape: `n${n}`, fit: () => value(), others: times(15, () => { const a = 2 * z(), start = [3 * z(), 3 * z(), a, a + 0.1 + 3 * u()]; return () => value({ start }); }), data: { formula, d, method } };
  },
  survreg: () => {
    const n = pick([15, 30, 60]), dist = pick(["t", "t", "weibull", "lognormal", "loglogistic"] as const), x = times(n, () => Number(z().toFixed(2))), far = u() < 0.4, time = x.map((v) => Number(Math.exp(1 + 0.5 * v + 0.5 * z() + (far && u() < 0.15 ? 4 * z() : 0)).toPrecision(4))), status = time.map(() => (u() < 0.8 ? 1 : 0));
    const d = { time: dist === "t" ? time.map(Math.log) : time, status, x }, value = (o = {}): number => { const f = survreg("Surv(time, status) ~ x", d as any, { dist, ...o } as any); return f.loglik[1]!; };
    return { label: dist, shape: far ? "outliers" : "plain", fit: () => value(), others: times(15, () => { const init = [1 + 2 * z(), 2 * z()]; return () => value({ init }); }), data: { d, dist } };
  },
};
const end = performance.now() + seconds * 1000, rows: any[] = [], errors = new Map<string, number>();
const run = (f: () => number, own = false): number => { try { const v = f(); return Number.isFinite(v) ? v : -Infinity; } catch (e) { if (own) errors.set(String(e).slice(0, 110), (errors.get(String(e).slice(0, 110)) ?? 0) + 1); return -Infinity; } };
while (performance.now() < end) {
  const c = make[kind]!(), t0 = performance.now(), now = run(c.fit, true), t1 = performance.now(), v = c.others.map((f) => run(f)), best = Math.max(...v);
  if (now === -Infinity && best === -Infinity) continue;
  rows.push({ label: c.label, shape: c.shape, now: now === -Infinity ? null : now, best: best === -Infinity ? null : best, usable: v.filter(Number.isFinite).length, ms: t1 - t0, ...(best > now + 0.01 ? { data: c.data } : {}) });
}
writeFileSync(out, JSON.stringify(rows));
const miss = (a: any[], by: number): number => a.filter((e) => e.now !== null && e.best !== null && e.best > e.now + by).length;
console.log(`== ${kind} ${rows.length}: below >.01 ${miss(rows, 0.01)}, >.25 ${miss(rows, 0.25)}, >1 ${miss(rows, 1)}; default error, a start works ${rows.filter((e) => e.now === null).length}; starts usable ${(rows.reduce((s, e) => s + e.usable, 0) / rows.length).toFixed(1)}; ms ${(rows.reduce((s, e) => s + e.ms, 0) / rows.length).toFixed(1)}`);
for (const k of ["label", "shape"]) console.log("  ", [...new Set(rows.map((e) => e[k]))].sort().map((v) => { const a = rows.filter((e) => e[k] === v); return `${v}: ${miss(a, 0.01)}(${miss(a, 0.25)})${a.some((e) => e.now === null) ? `+${a.filter((e) => e.now === null).length}err` : ""}/${a.length}`; }).join("  "));
for (const [k, n] of [...errors].sort((a, b) => b[1] - a[1]).slice(0, 5)) console.log("   error", n, k);
