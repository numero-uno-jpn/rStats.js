// pROC's roc, auc, ci.auc, coords, var, cov and power.roc.test on covering arrays of their options and input axes
// (1.35.1 P3u, tests group C, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Croc.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Croc.json). The bootstraps draw R's stream: the seed is set before the call
// and the next uniform compared. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { auc, ciAuc, coords, covRoc, powerRocTest, roc, varRoc, type RocResult } from "../src/entries/tests.js";
import { runif, setSeed } from "../src/entries/distributions.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-Croc";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
const n1 = (v: unknown): number => nums(v)[0]!;
const curveOf = (i: Opts, o: Opts = {}): RocResult => roc({ controls: nums(i.controls), cases: nums(i.cases) }, o);

/** R's partial AUC options (after camelOptions) as rStats.js's */
function aucOptions(o: Opts): { spec: Opts; rest: Opts } {
  const { partialAuc, partialAucFocus, partialAucCorrect, ...rest } = o;
  const spec = {
    ...(partialAuc === undefined ? {} : { partialAuc: nums(partialAuc) }),
    ...(partialAucFocus === undefined ? {} : { focus: partialAucFocus }),
    ...(partialAucCorrect === undefined ? {} : { correct: partialAucCorrect }),
  };
  return { spec, rest };
}
/** The seed set, the call, then the next uniform (R's `next`) */
function seeded<T>(seed: unknown, f: () => T): { value: T; next: number } {
  setSeed(n1(seed));
  const value = f();
  return { value, next: runif(1)[0]! };
}

/** pROC's coords columns as rStats.js's */
const COORDS: Record<string, string> = {
  threshold: "threshold", specificity: "specificity", sensitivity: "sensitivity", accuracy: "accuracy", tn: "tn", tp: "tp", fn: "fn",
  fp: "fp", npv: "npv", ppv: "ppv", fpr: "fpr", youden: "youden", "closest.topleft": "closestTopleft",
};
const LIST_KEYS = ["A1", "B1", "A2", "B2", "rn", "ra", "delta", "FPR11", "FPR12", "FPR21", "FPR22"];

const CALLS: Record<string, FuzzCall> = {
  roc: {
    call: (i, o) => {
      const r = i.controls !== undefined
        ? curveOf(i, o)
        : roc(nums(i.response), nums(i.predictor), { ...o, ...(o.levels === undefined ? {} : { levels: nums(o.levels) }) });
      return { thresholds: r.thresholds, sensitivities: r.sensitivities, specificities: r.specificities, auc: r.auc, direction: r.direction, levels: r.levels, warnings: r.warnings };
    },
  },
  auc: {
    call: (i, o) => {
      const { spec } = aucOptions(o);
      const a = auc(curveOf(i), spec);
      return { auc: a.auc, warnings: a.warnings };
    },
  },
  "ci.auc": {
    call: (i, o) => {
      const { spec, rest } = aucOptions(o);
      const { value: ci, next } = seeded(i.seed, () => ciAuc(curveOf(i), { ...rest, ...spec }));
      return { ci: [ci.confInt[0], ci.median ?? ci.estimate, ci.confInt[1]], next, warnings: ci.warnings };
    },
  },
  coords: {
    call: (i, o) => {
      const x = typeof i.x === "string" ? i.x : nums(i.x);
      const c = coords(curveOf(i), x, { ...o, ...(o.bestWeights === undefined ? {} : { bestWeights: nums(o.bestWeights) }) }) as unknown as Record<string, number[]> & { warnings: string[] };
      const out: Fields = { warnings: c.warnings };
      for (const [r, js] of Object.entries(COORDS)) out[r] = c[js]!;
      return out;
    },
  },
  "var.roc": {
    call: (i, o) => {
      const { spec, rest } = aucOptions(o);
      const { value: v, next } = seeded(i.seed, () => varRoc(curveOf(i), { ...rest, ...spec }));
      return { value: v.value, next, warnings: v.warnings };
    },
    // (covSelf: pROC's Obuchowski cov(r, r), recorded for 1.28.0's known difference D0890; not compared)
    options: { skip: ["covSelf"] },
  },
  "cov.roc": {
    call: (i, o) => {
      const { spec, rest } = aucOptions(o);
      const y = nums(i.response);
      const { value: v, next } = seeded(i.seed, () => covRoc(roc(y, nums(i.predictor1)), roc(y, nums(i.predictor2)), { ...rest, ...spec }));
      return { value: v.value, next, warnings: v.warnings };
    },
  },
  "power.roc.test": {
    call: (i, o) => {
      const { spec, rest } = aucOptions(o);
      const opts: Opts = { ...rest, ...spec };
      const list: Opts = {};
      for (const k of LIST_KEYS) if (k in opts) { list[k] = opts[k]; delete opts[k]; }
      let p;
      const { value, next } = seeded(i.seed, () => {
        if (i.predictor2 !== undefined) {
          const y = nums(i.response);
          return powerRocTest(roc(y, nums(i.predictor1)), roc(y, nums(i.predictor2)), opts);
        }
        if (i.predictor1 !== undefined) return powerRocTest(roc(nums(i.response), nums(i.predictor1)), opts);
        if (Object.keys(list).length > 0) return powerRocTest(list, opts);
        return powerRocTest(opts);
      });
      p = value;
      return {
        ncases: p.ncases, ncontrols: p.ncontrols, ...(p.auc === null ? {} : { auc: p.auc }), ...(p.auc1 === null ? {} : { auc1: p.auc1 }),
        ...(p.auc2 === null ? {} : { auc2: p.auc2 }), "sig.level": p.sigLevel, power: p.power, method: p.method, alternative: p.alternative, next,
        warnings: p.warnings,
      };
    },
  },
};

