// pROC's roc, auc, ci.auc, coords, var, cov and power.roc.test on covering arrays of their options and input axes
// (1.35.1 P3u, tests group C, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Croc.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Croc.json). The bootstraps draw R's stream: the seed is set before the call
// and the next uniform compared. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { auc, ciAuc, coords, covRoc, powerRocTest, roc, varRoc, type RocResult } from "../src/entries/tests.js";
import { runif, setSeed } from "../src/entries/distributions.js";
import { binormalFg, binormalFit, obuchowskiV } from "../src/htest/rocVar.js";
import { pnorm, qnorm } from "../src/entries/distributions.js";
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
    // (covSelf: pROC's Obuchowski cov(r, r), recorded for the known difference D0890 below)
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

/**
 * pROC's power without the A-B term of Obuchowski's variance (D0890): the per-case variances under the null and the
 * alternative, solved as rStats.js solves (src/htest/rocVar.ts), for the case's target
 */
function powerNoTerm(o: Opts, V0: number, VA: number, delta: number, ncases: number): { ncases?: number; sig?: number; power?: number } {
  const twoSided = o.alternative !== "one.sided";
  const zOf = (a: number): number => qnorm(twoSided ? a / 2 : a, { lowerTail: false }) as number;
  const sig = o.sigLevel ?? 0.05;
  const d = Math.abs(delta);
  if (o.power === undefined || o.power === null) return { power: pnorm((Math.sqrt(ncases) * d - zOf(sig) * Math.sqrt(V0)) / Math.sqrt(VA)) as number };
  if (!(ncases > 0)) return { ncases: ((zOf(sig) * Math.sqrt(V0) + (qnorm(o.power) as number) * Math.sqrt(VA)) / d) ** 2 };
  const z = (Math.sqrt(ncases) * d - (qnorm(o.power) as number) * Math.sqrt(VA)) / Math.sqrt(V0);
  return { sig: (twoSided ? 2 : 1) * (pnorm(-z) as number) };
}
const matchesR = (c: FuzzCase, v: { ncases?: number; sig?: number; power?: number }): boolean =>
  (v.power === undefined || close(v.power, rv(c, "power"), 1e-7)) && (v.ncases === undefined || close(v.ncases, rv(c, "ncases"), 1e-7)) &&
  (v.sig === undefined || close(v.sig, rv(c, "sig.level"), 1e-7));
