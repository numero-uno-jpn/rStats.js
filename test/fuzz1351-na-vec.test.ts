// Missing values in the data vectors of the functions of one, two paired or two independent samples against R (1.43.0
// stage 3, briefs/na-143.ja.md section 3, experiments/fuzz1351-na-vec.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-na-vec.json): descriptive statistics with their naRm, use, naLast and useNA,
// tests, smoothers and interpolation, effect sizes and TOST, the optimizers' starting values, spline bases and
// meta-analyses of study vectors. R's NA and NaN are rStats.js's NaN (D0399). Each field within 1e-6 (relative above 1);
// R's warnings are not compared (design rule 1: rStats.js's results carry their own).
import { describe, expect, it } from "vitest";
import * as R from "../src/api-reference.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { CompareOptions, Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-na-vec";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type In = Record<string, unknown>;
const OPT: CompareOptions = { tol: 1e-6, warnings: false };
const v = (x: number | readonly number[]): Fields => ({ v: typeof x === "number" ? [x] : [...x] });
const H = (t: Any): Fields => ({ statistic: t.statistic, p: t.pValue });
const c = (f: (i: Any, o: Any, raw: In) => Fields, options: CompareOptions = OPT): FuzzCall => ({
  call: (i, o) => f(Object.fromEntries(Object.entries(i).filter(([k]) => k !== "form").map(([k, x]) => [k, nums(x)])), o, i),
  options,
});
const OBJ = (p: number[]): number => (p[0]! - 1) ** 2 + 2 * (p[1]! + 0.5) ** 2 + (p[0]! * p[1]!) / 2;
const JAC = (p: number[]): number[] => [p[0]! ** 2, p[0]! * p[1]!, Math.sin(p[1]!)];
const flat = (m: readonly (readonly number[])[]): number[] => m.flat();
const byCols = (m: readonly (readonly number[])[]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));
const at = (y: readonly number[], idx: number[]): number[] => idx.map((k) => y[k - 1]!);
// (tau2 is iterated: REML to R's tolerance; the random effect follows it: metafor's REML stops at an absolute change
// of 1e-5 in tau2, rStats.js at the maximum, D0829, up to 2e-5 relative in these cases)
const META_OPT: CompareOptions = { ...OPT, fieldTol: { tau2: 1e-5, random: 1e-4 } };
const meta = (m: Any): Fields => ({ common: [m["TE.common"], m["seTE.common"]], random: [m["TE.random"], m["seTE.random"]], tau2: m.tau2, k: m.k });
const naLast = (o: Any): Any => (o.naLast === undefined ? {} : { naLast: o.naLast === true ? "last" : o.naLast === false ? "first" : o.naLast });
const form = (raw: In): string => (raw.form as string | undefined) ?? "default";

