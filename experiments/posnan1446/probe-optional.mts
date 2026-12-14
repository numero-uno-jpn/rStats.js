// 1.44.6: NaN given to the optional numeric positional arguments of scripts/positional-null-sweep.mjs (as 1.44.4 did
// with null), compared with the argument left out. Bundle with esbuild and run with node, as probe-required.mts.
import * as I from '../../src/index.ts';
import * as E0 from '../../src/entries/tests.ts';
import * as E1 from '../../src/entries/multivariate.ts';
import * as E2 from '../../src/entries/special.ts';
import * as E3 from '../../src/entries/timeseries.ts';
import * as E4 from '../../src/entries/mixed.ts';
import * as E5 from '../../src/entries/regression.ts';
import * as E6 from '../../src/entries/linalg.ts';
import * as E7 from '../../src/entries/descriptive.ts';
import * as E8 from '../../src/entries/distributions.ts';
import * as E9 from '../../src/entries/numerics.ts';
import * as E10 from '../../src/entries/smoothing.ts';
const all: any = Object.assign({}, I, E0, E1, E2, E3, E4, E5, E6, E7, E8, E9, E10);
const N = NaN as any;
const show = (f: () => unknown) => { try { return JSON.stringify(f(), (k, v) => (typeof v === "number" && !Number.isFinite(v) ? String(v) : v))?.slice(0, 100); } catch (e) { return "THROWN " + (e as Error).message.slice(0, 90); } };
const x = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4];
const d = { y: [1, 3, 2, 5, 4, 6, 8, 7], x: [1, 2, 3, 4, 5, 6, 7, 8] };
const ar = all.ar(x), arima = all.arima(x, { order: [1, 0, 0] }), g = all.glm("y ~ x", d);
const cases: [string, () => unknown, () => unknown][] = [
  ["classIntervals n", () => all.classIntervals(x, N), () => all.classIntervals(x)],
  ["pgrubbs type", () => all.pgrubbs(2, 10, N), () => all.pgrubbs(2, 10)],
  ["qgrubbs type", () => all.qgrubbs(0.5, 10, N), () => all.qgrubbs(0.5, 10)],
  ["predictAr nAhead", () => all.predictAr(ar, N), () => all.predictAr(ar)],
  ["predictArima nAhead", () => all.predictArima(arima, N), () => all.predictArima(arima)],
  ["psigamma deriv", () => all.psigamma(2, N), () => all.psigamma(2)],
  ["qbirthday prob", () => all.qbirthday(N), () => all.qbirthday()],
  ["seq from", () => all.seq(N, 5), () => all.seq(undefined, 5)],
  ["seq to", () => all.seq(2, N), () => all.seq(2, undefined)],
  ["smoothEnds k", () => all.smoothEnds(x, N), () => all.smoothEnds(x)],
  ["specTaper p", () => all.specTaper(x, N), () => all.specTaper(x)],
  ["tabulate nbins", () => all.tabulate([1, 2, 2, 5], N), () => all.tabulate([1, 2, 2, 5])],
];
for (const [tag, withNull, without] of cases) { const a = show(withNull), b = show(without); console.log(a === b && !a?.startsWith("THROWN") ? "SAME-AS-DEFAULT" : "ok", "|", tag, "| NaN:", a, "| default:", b?.slice(0, 50)); }
