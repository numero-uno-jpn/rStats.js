// Exported functions that until 1.34.0 were compared with R only through the functions they call (test/comparisons.json
// found them), compared here directly with R's values: the plot data of /plot, which lay out results of rStats.js
// (qqnorm and qqline, boxplot.stats, density and lm's influence measures from test/fixtures/plotstats.json, hist and
// ecdf, acf, forecast's meanf, pROC's roc, lm's confint and predict, qcc, cusum and ewma, BlandAltmanLeh), the
// Kenward-Roger covariance (pbkrtest's vcovAdj and get_Lb_ddf in test/fixtures/emmeans123.json) and spec.taper
// (test/fixtures/compare134.json from oracle/compare134.R). The fixtures are those of the functions' own tests.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { blandAltman, hist, lm, qnorm, svd } from "../src/index.js";
import { cusum, ewma, qcc, type QccData, type QccOptions } from "../src/entries/descriptive.js";
import { acf, meanf, specTaper } from "../src/entries/timeseries.js";
import { lmer } from "../src/entries/mixed.js";
import { kenwardRoger } from "../src/entries/emmeans.js";
import {
  acfPlotData, blandAltmanPlotData, boxplotData, coefPlotData, cusumPlotData, densityPlotData, ecdfPlotData, ewmaPlotData,
  forecastPlotData, histPlotData, lmDiagnosticsData, predictionBandData, qccPlotData, qqPlotData, rocPlotData,
} from "../src/entries/plot.js";
import { loadFixture, num } from "./helpers/fixture.js";
import { arg, defined, loadHTestFixture } from "./helpers/htest.js";
import { makeRoc } from "./helpers/roc.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const json = (name: string): Any => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8"));
const n = (v: unknown): number => (v === null ? NaN : num(v as string | number));
const arr = (v: unknown): number[] => (v === undefined || v === null ? [] : Array.isArray(v) ? v.map(n) : [n(v)]);

/** Expects a and e equal within tol relative to max(|e[i]|, floor) (NaN matching NaN, infinities equal) */
function near(a: readonly number[], e: readonly number[], tol: number, floor = 1e-300, what = ""): void {
  expect(a.length, `${what} length`).toBe(e.length);
  e.forEach((t, i) => {
    const v = a[i]!;
    if (Number.isNaN(t)) return expect(v, `${what}[${i}]`).toBeNaN();
    if (v === t) return;
    expect(Math.abs(v - t) / Math.max(Math.abs(t), floor), `${what}[${i}] ${v} vs R ${t}`).toBeLessThanOrEqual(tol);
  });
}
/** floor for values that pass through 0: a small part of the largest |value| */
const scaleOf = (e: readonly number[]): number => 1e-3 * Math.max(...e.filter(Number.isFinite).map(Math.abs), 1e-300);

// ---------------------------------------------------------------------------------------------------------------
// qqnorm, boxplot.stats, density and lm's influence measures (oracle/plotstats.R)
const ps = json("plotstats");
const samples: Record<string, number[]> = Object.fromEntries(Object.entries(ps.qqnorm as Record<string, Any>).map(([k, v]) => [k, arr(v.y)]));

describe("qqPlotData against R's qqnorm and qqline", () => {
  for (const [k, v] of Object.entries(ps.qqnorm as Record<string, Any>)) {
    it(k, () => {
      const d = qqPlotData(arr(v.y));
      // the plot leaves out the missing values (R's qqnorm gives NA for them)
      const keep = arr(v.x).map((x) => !Number.isNaN(x));
      near(d.layers.points.map((p) => p.x), arr(v.x).filter((_, i) => keep[i]), 2e-15, 1e-300, "x");
      near(d.layers.points.map((p) => p.y), arr(v.qy).filter((_, i) => keep[i]), 0, 1e-300, "y");
      if (v.slope === undefined) return;
      near([d.meta.slope, d.meta.intercept], [n(v.slope), n(v.intercept)], 1e-14, 1e-300, "line");
      const xs = arr(v.x).filter((x) => !Number.isNaN(x));
      const ends = [Math.min(...xs), Math.max(...xs)].map((x) => n(v.intercept) + n(v.slope) * x);
      near(d.layers.line.map((p) => p.y), ends, 1e-14, scaleOf(ends), "line ends");
    });
  }
});