const CALLS: Record<string, FuzzCall> = {
  sum: c((i, o) => v(A.sum(i.x, o))),
  prod: c((i, o) => v(A.prod(i.x, o))),
  mean: c((i, o) => v(A.mean(i.x, o))),
  var: c((i, o) => v(A.variance(i.x, o))),
  sd: c((i, o) => v(A.sd(i.x, o))),
  median: c((i, o) => v(A.median(i.x, o))),
  range: c((i, o) => v(A.range(i.x, o))),
  cumsum: c((i) => v(A.cumsum(i.x))),
  cumprod: c((i) => v(A.cumprod(i.x))),
  cummax: c((i) => v(A.cummax(i.x))),
  cummin: c((i) => v(A.cummin(i.x))),
  diff: c((i) => v(A.diff(i.x))),
  quantile: c((i, o) => v(A.quantile(i.x, [0, 0.25, 0.5, 0.75, 1], o))),
  IQR: c((i, o) => v(A.IQR(i.x, o))),
  fivenum: c((i) => v(A.fivenum(i.x))),
  mad: c((i, o) => v(A.mad(i.x, o))),
  rank: c((i, o) => v(A.rank(i.x, naLast(o)))),
  tabulate: c((i) => v(A.tabulate(i.k))),
  table: c((i, o) => {
    const t = A.table(i.k, o);
    return { v: t.counts, names: t.values };
  }),
  unique: c((i) => v(A.unique(i.x))),
  cut: c((i) => v(A.cut(i.x, 3))),
  findInterval: c((i) => v(A.findInterval(i.x, [6, 9, 12]))),
  "na.omit": c((i) => v(A.naOmit(i.x))),
  hist: c((i) => {
    const h = A.hist(i.x);
    return { breaks: h.breaks, counts: h.counts };
  }),
  pretty: c((i) => v(A.pretty(i.x))),
  ecdf: c((i) => v([7, 10, 13].map(A.ecdf(i.x)))),
  density: c((i, o) => {
    const d = A.density(i.x, o);
    return { bw: d.bw, y: at(d.y, [1, 100, 256, 400, 512]) };
  }),
  "bw.nrd0": c((i) => v(A.bwNrd0(i.x))),
  "bw.nrd": c((i) => v(A.bwNrd(i.x))),
  qqnorm: c((i) => {
    const q = A.qqnorm(i.x);
    return { x: q.x, y: q.y };
  }),
  qqline: c((i) => {
    const l = A.qqline(i.x);
    return { intercept: l.intercept, slope: l.slope };
  }),
  "boxplot.stats": c((i) => {
    const b = A.boxplotStats(i.x);
    return { stats: b.stats, n: b.n, out: b.out };
  }),
  Skew: c((i) => v(A.skewness(i.x))),
  Kurt: c((i) => v(A.kurtosis(i.x))),
  Gmean: c((i, o) => v(A.geometricMean(i.x, o))),
  CoefVar: c((i, o) => v(A.cv(i.x, o))),
  MeanAD: c((i) => v(A.meanAD(i.x))),
  Mode: c((i) => {
    const m = A.modes(i.k);
    return { v: m.value, freq: m.frequency };
  }),
  "shapiro.test": c((i) => H(A.shapiroTest(i.x))),
  "ad.test": c((i) => H(A.adTest(i.x))),
  "cvm.test": c((i) => H(A.cvmTest(i.x))),
  "lillie.test": c((i) => H(A.lillieTest(i.x))),
  "sf.test": c((i) => H(A.sfTest(i.x))),
  "pearson.test": c((i) => H(A.pearsonTest(i.x))),
  "grubbs.test": c((i) => H(A.grubbsTest(i.x))),
  "z.test": c((i) => H(A.zTest(i.x, { sigmaX: 3, mu: 9 }))),
  smooth: c((i) => v(A.tukeySmooth(i.x).y)),
  smoothEnds: c((i) => v(A.smoothEnds(i.x, 3))),
  "Ckmeans.1d.dp": c((i) => {
    const r = A.ckmeans(i.x, 2);
    return { cluster: r.cluster, centers: r.centers };
  }),
  classIntervals: c((i) => ({ brks: A.classIntervals(i.x, 3, { style: "quantile" }).brks })),
  "p.adjust": c((i) => v(A.pAdjust(i.p, "holm"))),
  polyroot: c((i) => {
    const r = A.polyroot(i.x.slice(0, 5));
    const re = [...r.re].sort((a: number, b: number) => a - b);
    const mod = r.re.map((a: number, k: number) => Math.hypot(a, r.im[k])).sort((a: number, b: number) => a - b);
    return { re, mod };
  }),
  qcc: c((i) => {
    const q = A.qcc(i.x, { type: "xbar.one" });
    return { center: q.center, sd: q.stdDev, limits: [...q.limits.lcl, ...q.limits.ucl] };
  }),
  bs: c((i) => v(flat(A.bs(i.x, { df: 4 }).basis))),
  ns: c((i) => v(flat(A.ns(i.x, { df: 3 }).basis))),
  optim: c((i) => {
    const r = A.optim(i.par, OBJ);
    return { par: r.par, value: r.value };
  }, { ...OPT, tol: 1e-3 }),
  nlm: c((i) => {
    const r = A.nlm(OBJ, i.par);
    return { estimate: r.estimate, minimum: r.minimum };
  }, { ...OPT, tol: 1e-5 }),
  nlminb: c((i) => {
    const r = A.nlminb(i.par, OBJ);
    return { par: r.par, objective: r.objective };
  }, { ...OPT, tol: 1e-6 }),
  optimHess: c((i) => v(flat(A.optimHess(i.par, OBJ)))),
  grad: c((i) => v(A.grad(OBJ, i.par))),
  hessian: c((i) => v(flat(A.hessian(OBJ, i.par)))),
  jacobian: c((i) => v(flat(A.jacobian(JAC, i.par)))),
  cov: c((i, o) => v(A.cov(i.x, i.y, o))),
  cor: c((i, o) => v(A.cor(i.x, i.y, o))),
  "weighted.mean": c((i, o) => v(A.weightedMean(i.x, i.w, o))),
  "cor.test": c((i) => H(A.corTest(i.x, i.y))),
  "t.test": c((i, _o, raw) => H(form(raw) === "one" ? A.tTest(i.x) : A.tTest(i.x, i.y, { paired: form(raw) === "paired" }))),
  "wilcox.test": c((i, _o, raw) => H(form(raw) === "one" ? A.wilcoxTest(i.x, { mu: 9, exact: false }) : A.wilcoxTest(i.x, i.y, { paired: form(raw) === "paired", exact: false }))),
  approx: c((i) => v(A.approx(i.x, i.y, { xout: [7, 10, 13], ties: "mean" }).y)),
  spline: c((i) => {
    const s = A.spline(i.x, i.y, { n: 5, ties: "mean" });
    return { x: s.x, y: s.y };
  }),
  splinefun: c((i) => {
    const f = A.splinefun(i.x, i.y, { ties: "mean" });
    return v(f([7, 10, 13]));
  }),
  lowess: c((i) => {
    const l = A.lowess(i.x, i.y);
    return { x: l.x, y: l.y };
  }),
  ksmooth: c((i) => ({ y: A.ksmooth(i.x, i.y, { kernel: "normal", bandwidth: 3, xPoints: [7, 10, 13] }).y })),
  isoreg: c((i) => ({ yf: A.isoreg(i.x, i.y).yf })),
  "smooth.spline": c((i) => ({ y: A.predictSmoothSpline(A.smoothSpline(i.x, i.y, { df: 4 }), [7, 10, 13]) })),
  supsmu: c((i) => {
    const s = A.supsmu(i.x, i.y);
    return { x: s.x, y: s.y };
  }),
  line: c((i) => ({ coefficients: A.line(i.x, i.y).coefficients })),
  "loess.smooth": c((i) => {
    const l = A.loessSmooth(i.x, i.y, { evaluation: 5 });
    return { x: l.x, y: l.y };
  }),
  "bland.altman.stats": c((i) => {
    const b = A.blandAltman(i.x, i.y);
    return { "mean.diffs": b.meanDiff, lines: [b.lowerLimit, b.meanDiff, b.upperLimit] };
  }),
  mcreg: c((i) => {
    const m = A.mcreg(i.x, i.y, { methodReg: "Deming", methodCi: "analytical" });
    const est = (e: Any): number => (typeof e === "number" ? e : e.est ?? e.estimate);
    return { coef: [est(m.intercept), est(m.slope)] };
  }),
  polyserial: c((i) => v(A.polyserial(i.x, i.ord).rho), { ...OPT, tol: 1e-4 }),
  barylag: c((i) => v(A.barylag(i.x.slice(0, 5), i.y.slice(0, 5), [7, 10]))),
  roc: c((i, o) => ({ auc: A.roc(i.b, i.x, o).auc })),
  "prop.test": c((i) => H(A.propTest(i.s, i.n))),
  "pairwise.prop.test": c((i) => ({ p: byCols(A.pairwisePropTest(i.s, i.n).pValue) })),
  "prop.trend.test": c((i) => H(A.propTrendTest(i.s, i.n))),
  "var.test": c((i) => H(A.varTest(i.x, i.y2))),
  "ansari.test": c((i) => H(A.ansariTest(i.x, i.y2, { exact: false }))),
  "mood.test": c((i) => H(A.moodTest(i.x, i.y2))),
  "ks.test": c((i) => H(A.ksTest(i.x, i.y2))),
  "brunner.munzel.test": c((i) => H(A.brunnerMunzelTest(i.x, i.y2))),
  cohens_d: c((i) => v(A.cohensD(i.x, i.y2).value)),
  hedges_g: c((i) => v(A.hedgesG(i.x, i.y2).value)),
  tost: c((i) => ({ p: A.tost(i.x, i.y2).pValue })),
  t_TOST: c((i) => {
    const r = A.tTOST(i.x, i.y2, { eqb: 2 });
    return { p: [r.tTest.pValue, r.lower.pValue, r.upper.pValue] };
  }),
  log_TOST: c((i) => {
    const r = A.logTOST(i.x.map((a: number) => Math.abs(a) + 1), i.y2.map((a: number) => Math.abs(a) + 1));
    return { p: [r.tTest.pValue, r.lower.pValue, r.upper.pValue] };
  }),
  wilcox_TOST: c((i) => {
    const r = A.wilcoxTOST(i.x, i.y2, { eqb: 2 });
    return { p: [r.test.pValue, r.lower.pValue, r.upper.pValue] };
  }),
  metagen: c((i) => meta(A.metagen(i.te, i.se)), META_OPT),
  metabin: c((i) => meta(A.metabin(i.e1, i.n1, i.e2, i.n2)), META_OPT),
  metacont: c((i) => meta(A.metacont(i.n1, i.m1, i.sd1, i.n2, i.m2, i.sd2)), META_OPT),
  // (R's metaprop defaults to the GLMM, rStats.js's metapropGlmm)
  metaprop: c((i) => meta(A.metapropGlmm(i.e1, i.n1)), META_OPT),
  metamean: c((i) => meta(A.metamean(i.n1, i.m1, i.sd1)), META_OPT),
  metarate: c((i) => meta(A.metarate(i.e1, i.ti1)), META_OPT),
  metacor: c((i) => meta(A.metacor(i.r, i.n1)), META_OPT),
  metainc: c((i) => meta(A.metainc(i.e1, i.ti1, i.e2, i.ti2)), META_OPT),
  escalc: c((i) => {
    const e = A.escalc("SMD", { m1i: i.m1, sd1i: i.sd1, n1i: i.n1, m2i: i.m2, sd2i: i.sd2, n2i: i.n2 });
    return { yi: e.yi, vi: e.vi };
  }),
};