// ---- the checks of the known differences ----
/** The case's rStats.js result, or the error's message */
function js(c: FuzzCase): Fields | string {
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
  } catch (e) {
    return (e as Error).message;
  }
}
const throwsWith = (c: FuzzCase, re: RegExp): boolean => { const v = js(c); return typeof v === "string" && re.test(v); };
const rError = (c: FuzzCase, re: RegExp): boolean => c.r.error !== undefined && re.test(c.r.error);
const rv = (c: FuzzCase, f: string): number => nums((c.r.value as Fields | undefined)?.[f])[0] ?? NaN;
const close = (a: number, b: number, tol = 1e-8): boolean => Math.abs(a - b) <= tol * Math.max(Math.abs(b), 1e-300);
const hasNa = (v: unknown): boolean => nums(v).some(Number.isNaN);
const powerForm = (c: FuzzCase): string => (c.input.predictor2 !== undefined ? "roc2" : c.input.predictor1 !== undefined ? "roc1" : "A1" in c.opts ? "list" : "number");
const VALID_FOCUS = ["specificity", "sensitivity", "sp", "se", "s"];

/** NEW-Croc-1: pROC's power of two curves with the bootstrap draws one bootstrap only (its next uniform is that after var of the first curve) */
function oneBootstrapDrawn(c: FuzzCase): boolean {
  const o = camelOptions(c.opts) as Opts;
  const { spec } = aucOptions(o);
  const y = nums(c.input.response);
  setSeed(n1(c.input.seed));
  try {
    varRoc(roc(y, nums(c.input.predictor1)), { ...spec, method: "bootstrap", ...(o.bootN === undefined ? {} : { bootN: o.bootN }), ...(o.bootStratified === undefined ? {} : { bootStratified: o.bootStratified }) });
  } catch {
    return false;
  }
  return close(runif(1)[0]!, rv(c, "next"), 1e-15);
}

/** pROC's sample size is that at the curves' own ratio of controls to cases */
function atCurveRatio(c: FuzzCase): boolean {
  const { kappa: _, ...opts } = c.opts as Record<string, unknown>;
  const mine = CALLS[c.fn]!.call(c.input, camelOptions(opts)) as Record<string, number>;
  const r = n1((c.r.value as Record<string, unknown>).ncases);
  return Math.abs(mine.ncases! - r) <= 1e-6 * r;
}