describe("boxplotData against R's boxplot.stats", () => {
  const check = (box: Any, outliers: number[], v: Any): void => {
    near([box.lower, box.q1, box.median, box.q3, box.upper], arr(v.stats), 0, 1e-300, "stats");
    expect(box.n).toBe(n(v.n));
    near([box.notchLower, box.notchUpper], arr(v.conf), 1e-15, 1e-300, "conf");
    expect(outliers).toEqual(arr(v.out));
  };
  for (const [k, v] of Object.entries(ps.boxplot as Record<string, Any>)) {
    if (v.y !== undefined) continue;
    it(k, () => {
      const d = boxplotData(samples[v.sample]!, { coef: n(v.coef) });
      check(d.layers.boxes[0], d.layers.outliers.map((o) => o.y), v);
    });
  }
  it("groups", () => {
    const d = boxplotData({ a: samples.small!, b: samples.ties!, c: samples.precip! });
    for (const [g, s] of [["a", "small"], ["b", "ties"], ["c", "precip"]] as const) {
      check(d.layers.boxes.find((b) => b.group === g), d.layers.outliers.filter((o) => o.group === g).map((o) => o.y), ps.boxplot[`${s} 1.5`]);
    }
  });
});

describe("densityPlotData against R's density", () => {
  for (const [k, v] of Object.entries(ps.density as Record<string, Any>)) {
    if (v.d !== undefined || v.sample === undefined) continue;
    it(k, () => {
      const y = samples[v.sample]!;
      const d = densityPlotData(y, { kernel: v.kernel });
      const x = arr(v.x), dy = arr(v.y);
      near([d.meta.bw], [n(v.bw)], 1e-15, 1e-300, "bw");
      expect(d.meta.n).toBe(n(v.n));
      // relative to the grid's and the curve's largest values (FFT round-off, as in test/plotstats.test.ts)
      near(d.layers.curve.map((p) => p.x), x, 1e-14, Math.max(...x.map(Math.abs)), "x");
      near(d.layers.curve.map((p) => p.y), dy, 1e-11, Math.max(...dy), "y");
      expect(d.layers.rug.map((r) => r.x)).toEqual(y.filter(Number.isFinite));
    });
  }
});