/** Obuchowski's A-B term f g A B of a curve's binormal fit (per case), on the partial area of the options */
function abTerm(r: RocResult, o: Opts): number {
  const { A, B } = binormalFit(r);
  const pa = o.partialAuc === undefined ? undefined : nums(o.partialAuc);
  const fg = pa === undefined ? binormalFg(A, B) : binormalFg(A, B, Math.min(...pa), Math.max(...pa));
  return fg.f * fg.g * A * B;
}
/** D0890 for a list of binormal parameters: R's value is the formula without the term */
function listWithoutTerm(c: FuzzCase): boolean {
  const o = camelOptions(c.opts) as Opts;
  const kappa = o.kappa ?? 1;
  let ncases = o.ncases ?? NaN;
  let ncontrols = o.ncontrols ?? NaN;
  if (!Number.isNaN(ncases) && Number.isNaN(ncontrols)) ncontrols = kappa * ncases;
  else if (Number.isNaN(ncases) && !Number.isNaN(ncontrols)) ncases = ncontrols / kappa;
  const R = Number.isNaN(ncases) ? kappa : ncontrols / ncases;
  const fg1 = binormalFg(o.A1, o.B1, o.FPR12 ?? 0, o.FPR11 ?? 1);
  const fg2 = binormalFg(o.A2, o.B2, o.FPR22 ?? 0, o.FPR21 ?? 1);
  const V1 = obuchowskiV(o.A1, o.B1, R, fg1) - fg1.f * fg1.g * o.A1 * o.B1;
  const V2 = obuchowskiV(o.A2, o.B2, R, fg2) - fg2.f * fg2.g * o.A2 * o.B2;
  const { A1, B1, A2, B2, rn, ra } = o;
  const C = fg1.f * fg2.f * (ra + (rn * B1 * B2) / R + (ra * ra * A1 * A2) / 2) + fg1.g * fg2.g * ((B1 * B2 * (ra * ra + (rn * rn) / R)) / 2) +
    fg1.f * fg2.g * ((ra * ra * A1 * B2) / 2) + fg2.f * fg1.g * ((ra * ra * A2 * B1) / 2);
  return matchesR(c, powerNoTerm(o, 2 * V1 - 2 * C, V1 + V2 - 2 * C, o.delta, ncases));
}
/** D0890 for two curves with method obuchowski: R's value from variances without the term (covRoc is pROC's cov) */
function curvesWithoutTerm(c: FuzzCase): boolean {
  const o = camelOptions(c.opts) as Opts;
  const { spec, rest } = aucOptions(o);
  const y = nums(c.input.response);
  const r1 = roc(y, nums(c.input.predictor1));
  const r2 = roc(y, nums(c.input.predictor2));
  const vo = { ...spec, method: "obuchowski" };
  const m = r1.cases.length;
  const v1 = varRoc(r1, vo).value - abTerm(r1, spec) / m;
  const v2 = varRoc(r2, vo).value - abTerm(r2, spec) / m;
  const cv = covRoc(r1, r2, vo).value;
  const a = (r: RocResult): number => (spec.partialAuc === undefined ? r.auc : auc(r, spec).auc);
  return matchesR(c, powerNoTerm({ ...rest, kappa: undefined }, m * (2 * v1 - 2 * cv), m * (v1 + v2 - 2 * cv), a(r1) - a(r2), o.power == null ? m : (o.sigLevel === null ? m : NaN)));
}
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
    fn: "var.roc",
    when: (c) => {
      if (c.opts.method !== "obuchowski" || c.r.error !== undefined) return false;
      const o = camelOptions(c.opts) as Opts;
      const { spec } = aucOptions(o);
      const r = curveOf(c.input);
      return close(rv(c, "value"), varRoc(r, { ...spec, correct: false, method: "obuchowski" }).value - abTerm(r, spec) / r.cases.length, 1e-9);
    },
    reason: "D0890: Obuchowski's variance includes the A-B covariance term f g A B (pROC's var leaves it out; R's value is rStats.js's without the term, uncorrected)",
  },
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
    when: (c) => c.r.error === undefined && powerForm(c) === "list" && listWithoutTerm(c),
    reason: "D0890: Obuchowski's variances of a list of binormal parameters include the A-B term (R's value is the formula without it)",
  },
  {
    fn: "power.roc.test",
    when: (c) => c.r.error === undefined && powerForm(c) === "roc2" && c.opts.method === "obuchowski" && curvesWithoutTerm(c),
    reason: "D0890: Obuchowski's variances of the two curves include the A-B term (R's value is that from variances without it)",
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
    when: (c) => powerForm(c) === "list" && [1, 2, 3].includes(["FPR11", "FPR12", "FPR21", "FPR22"].filter((k) => k in c.opts).length),
    reason: "UNRESOLVED-Croc-2 (1.35.1 P3u): a list with some but not all of FPR11, FPR12, FPR21 and FPR22 (pROC's help: all four must be set for a partial AUC): rStats.js takes a missing upper limit as 1 and a missing lower one as 0; pROC's values follow neither that nor \"all or none\" nor \"per curve\" in every case (13 cases, experiments/check1351-p3u-log.md)",
  },
  {
    fn: "cov.roc",
    when: (c) => c.opts.method === "obuchowski" && c.opts["partial.auc"] !== undefined && Number.isNaN(rv(c, "value")),
    reason: "UNRESOLVED-Croc-3 (1.35.1 P3u): pROC's Obuchowski covariance of two partial AUCs is NaN (case 394, also without the correction, while var gives values: experiments/check1351-p3u-covobu1.txt); rStats.js gives a value",
  },
];

describe("fuzz1351-tests-Croc: roc, auc, ci.auc, coords, var, cov and power.roc.test on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
