// smoothSpline (smooth.spline) with predictSmoothSpline, and loess with predictLoess and anovaLoess, on covering arrays
// of their options and the input axes (1.35.1 P2, briefs/check-1.35.1.ja.md; experiments/fuzz1351-smoothing-models.R,
// the arrays briefs/check-1.35.1/arrays/fuzz1351-smoothing-models.json). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { anovaLoess, loess, predictLoess, predictSmoothSpline, smoothSpline } from "../src/entries/smoothing.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzz, fuzzCases, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-smoothing-models";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;

const warned = (f: () => Fields): Fields => {
  const warnings: string[] = [];
  const previous = setWarningHandler((w) => { warnings.push(...(Array.isArray(w) ? w : [String((w as { message?: string }).message ?? w)])); });
  try {
    const v = f();
    return { ...v, warnings: [...new Set([...((v.warnings as string[] | undefined) ?? []), ...warnings])] };
  } finally {
    setWarningHandler(previous);
  }
};
const splineOpts = (o: Opts): Opts => {
  const out: Opts = { ...o };
  if (o.w !== undefined) out.w = nums(o.w);
  if (o.controlSpar !== undefined) out.controlSpar = Object.fromEntries(Object.entries(o.controlSpar).map(([k, v]) => [k, nums(v)[0]]));
  return out;
};
const splineOf = (i: Opts, o: Opts) => smoothSpline(nums(i.x), nums(i.y), splineOpts(o));
const loessOpts = (i: Opts, o: Opts): Opts => {
  const out: Opts = { ...o };
  // (the factors' levels of degree are the strings "0", "1", "2"; R takes them as numbers)
  if (o.degree !== undefined) out.degree = Number(o.degree);
  // R names x2 (the second predictor, 0-based index 1 of rStats.js's)
  if (o.parametric !== undefined) out.parametric = [1];
  if (o.dropSquare !== undefined) out.dropSquare = [1];
  if (i.weights !== undefined) out.weights = nums(i.weights);
  return out;
};
// the formula interface, as R's call (rows with a missing value left out)
const loessOf = (i: Opts, o: Opts) => {
  const data: Record<string, number[]> = { y: nums(i.y), x: nums(i.x), ...(i.x2 === undefined ? {} : { x2: nums(i.x2) }) };
  return loess(i.x2 === undefined ? "y ~ x" : "y ~ x + x2", data, loessOpts(i, o));
};

const CALLS: Record<string, FuzzCall> = {
  "smooth.spline": {
    call: (i, o) => warned(() => {
      const s = splineOf(i, o);
      return {
        x: s.x, y: s.y, w: s.w, lev: s.lev, df: s.df, lambda: s.lambda, spar: s.spar, crit: s.crit, cvCrit: s.cvCrit,
        penCrit: s.penCrit, nk: s.fit.nk, warnings: s.warnings,
      };
    }),
  },
  "predict.smooth.spline": {
    call: (i, o) => warned(() => ({ y: predictSmoothSpline(unreportedFit(() => splineOf(i, camelOptions(i.fitOpts))), nums(i.newx), o as Opts) })),
  },
  loess: {
    call: (i, o) => warned(() => {
      const f = loessOf(i, o);
      return { fitted: f.fitted, enp: f.enp, s: f.s, oneDelta: f.oneDelta, twoDelta: f.twoDelta, traceHat: f.traceHat, warnings: f.warnings };
    }),
  },
  "predict.loess": {
    call: (i, o) => warned(() => {
      const f = unreportedFit(() => loessOf(i, camelOptions(i.fitOpts)));
      const nx = nums(i.newx), nx2 = nums(i.newx2);
      const p = predictLoess(f, i.x2 === undefined ? nx : nx.map((v, k) => [v, nx2[k]!]), o as Opts);
      return (o as Opts).se === true ? { fit: p.fit, se: p.se!, residualScale: p.residualScale!, df: p.df! } : { fit: p.fit };
    }),
  },
  "anova.loess": {
    call: (i) => warned(() => {
      const o = camelOptions(i.fitOpts) as Opts;
      const f1 = unreportedFit(() => loessOf(i, o));
      const { enpTarget: _e, ...rest } = o;
      const f2 = unreportedFit(() => loessOf(i, { ...rest, span: Number(i.span2) }));
      const a = anovaLoess(f1, f2);
      return { enp: a.enp, rss: a.rss, fValue: a.fValue, pValue: a.pValue, warnings: a.warnings };
    }),
  },
};