const KNOWN: KnownFuzz[] = [
  ...(["auc", "ci.auc", "var.roc", "cov.roc"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => c.opts["partial.auc.focus"] !== undefined && !VALID_FOCUS.includes(c.opts["partial.auc.focus"]) && c.opts["partial.auc"] === undefined,
    reason: "D0401 (NEW-Croc-3, design, D0401's rule): an invalid focus is an error in rStats.js also without a partial AUC, where pROC ignores it",
  })),
  {
    fn: "coords",
    when: (c) => c.opts["best.method"] !== undefined && !["youden", "closest.topleft", "y", "c", "t"].includes(c.opts["best.method"]) && c.input.x !== "best",
    reason: "D0401 (NEW-Croc-3, design, D0401's rule): an invalid bestMethod is an error in rStats.js also when x is not \"best\", where pROC ignores it",
  },
  ...(["ci.auc", "var.roc"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => rError(c, /missing value where TRUE\/FALSE needed/) && c.opts["boot.stratified"] === false,
    reason: "D0501: a non-stratified resample without controls is left out (pROC stops with \"missing value where TRUE/FALSE needed\")",
  })),
  ...(["ci.auc", "var.roc", "cov.roc"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => throwsWith(c, /needs at least 2 controls and 2 cases|Partial AUC correction not defined/),
    reason: "D0501: DeLong's variance and the stratified bootstrap need two controls and two cases (pROC resamples a single value x >= 1 from 1, ..., x, or gives NA); McClish's correction below the diagonal is an error",
  })),
  {
    fn: "cov.roc",
    when: (c) => hasNa(c.input.predictor1) && !hasNa(c.input.predictor2),
    reason: "D1352 (NEW-Croc-2, r-fails): two curves of one response where one predictor has a missing value: rStats.js pairs them on the complete observations (as rocTest and pROC's roc.test); pROC's cov stops (\"incompatible dimensions\", \"subscript out of bounds\") or takes the curves as they are (case 413: R 1.6835e-4, R on the complete cases 1.1185e-4 = rStats.js, experiments/check1351-p3u-covna1.txt)",
  },
  {
    fn: "cov.roc",
    when: (c) => c.opts.method === undefined && c.opts["partial.auc"] === undefined && (() => { const y = nums(c.input.response); return roc(y, nums(c.input.predictor1)).direction !== roc(y, nums(c.input.predictor2)).direction; })(),
    reason: "D0501: pROC switches to the bootstrap silently for curves of different directions (case 390: NA with boot.n = 0, experiments/check1351-p3u-covna1.txt); rStats.js uses DeLong's covariance unless method is given",
  },
  {
    fn: "power.roc.test",
    when: (c) => powerForm(c) === "roc2" && (c.opts.method === "bootstrap" || (c.opts.method === undefined && c.opts["partial.auc"] !== undefined)) && c.r.error === undefined && oneBootstrapDrawn(c),
    reason: "D1353 (NEW-Croc-1, r-bug, not resolved): pROC's power of two curves with the bootstrap draws one bootstrap only (its next uniform is that after var of the first curve) and its variance of the difference is negative or off (power NaN with \"NaNs produced\", experiments/check1351-p3u-powboot1.txt); rStats.js bootstraps var, var and cov",
  },
  {
    fn: "power.roc.test",
    when: (c) => powerForm(c) === "roc2" && c.opts.method === undefined && c.opts["partial.auc"] !== undefined && rError(c, /DeLong method is not supported for partial AUC/),
    reason: "D0890: powerRocTest of partial curves uses the bootstrap by default, as pROC's help says (pROC stops with \"DeLong method is not supported for partial AUC\")",
  },
  {
    fn: "power.roc.test",
    when: (c) => throwsWith(c, /no significance level in \(0, 1\)|variance of the difference is negative/) && !(rv(c, "sig.level") > 0 && rv(c, "sig.level") < 1 - 1e-12 && rv(c, "power") === rv(c, "power") && rv(c, "ncases") === rv(c, "ncases")),
    reason: "D0890: a significance level outside (0, 1) and a negative variance of the difference are errors (R: 0, 1.26, 1 - 3e-15, NaN)",
  },
  {
    fn: "power.roc.test",
    when: (c) => {
      const given = ["FPR11", "FPR12", "FPR21", "FPR22"].filter((k) => k in c.opts);
      return powerForm(c) === "list" && given.length > 0 && given.length < 4 && throwsWith(c, /must all be given for partial areas/);
    },
    reason: "D1522 (design, D0401's kind; was UNRESOLVED-Croc-2): some but not all of FPR11, FPR12, FPR21 and FPR22 are an error (pROC's help: all four must be set for a partial AUC); in all 15 cases of 1.35.1 pROC's result is the one with the incomplete pair left out (experiments/w147/w3/24b-power-fpr-cases.R), and with one curve's pair alone it is not rStats.js's partial area against the other's full one (case 451: 0.9781 for 0.9587)",
  },
  {
    fn: "cov.roc",
    when: (c) => c.opts.method === "obuchowski" && (c.axes ?? []).includes("scaleHuge") && Number.isNaN(rv(c, "value")),
    reason: "D1521 (r-fails; was UNRESOLVED-Croc-3): pROC's Obuchowski covariance of predictors near 1e300 is NaN (the correlations of the predictors overflow; case 394); on the predictors times 2^-997 pROC's uncorrected covariance is rStats.js's to all digits, and with McClish's correction pROC returns the uncorrected one (D0890; experiments/w147/w3/23b-obu-partial-curve.R)",
  },
  // (last, so that the entries above keep their cases)
  {
    fn: "power.roc.test",
    when: (c) => powerForm(c) === "roc2" && c.opts.kappa !== undefined && c.r.value !== undefined && atCurveRatio(c),
    reason: "1.49.2 (review htest-3 S1, r-bug): the sample size of two curves with a kappa other than their ratio: pROC takes the variances at the curves' ratio, so that kappa changes ncontrols only; rStats.js uses S10 + S01 / kappa (check: pROC's ncases is rStats.js's without kappa)",
  },
  { fn: "var.roc", when: (c) => c.opts.method === "obuchowski" && c.r.value !== undefined && !("A1" in c.opts), reason: "1.49.2 (U3, r-bug): Obuchowski and McClish's A and B are (difference of the means) / (sd of the cases) and (sd of the controls) / (sd of the cases); pROC exchanges the standard deviations and passes the specificity limits of a partial area as false positive fractions (check: the method)" },
  { fn: "cov.roc", when: (c) => c.opts.method === "obuchowski" && c.r.value !== undefined && !("A1" in c.opts), reason: "1.49.2 (U3, r-bug): Obuchowski and McClish's A and B are (difference of the means) / (sd of the cases) and (sd of the controls) / (sd of the cases); pROC exchanges the standard deviations and passes the specificity limits of a partial area as false positive fractions (check: the method)" },
  { fn: "power.roc.test", when: (c) => c.opts.method === "obuchowski" && c.r.value !== undefined && !("A1" in c.opts), reason: "1.49.2 (U3, r-bug): Obuchowski and McClish's A and B are (difference of the means) / (sd of the cases) and (sd of the controls) / (sd of the cases); pROC exchanges the standard deviations and passes the specificity limits of a partial area as false positive fractions (check: the method)" },
  { fn: "power.roc.test", when: (c) => powerForm(c) === "roc1" && c.opts["partial.auc"] !== undefined && c.r.value !== undefined, reason: "1.49.2 (design): the power of one curve is that of its full AUC in both; rStats.js warns that partialAuc is ignored, pROC does not" },
];

describe("fuzz1351-tests-Croc: roc, auc, ci.auc, coords, var, cov and power.roc.test on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
