// ppr and pprPredict of /smoothing on covering arrays of their options and the input axes (1.35.1 P2g,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-smoothing-ppr.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-smoothing-ppr.json). The comparison is normwise (FuzzCall.normTol: each field
// within 1e-10 of its largest absolute value). rStats.js's ppr is built from Friedman's description of SMART with its
// own smoothers (D0946): its fits agree with R's only roughly, so the known difference D0946 is narrowed to the cases
// whose structure agrees exactly (R's errors, yb and ys, the number of terms and of directions).
import { describe, expect, it } from "vitest";
import { ppr, pprPredict, type PprResult } from "../src/entries/smoothing.js";
import { checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-smoothing-ppr";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;
const TOL = 1e-10;

const matOf = (i: In, k = "x", n = "nrow"): number[][] => rows(i[k], nums(i[n])[0]!);
// the raw options of the case being compared (camelOptions has turned its strings into numbers)
let raw: FuzzCase["opts"] = {};
/** R's alpha is a matrix of a row per term; rStats.js's a column of unit length per term */
const fitFields = (f: PprResult): Fields => {
  const out: Fields = {
    alpha: f.alpha[0]!.map((_, m) => f.alpha.map((r) => r[m]!)).flat(), beta: f.beta, yb: f.yb, ys: f.ys, gof: f.gof, gofn: f.gofn,
    fitted: f.fitted, warnings: f.warnings,
  };
  out.edf = f.edf;
  return out;
};
const CALLS: Record<string, FuzzCall> = {
  ppr: {
    call: (i, o) => {
      const opts: Opts = { ...o };
      if (raw["sm.method"] !== undefined) opts.smMethod = raw["sm.method"];
      if (raw.weights !== undefined) opts.weights = nums(raw.weights);
      return fitFields(ppr(matOf(i), nums(i.y), opts));
    },
    normTol: TOL,
  },
  "predict.ppr": {
    call: (i) => {
      const nd = i.newdata as In;
      return { pred: pprPredict(ppr(matOf(i), nums(i.y), { nterms: 1 }), matOf(nd, "values")), warnings: [] };
    },
    normTol: TOL,
  },
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };

const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
/** rStats.js's fields of a case (undefined when it throws) */
function js(c: FuzzCase): Fields | undefined {
  raw = c.opts;
  try {
    const o = Object.fromEntries(Object.entries(c.opts).map(([k, v]) => [k.replace(/\.(\w)/g, (_, a: string) => a.toUpperCase()), v]));
    return CALLS[c.fn]!.call(c.input, o) as Fields;
  } catch {
    return undefined;
  }
}
/** The structure of a fit agrees: yb and ys within TOL, the lengths of every field */
function sameStructure(c: FuzzCase): boolean {
  const j = js(c), r = rv(c);
  if (j === undefined || c.r.error !== undefined) return false;
  const near = (f: string): boolean => {
    const a = nums(j[f]), b = nums(r[f]);
    return a.length === b.length && a.every((x, k) => Math.abs(x - b[k]!) <= TOL * Math.max(1, Math.abs(b[k]!)));
  };
  return (c.fn !== "ppr" || (near("yb") && near("ys"))) && Object.keys(r).every((f) => nums(j[f]).length === nums(r[f]).length);
}

const scaled = (c: FuzzCase): boolean => c.axes?.includes("scaleHuge") === true || c.axes?.includes("scaleTiny") === true;
function thrownBy(c: FuzzCase): string {
  raw = c.opts;
  try {
    const o = Object.fromEntries(Object.entries(c.opts).map(([k, v]) => [k.replace(/\.(\w)/g, (_, a: string) => a.toUpperCase()), v]));
    CALLS[c.fn]!.call(c.input, o);
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}

const KNOWN: KnownFuzz[] = [
  {
    fn: "ppr",
    when: (c) => /need at least four unique 'x' values/.test(thrownBy(c)) && /"(NA|NaN)"/.test(JSON.stringify(c.r.value ?? {})),
    reason: "D0401 (NEW-smooth-19, D0401): ppr's spline smoothers on fewer than four distinct projections (a few rows or ties): rStats.js stops with smoothSpline's error (\"need at least four unique 'x' values\"); R's SMART returns NA",
  },
  {
    fn: "ppr",
    when: (c) => /'max.terms' must be at least 'nterms'/.test(thrownBy(c)),
    reason: "D0401 (NEW-smooth-17, D0401): ppr's max.terms below nterms is an error (its @throws); R fits with it",
  },
  ...(["ppr", "predict.ppr"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => (scaled(c) || c.axes?.includes("na") === true) && /^NA\/NaN\/Inf in foreign function call \(arg \d\)$/.test(c.r.error ?? "") && js(c) !== undefined,
    reason: "D1223 (NEW-smooth-18, r-fails, D0684's kind) and NEW-smooth-16 (design): predictors near 1e300 or 1e-300 make R's SMART Fortran stop (\"NA/NaN/Inf in foreign function call\"); rStats.js fits; a missing value in pprPredict's new rows gives NaN for that row where R stops",
  })),
  ...(["ppr", "predict.ppr"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => sameStructure(c),
    reason: "D0946 (design): ppr is built from Friedman's description of SMART with rStats.js's smoothers; R's fits come from SMART's Fortran search, which moves with the data's order and ties: the directions, coefficients, gof and fits agree only roughly (yb, ys and the shapes exactly)",
  })),
];

describe("ppr and pprPredict on covering arrays against R (fuzz1351-smoothing-ppr)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