const place = (c: FuzzCase): string => c.factors?.naPlace ?? "";
const rErr = (c: FuzzCase, re: RegExp): boolean => re.test(c.r.error ?? "");
/** R gives a value where rStats.js throws a message matching re */
const weThrow = (re: RegExp) => (c: FuzzCase): boolean => c.r.error === undefined && (() => {
  try {
    CALLS[c.fn]!.call(c.input, {});
    return false;
  } catch (e) {
    return re.test((e as Error).message);
  }
})();
const KNOWN: KnownFuzz[] = [
  ...["Skew", "Kurt", "MeanAD", "Mode"].map((fn): KnownFuzz => ({ fn, when: () => true, reason: "D1147: DescTools' Skew, Kurt, MeanAD and Mode (na.rm = FALSE) return NA; rStats.js drops the missing values" })),
  { fn: "table", when: (c) => c.factors?.naKind === "NaN" && c.opts.useNA !== undefined && c.opts.useNA !== "no", reason: "D0399: R counts NaN and NA apart (useNA); rStats.js has one NaN" },
  { fn: "Ckmeans.1d.dp", when: weThrow(/finite values only/), reason: "D1389: Ckmeans.1d.dp does not check for NA (NA centers); rStats.js refuses missing values" },
  { fn: "pearson.test", when: weThrow(/degrees of freedom/), reason: "D0966: with two values or none left nortest's pearson.test returns a statistic without degrees of freedom; rStats.js stops" },
  ...["qqline", "grubbs.test", "mood.test", "brunner.munzel.test", "cohens_d", "hedges_g", "bland.altman.stats", "ns"].map((fn): KnownFuzz => ({
    fn, when: weThrow(/empty|only NAs|at least 2|not enough|fewer than 2|knots match/), reason: "D1423: too little left after the missing values: R returns NA, NaN or a number without meaning; rStats.js stops",
  })),
  { fn: "lowess", when: weThrow(/'y' contains missing values/), reason: "D1424 (r-fails): R's lowess does not smooth with an NA in y; rStats.js stops" },
  { fn: "loess.smooth", when: (c) => place(c) === "keep2", reason: "D1424 (r-fails): loess.smooth on two values returns zeros (\"span too small\"); rStats.js fits them" },
  // (1.47.0: the meta functions leave out a study with a missing value, as meta; before, an error)
  ...([["metabin", "metabin", "n1"], ["metainc", "metainc", "ti1"]] as const).map(([fn, f, size]): KnownFuzz => ({
    fn,
    when: (c) => {
      // checked: rStats.js's pooled values are those of the studies without a missing value (NaN when none is left)
      const e1 = nums(c.input.e1), n = nums(c.input[size]), keep = e1.map((v, i) => !Number.isNaN(v) && !Number.isNaN(n[i]!));
      const ours = A[f](...(fn === "metabin" ? [c.input.e1, c.input.n1, c.input.e2, c.input.n2] : [c.input.e1, c.input.ti1, c.input.e2, c.input.ti2]).map(nums));
      if (!keep.includes(true)) return Number.isNaN(ours["TE.common"]);
      const sub = A[f](...(fn === "metabin" ? [c.input.e1, c.input.n1, c.input.e2, c.input.n2] : [c.input.e1, c.input.ti1, c.input.e2, c.input.ti2]).map((v) => nums(v).filter((_, i) => keep[i])));
      return e1.some((v, i) => Number.isNaN(v) && !Number.isNaN(n[i]!)) && Object.is(ours["TE.common"], sub["TE.common"]) && Object.is(ours["seTE.common"], sub["seTE.common"]);
    },
    reason: "D1425: meta's Mantel-Haenszel sums leave out a missing event count term by term, so that the study is in the other sum (no events counted); rStats.js leaves the study out of both",
  })),
  { fn: "metaprop", when: (c) => rErr(c, /'n' must be a positive integer|'x' must be nonnegative/), reason: "D1425: meta's metaprop stops on a missing n; rStats.js leaves the study out, as for a missing event count" },
  { fn: "log_TOST", when: (c) => rErr(c, /missing value where/), reason: "D1426 (r-fails): TOSTER's log_TOST stops on any missing value; rStats.js leaves them out as tTOST" },
  { fn: "barylag", when: (c) => rErr(c, /missing value where/), reason: "D1426 (r-fails): pracma's barylag stops on a missing node; rStats.js returns NaN" },
  ...["nlminb", "hessian", "jacobian"].map((fn): KnownFuzz => ({ fn, when: weThrow(/missing value in 'start'|is NaN/), reason: "D1427: R returns NA (nlminb: objective Inf) at a missing starting point; rStats.js stops" })),
  { fn: "qcc", when: (c) => Number.isNaN(nums((c.r.value as Any)?.center)[0]), reason: "D1428 (r-fails): qcc's xbar.one chart is NA with one missing value; rStats.js leaves it out" },
  {
    fn: "ksmooth",
    when: (c) => {
      // checked: rStats.js's values are those of the pairs with an observed x (a missing y propagates, as R's)
      const x = nums(c.input.x), y = nums(c.input.y), o = { kernel: "normal" as const, bandwidth: 3, xPoints: [7, 10, 13] };
      const keep = x.map((v) => !Number.isNaN(v));
      const a = A.ksmooth(x, y, o).y, b = A.ksmooth(x.filter((_, i) => keep[i]), y.filter((_, i) => keep[i]), o).y;
      return keep.includes(false) && (a as number[]).every((v: number, i: number) => Object.is(v, (b as number[])[i]));
    },
    reason: "D1429 (r-bug, suspected): R's ksmooth sorts a missing x last and counts its y at the upper evaluation points (NA with the normal kernel); rStats.js leaves out a pair with a missing x (a missing y gives NaN near its x, as R's, from 1.47.0)",
  },
];

describe("missing values in the data vectors against R (fuzz1351-na-vec)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});