describe("lmDiagnosticsData against R's influence measures", () => {
  for (const [k, c] of Object.entries(ps.influence as Record<string, Any>)) {
    it(k, () => {
      const X = (c.X as Any[][]).map((r) => r.map(n));
      const intercept = X.every((r) => r[0] === 1);
      const cols = intercept ? X.map((r) => r.slice(1)) : X;
      const w = c.w ? arr(c.w) : undefined;
      const fit = lm(cols, arr(c.y), { intercept, ...(w ? { weights: w } : {}) });
      const d = lmDiagnosticsData(fit);
      const used = arr(c.hat).map((_, i) => i).filter((i) => (w?.[i] ?? 1) > 0);
      const pick = (v: number[]): number[] => used.map((i) => v[i]!);
      const fitted = pick(arr(c.fitted)), res = pick(arr(c.residuals).map((r, i) => Math.sqrt(w?.[i] ?? 1) * r));
      const rs = pick(arr(c.rstandard)), hat = pick(arr(c.hat)), cooks = pick(arr(c.cooks));
      near(d.layers.residualsFitted.map((p) => p.x), fitted, 1e-12, scaleOf(fitted), "fitted");
      near(d.layers.residualsFitted.map((p) => p.y), res, 1e-12, scaleOf(res), "residuals");
      near(d.layers.qq.map((p) => p.y), rs, 1e-12, 1e-300, "rstandard");
      near(d.layers.scaleLocation.map((p) => p.y), rs.map((v) => Math.sqrt(Math.abs(v))), 1e-12, 1e-300, "sqrt |rstandard|");
      near(d.layers.leverage.map((p) => p.x), hat, 1e-12, 1e-300, "hat");
      near(d.layers.leverage.map((p) => p.cooks), cooks, 1e-12, 1e-300, "cooks");
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------
describe("histPlotData against R's hist", () => {
  loadFixture("hist").cases.forEach((c, i) => {
    it(`case ${i}`, () => {
      const a = c.args as Any;
      const b = a.breaks;
      const breaks = typeof b === "string" && Number.isNaN(Number(b)) ? b : b === undefined ? undefined : arr(b);
      const opts = defined({ breaks: Array.isArray(breaks) && breaks.length === 1 ? breaks[0] : breaks, right: typeof a.right === "boolean" ? a.right : undefined }) as Any;
      const e = c.expected as Any;
      if (e.error !== undefined) return expect(() => histPlotData(arr(a.x), opts)).toThrow();
      const bars = histPlotData(arr(a.x), opts).layers.bars;
      const br = arr(e.breaks);
      near(bars.map((r) => r.x0), br.slice(0, -1), 1e-14, scaleOf(br), "x0");
      near(bars.map((r) => r.x1), br.slice(1), 1e-14, scaleOf(br), "x1");
      near(bars.map((r) => r.mid), arr(e.mids), 1e-14, scaleOf(br), "mids");
      expect(bars.map((r) => r.count)).toEqual(arr(e.counts));
      near(bars.map((r) => r.density), arr(e.density), 1e-14, 1e-300, "density");
      // a hist result as the argument gives the same bars
      expect(histPlotData(hist(arr(a.x), opts)).layers.bars).toEqual(bars);
    });
  });
});

describe("ecdfPlotData against R's ecdf", () => {
  loadFixture("ecdf").cases.forEach((c, i) => {
    it(`case ${i}`, () => {
      const steps = ecdfPlotData(arr(c.args.x)).layers.steps;
      const F = (q: number): number => steps.filter((s) => s.x <= q).at(-1)?.y ?? 0;
      near(arr(c.args.q).map(F), arr((c.expected as Any).value), 1e-15, 1e-300, "Fn");
    });
  });
});

describe("acfPlotData against R's acf (and plot.acf's band)", () => {
  const fx = json("acf");
  const lh = [2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9, 1.8, 2.7, 3,
    2.3, 2, 2, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1, 3.4, 3, 2.9];
  for (const type of ["correlation", "covariance", "partial"] as const) {
    it(type, () => {
      const e = fx[`acf_lh_${type}`].value;
      const d = acfPlotData(acf(lh, { type }));
      near(d.layers.bars.map((b) => b.lag), arr(e.lag), 0, 1e-300, "lag");
      near(d.layers.bars.map((b) => b.acf), arr(e.acf), 1e-13, 1e-300, "acf");
      // plot.acf draws +- qnorm((1 + ci) / 2) / sqrt(n.used), ci = 0.95 (white noise)
      const clim = qnorm(0.975) / Math.sqrt(n(e["n.used"]));
      for (const b of d.layers.band) near([b.lower, b.upper], [-clim, clim], 1e-15, 1e-300, "band");
    });
  }
});

describe("forecastPlotData against forecast's meanf", () => {
  const fx = json("forecastSimple");
  const nile = arr(fx.data.nile);
  it("meanf with three levels", () => {
    const e = fx.basic.meanf_lvl;
    const d = forecastPlotData(nile, meanf(nile, { h: 3, level: [50, 90, 99] }));
    expect(d.layers.history.map((p) => p.y)).toEqual(nile);
    near(d.layers.mean.map((p) => p.y), arr(e.mean), 1e-12, 1e-300, "mean");
    expect(d.layers.mean.map((p) => p.x)).toEqual([101, 102, 103]);
    arr(e.level).forEach((lv, j) => {
      const rows = d.layers.intervals.filter((r) => r.level === lv);
      near(rows.map((r) => r.lower), (e.lower as Any[][]).map((r) => n(r[j])), 1e-12, 1e-300, `lower ${lv}`);
      near(rows.map((r) => r.upper), (e.upper as Any[][]).map((r) => n(r[j])), 1e-12, 1e-300, `upper ${lv}`);
    });
  });
});

describe("rocPlotData against pROC's roc", () => {
  loadHTestFixture("roc").cases.forEach((c, i) => {
    if (c.expected.thresholds === undefined) return;
    it(`case ${i}`, () => {
      const d = rocPlotData(makeRoc(c.args));
      const sens = arr(c.expected.sensitivities), spec = arr(c.expected.specificities), th = arr(c.expected.thresholds);
      const r = th.map((t, k) => ({ x: 1 - spec[k]!, y: sens[k]!, threshold: t })).sort((a, b) => a.x - b.x || a.y - b.y);
      const curve = d.layers.curve;
      near(curve.map((p) => p.x), r.map((p) => p.x), 1e-13, 1, "1 - specificity");
      near(curve.map((p) => p.y), r.map((p) => p.y), 1e-13, 1, "sensitivity");
      near(curve.map((p) => p.threshold), r.map((p) => p.threshold), 1e-13, 1e-300, "threshold");
      const youden = Math.max(...r.map((p) => p.y - p.x));
      near([d.layers.best[0]!.youden as number], [youden], 1e-13, 1, "Youden");
    });
  });
});

describe("coefPlotData and predictionBandData against R's confint and predict of lm", () => {
  loadHTestFixture("lm").cases.forEach((c, i) => {
    const e = c.expected as Any;
    if (e.error !== undefined || e.confLower === undefined) return;
    it(`case ${i}`, () => {
      const fit = lm(arg.mat(c.args.x)!, arg.vec(c.args.y)!, defined({ intercept: arg.bool(c.args.intercept), weights: arg.vec(c.args.weights) }));
      const level = arg.num(c.args.level) ?? 0.95;
      // nearly collinear columns: agreement to eps times the condition number (as in test/lm.test.ts)
      const x = arg.mat(c.args.x)!.map((r) => (fit.intercept ? [1, ...r] : r));
      const sv = svd(x, { nu: 0, nv: 0 }).d.slice(0, fit.rank);
      const tol = Math.max(1e-12, 1e-15 * (sv[0]! / sv.at(-1)!));
      const coefs = coefPlotData(fit, { level }).layers.coefficients;
      // (with the aliased coefficients, NA in R)
      const est = arr(e.coefficients);
      near(coefs.map((r) => r.estimate), est, tol, 1, "estimate");
      near(coefs.map((r) => r.lower), arr(e.confLower), tol, 1, "lower");
      near(coefs.map((r) => r.upper), arr(e.confUpper), tol, 1, "upper");
      const nd = arg.mat(c.args.newdata);
      if (nd === undefined) return;
      const band = predictionBandData(fit, nd, { level }).layers.band;
      near(band.map((r) => r.fit), arr(e.predict), tol, 1, "fit");
      near(band.map((r) => r.confLower), arr(e.confidenceLower), tol, 1, "confidence lower");
      near(band.map((r) => r.confUpper), arr(e.confidenceUpper), tol, 1, "confidence upper");
      near(band.map((r) => r.predLower), arr(e.predictionLower), tol, 1, "prediction lower");
      near(band.map((r) => r.predUpper), arr(e.predictionUpper), tol, 1, "prediction upper");
    });
  });
});

// ---------------------------------------------------------------------------------------------------------------
describe("qccPlotData, cusumPlotData and ewmaPlotData against qcc", () => {
  const fx = json("qcc");
  const mats = fx.data.mats as Record<string, Any[][]>, vecs = fx.data.vecs as Record<string, number[]>;
  const rows = (m: unknown): number[][] => (Array.isArray(m) && Array.isArray(m[0]) ? (m as number[][]) : arr(m).length ? [arr(m)] : []);
  const indices = (v: unknown): number[] => arr(v).filter((x) => !Number.isNaN(x));
  // the arguments of a case of fx.qcc (as in test/qcc.test.ts)
  function chartArgs(c: Any): [QccData, QccOptions] {
    const d: Any = mats[c.data] ?? vecs[c.data]!;
    const sizes = c.sizes ? vecs[c.sizes] : c.size;
    const o: Any = { type: c.type };
    if (c.std) o.stdDev = c.std;
    if (c.stdnum !== undefined) o.stdDev = c.stdnum;
    if (c.center !== undefined) o.center = c.center;
    if (c.nsigmas !== undefined) o.nsigmas = c.nsigmas;
    if (c.conf !== undefined) o.confidenceLevel = c.conf;
    if (c.limits) o.limits = c.limits;
    if (c.runlen) o.runLength = c.runlen;
    if (c.split) {
      const k = c.split as number;
      o.newdata = d.slice(k);
      if (sizes !== undefined) Object.assign(o, Array.isArray(sizes) ? { sizes: sizes.slice(0, k), newsizes: sizes.slice(k) } : { sizes, newsizes: sizes });
      return [d.slice(0, k), o];
    }
    if (sizes !== undefined) o.sizes = sizes;
    return [d, o];
  }
  it("qccPlotData: R's statistics, center, limits and violations", () => {
    for (const c of fx.qcc as Any[]) {
      if (c.error) continue;
      const key = JSON.stringify({ ...c, result: undefined, warnings: undefined });
      const r = c.result, [d, o] = chartArgs(c);
      const p = qccPlotData(qcc(d, o));
      const stats = [...arr(r.statistics), ...arr(r.newstats)];
      near(p.layers.points.map((q) => q.y), stats, 1e-12, 1, `${key} statistics`);
      const L = rows(r.limits).map(arr), at = <T>(v: T[], i: number): T => v[Math.min(i, v.length - 1)]!;
      const tol = c.type === "R" && c.conf ? 1e-6 : 1e-11; // R's qtukey (test/qcc.test.ts)
      near(p.layers.limits.map((q) => q.lcl), stats.map((_, i) => at(L, i)[0]!), tol, 1, `${key} lcl`);
      near(p.layers.limits.map((q) => q.ucl), stats.map((_, i) => at(L, i)[1]!), tol, 1, `${key} ucl`);
      near(p.layers.limits.map((q) => q.center), stats.map((_, i) => at(arr(r.center), i)), 1e-12, 1, `${key} center`);
      const beyond = new Set(indices(r.beyond)), runs = new Set(indices(r.runs));
      expect(p.layers.points.map((q) => q.status), key).toEqual(
        stats.map((_, i) => (beyond.has(i + 1) ? "beyond limits" : runs.has(i + 1) ? "violating run" : "in control")),
      );
    }
  });
  const dataOf = (c: Any): Any[] => mats[c.data] ?? vecs[c.data]!;
  it("cusumPlotData: R's cumulative sums and the groups beyond the decision interval", () => {
    for (const c of fx.cusum as Any[]) {
      if (c.error) continue;
      const o: Any = {};
      if (c.h) o.decisionInterval = c.h;
      if (c.shift) o.seShift = c.shift;
      if (c.head !== undefined) o.headStart = c.head;
      if (c.std) o.stdDev = c.std;
      if (c.stdnum !== undefined) o.stdDev = c.stdnum;
      if (c.center !== undefined) o.center = c.center;
      const d = dataOf(c), key = JSON.stringify({ ...c, result: undefined }), r = c.result;
      const p = cusumPlotData(c.split ? cusum(d.slice(0, c.split), { ...o, newdata: d.slice(c.split) }) : cusum(d, o));
      for (const [side, sums, bad] of [["upper", r.pos, r.upper], ["lower", r.neg, r.lower]] as const) {
        const rows_ = p.layers.sums.filter((s) => s.side === side);
        near(rows_.map((s) => s.y), arr(sums), 1e-11, 1, `${key} ${side}`);
        expect(rows_.flatMap((s) => (s.violation ? [s.x] : [])), `${key} ${side} violations`).toEqual(indices(bad));
      }
    }
  });
  it("ewmaPlotData: R's statistics, smoothed values, limits and violations", () => {
    for (const c of fx.ewma as Any[]) {
      const o: Any = {};
      if (c.lambda !== undefined) o.lambda = c.lambda;
      if (c.nsigmas !== undefined) o.nsigmas = c.nsigmas;
      if (c.stdnum !== undefined) o.stdDev = c.stdnum;
      if (c.center !== undefined) o.center = c.center;
      const d = dataOf(c), key = JSON.stringify({ ...c, result: undefined }), r = c.result;
      const p = ewmaPlotData(c.split ? ewma(d.slice(0, c.split), { ...o, newdata: d.slice(c.split) }) : ewma(d, o));
      // (R's ewma object keeps the new data's statistics apart, not in the fixture)
      const stats = arr(r.statistics);
      near(p.layers.points.slice(0, stats.length).map((q) => q.y), stats, 1e-12, 1, `${key} statistics`);
      near(p.layers.smooth.map((q) => q.y), arr(r.y), 1e-12, 1, `${key} y`);
      const L = rows(r.limits).map(arr);
      near(p.layers.smooth.map((q) => q.lcl), L.map((x) => x[0]!), 1e-12, 1, `${key} lcl`);
      near(p.layers.smooth.map((q) => q.ucl), L.map((x) => x[1]!), 1e-12, 1, `${key} ucl`);
      near([p.layers.center[0]!.y], [n(r.center)], 1e-12, 1, `${key} center`);
      expect(p.layers.smooth.flatMap((q) => (q.violation ? [q.x] : [])), `${key} violations`).toEqual(indices(r.violations));
    }
  });
});

describe("blandAltmanPlotData against BlandAltmanLeh's bland.altman.stats", () => {
  loadHTestFixture("blandAltman").cases.forEach((c, i) => {
    const e = c.expected as Any;
    if (e.error !== undefined || c.reference !== undefined || c.args.scale !== undefined || e.means === undefined) return;
    it(`case ${i}`, () => {
      const mode = arg.num(c.args.mode), two = arg.num(c.args.two), confLevel = arg.num(c.args.confInt);
      let f;
      try {
        f = blandAltman(arg.vec(c.args.x)!, arg.vec(c.args.y)!, { ciMethod: "package", ...defined({ mode: mode as 1 | undefined, two, confLevel }) });
      } catch {
        return; // fewer than two pairs or a level outside [0, 1]: errors here, NaN in R (test/blandAltman.test.ts)
      }
      const p = blandAltmanPlotData(f);
      const floor = Math.abs(n(e["critical.diff"]));
      near(p.layers.points.map((q) => q.x), arr(e.means), 1e-14, 1e-300, "means");
      near(p.layers.points.map((q) => q.y), arr(e.diffs), 1e-14, 1e-300, "diffs");
      near(p.layers.lines.map((q) => q.y), ["lower.limit", "mean.diffs", "upper.limit"].map((k) => n(e.lines[k])), 1e-14, floor, "lines");
      const ci = ["lower.limit.ci.lower", "lower.limit.ci.upper", "mean.diff.ci.lower", "mean.diff.ci.upper", "upper.limit.ci.lower", "upper.limit.ci.upper"];
      near(p.layers.intervals.flatMap((q) => [q.lower!, q.upper!]), ci.map((k) => n(e["CI.lines"][k])), 1e-14, floor, "CI.lines");
    });
  });
});

// ---------------------------------------------------------------------------------------------------------------
describe("kenwardRoger against pbkrtest's vcovAdj and get_Lb_ddf", () => {
  const o = json("emmeans123").lmer;
  const d = o.data as Any[];
  const data = { S: d.map((r) => r.S), A: d.map((r) => r.A), t: d.map((r) => r.t), I: d.map((r) => r.I), y: d.map((r) => r.y) };
  // the fits' θ differ from lme4's by the optimiser (test/emmeans123.test.ts compares at lme4's θ to 1e-9)
  const forms: Record<string, [string, number]> = { ri: ["y ~ A + t + (1 | S)", 1e-8], rs: ["y ~ A * t + (1 + t | S)", 1e-4], cr: ["y ~ A + t + (1 | S) + (1 | I)", 1e-6] };
  for (const [nm, [f, tol]] of Object.entries(forms)) {
    it(nm, () => {
      const kr = kenwardRoger(lmer(f, data));
      const adj = o[nm].adj.value.vcovAdj as number[][];
      adj.forEach((row, i) => near(kr.vcovAdj[i]!, row, tol, Math.abs(adj[i]![i]!), `vcovAdj[${i}]`));
      const L = o[nm].emm_default.value.linfct as number[][];
      near(L.map((l) => kr.ddf([l])), arr(o[nm].Lb_ddf.value), tol, 1e-300, "ddf");
    });
  }
});

describe("specTaper against R's spec.taper", () => {
  it("split cosine bells", () => {
    for (const c of json("compare134").specTaper as Any[]) near(specTaper(arr(c.x), n(c.p)), arr(c.value), 1e-15, 1e-300, `p = ${c.p}, n = ${arr(c.x).length}`);
  });
  it("R's error", () => {
    expect(() => specTaper([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.6)).toThrow(json("compare134").specTaperError);
  });
});
