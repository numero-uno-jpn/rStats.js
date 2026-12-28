// SSweibull and the others on random curves: 1.51.1, the search over both signs of pwr (src before the review) and the search now.
// node nls-sign.mjs <seed>; built by esbuild with --alias:now=, --alias:before= and --alias:rel= the src of the three versions
import { rnorm, runif, setSeed } from "now/index.js";
import { nls as now } from "now/models/nls.js";
import { nls as before } from "before/models/nls.js";
import { nls as rel } from "rel/models/nls.js";
setSeed(Number(process.argv[2]));
const u = (a: number, b: number): number => a + (b - a) * runif(1)[0]!, until = Date.now() + 40000;
const M: Record<string, [string, () => (x: number) => number]> = {
  SSweibull: ["Asym, Drop, lrc, pwr", () => { const s = u(0, 1) < 0.5 ? 1 : -1, d = s * u(2, 10), a = u(0, 1) < 0.5 ? Math.abs(d) + u(0, 5) : u(-5, 5), l = -u(1, 5), p = u(0.7, 3.5); return (x) => a - d * Math.exp(-Math.exp(l) * x ** p); }],
  SSbiexp: ["A1, lrc1, A2, lrc2", () => { const a = u(1, 6), b = u(0.5, 4), l = u(0, 1.5), m = l - u(0.7, 2.5); return (x) => a * Math.exp(-Math.exp(l) * x) + b * Math.exp(-Math.exp(m) * x); }],
  SSgompertz: ["Asym, b2, b3", () => { const a = u(2, 10), b = u(1, 6), c = u(0.4, 0.9); return (x) => a * Math.exp(-b * c ** x); }],
  SSlogis: ["Asym, xmid, scal", () => { const a = u(2, 10), m = u(2, 8), s = u(0.4, 2); return (x) => a / (1 + Math.exp((m - x) / s)); }],
};
const count: Record<string, Record<string, number>> = {};
while (Date.now() < until) for (const [name, [args, make]] of Object.entries(M)) {
  const n = 8 + Math.floor(u(0, 12)), f = make(), x = Array.from({ length: n }, (_, i) => 0.5 + (i * 9.5) / (n - 1)), sd = u(0.02, 0.6), e = rnorm(n), y = x.map((v, i) => f(v) + sd * e[i]!);
  if (u(0, 1) < 0.25) y[Math.floor(u(0, n))]! += u(-4, 4);
  const [a, b, c] = [now, before, rel].map((fit) => { try { const r = fit(`y ~ ${name}(x, ${args})`, { x, y }); return r.converged ? r : undefined; } catch { return undefined; } }), k = (count[name] ??= { n: 0, relError: 0, relHigher: 0, nowError: 0, nowHigherThanRel: 0, stillHigher: 0, stillError: 0, signNow: 0, signBefore: 0, risingStill: 0 });
  k.n!++;
  const best = Math.min(...[a, b, c].map((r) => r?.deviance ?? Infinity)), high = (r: typeof a): boolean => r !== undefined && r.deviance > best * (1 + 0.02 / n) + 1e-12;
  if (!c) k.relError!++; else if (high(c)) k.relHigher!++;
  if (!a) k.nowError!++; else if (high(a)) k.stillHigher!++;
  if (a && c && a.deviance > c.deviance * (1 + 1e-6)) k.nowHigherThanRel!++;
  if (!a && (b || c)) k.stillError!++;
  if (a && c && a.coefficients.pwr! * c.coefficients.pwr! < 0) k.signNow!++;
  if (b && c && b.coefficients.pwr! * c.coefficients.pwr! < 0) k.signBefore!++;
}
console.log(JSON.stringify(count));