/** A fit made again for a derived case: its own warnings belong to its own case, not to this one */
function unreportedFit<T>(f: () => T): T {
  const previous = setWarningHandler(() => undefined);
  try {
    return f();
  } finally {
    setWarningHandler(previous);
  }
}

// ---- the known differences ----
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const LOESS_FNS = ["loess", "predict.loess", "anova.loess"];
/** The options of the loess fit of a case (its own, or the fit's of a predict or anova case) */
const fitOpts = (c: FuzzCase): Opts => (c.fn === "loess" ? c.opts : (c.input.fitOpts ?? {})) as Opts;
/** The loess case a predict or anova case was made from (the same data and options; R's warnings of the fit are its) */
const loessCase = (() => {
  let byKey: Map<string, FuzzCase> | undefined;
  const key = (i: Opts, o: unknown): string => JSON.stringify([i.y, i.x, i.x2, i.weights, o]);
  return (c: FuzzCase): FuzzCase => {
    if (c.fn === "loess") return c;
    byKey ??= new Map(fuzzCases(EXP).filter((k) => k.fn === "loess").map((k) => [key(k.input, k.opts), k]));
    return byKey.get(key(c.input, c.input.fitOpts)) ?? c;
  };
})();
const DEGENERATE = /span too small|pseudoinverse used|all data on boundary|degree must be at least 1 for vertex influence/;
const KNOWN: KnownFuzz[] = [
  ...LOESS_FNS.map((fn) => ({
    fn, when: (c: FuzzCase) => [c, loessCase(c)].some((k) => k.r.warnings.some((w) => DEGENERATE.test(w))),
    reason: "D1221 (NEW-smooth-4, design, D1039's kind): too few points for the local fits, or degree 0 with the vertex influence matrix: R warns (\"span too small. fewer data values than degrees of freedom.\", \"pseudoinverse used at ...\", \"degree must be at least 1 for vertex influence matrix\") and gives the values of its pseudoinverse (often 0 or NA); rStats.js gives no such warning and its own least-squares values",
  })),
  ...LOESS_FNS.map((fn) => ({
    fn, when: (c: FuzzCase) => Number(fitOpts(c).span) > 1,
    reason: "D0904: loess with span > 1 (the neighbourhood radius)",
  })),
  ...LOESS_FNS.map((fn) => ({
    fn, when: (c: FuzzCase) => has(c, "scaleHuge") || has(c, "scaleTiny"),
    reason: "D1222 (NEW-smooth-5, r-fails): y near 1e±300: R's loess stops (\"NA/NaN/Inf in foreign function call\") or loses the fit; rStats.js's fits are exact there",
  })),
  ...["loess", "anova.loess"].map((fn) => ({
    fn, when: (c: FuzzCase) => fitOpts(c).statistics === "none" || has(c, "largeN"),
    reason: "D0902: loess's statistics are exact (R: NA with statistics \"none\", its approximation of the trace for large n: enp 4.3379 vs R 4.3453 at n = 10000)",
  })),
  {
    fn: "loess", when: (c) => c.input.x2 !== undefined && (c.opts.surface ?? "interpolate") === "interpolate" && Number(c.opts.cell) <= 0,
    reason: "D0903: loess with two predictors uses the direct surface; R's interpolation with a cell of 0 or below stops (\"span is too small\")",
  },
  {
    fn: "smooth.spline", when: (c) => has(c, "scaleHuge") || has(c, "scaleTiny"),
    reason: "D1222 (NEW-smooth-6, r-fails): y near 1e±300: R's smooth.spline stops (\"NA/NaN/Inf in foreign function call (arg 6)\"); rStats.js fits",
  },
];

describe("fuzz1351-smoothing-models: smooth.spline and loess on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
