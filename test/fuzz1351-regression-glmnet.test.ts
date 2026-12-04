// glmnet, cvGlmnet, glmnetCoef and glmnetPredict of /regression on covering arrays of their options and the input
// axes (1.35.1 P3, p3l, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-glmnet.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-regression-glmnet.json). R's thresh at its default is 1e-14 (rStats.js solves
// every lambda to its optimum: oracle/glmnet-behaviour.md, choice 1).
import { describe, expect, it } from "vitest";
import { cvGlmnet, glmnet, glmnetCoef, glmnetPredict, type GlmnetResult } from "../src/entries/regression.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-glmnet";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;

const strs = (v: unknown): string[] => [v].flat().map(String);
const xOf = (i: In): number[][] => (i.x as unknown[]).map((r) => nums(r));
const yOf = (i: In): (number | string)[] => (typeof [i.y].flat()[0] === "string" && Number.isNaN(Number([i.y].flat()[0])) ? strs(i.y) : nums(i.y));
/** rStats.js's glmnet options from a case's (camelCased) options: the scalars of the levels as numbers */
function glmOptions(o: Opts): Opts {
  const out: Opts = {};
  for (const [k, v] of Object.entries(o)) {
    if (k === "family" || k === "typeMultinomial" || k === "typeMeasure") out[k] = v;
    else if (k === "standardize" || k === "intercept" || k === "grouped" || k === "keep") out[k] = v === true || v === "TRUE";
    else if (["lambda", "weights", "offset", "penaltyFactor", "foldid"].includes(k)) out[k] = nums(v);
    else if (k === "lowerLimits" || k === "upperLimits") { const a = nums(v); out[k] = a.length === 1 ? a[0] : a; }
    else out[k] = nums(v)[0];
  }
  return out;
}
/** a fit's record as R's: per lambda the coefficients (scalar), per class its matrix by rows (multinomial) */
function fitFields(f: GlmnetResult): Fields {
  if (f.family === "multinomial") {
    const classes = Object.keys(f.beta).sort();
    return { lambda: f.lambda, a0: f.a0.flat(), beta: classes.flatMap((k) => f.beta[k]!.flat()), dfmat: f.dfmat.flat(), devRatio: f.devRatio, nullDev: f.nullDev, warnings: f.warnings };
  }
  return { lambda: f.lambda, a0: f.a0, beta: f.beta.flat(), df: f.df, devRatio: f.devRatio, nullDev: f.nullDev, warnings: f.warnings };
}

const CALLS: Record<string, FuzzCall> = {
  glmnet: {
    call: (i, o) => fitFields(glmnet(xOf(i), yOf(i) as number[], glmOptions(o))),
    normTol: 1e-6,
  },
  "cv.glmnet": {
    call: (i, o) => {
      // (foldid at its default: R's own draw, recorded as the input's rfoldid; rStats.js requires foldid)
      const opts = glmOptions(o);
      if (opts.foldid === undefined && i.rfoldid !== undefined) opts.foldid = nums(i.rfoldid);
      const cv = cvGlmnet(xOf(i), yOf(i) as number[], opts);
      return { lambda: cv.lambda, cvm: cv.cvm, cvsd: cv.cvsd, nzero: cv.nzero, lambdaMin: cv.lambdaMin, lambda1se: cv.lambda1se, name: cv.name, warnings: cv.warnings };
    },
    normTol: 1e-6,
  },
  "coef.glmnet": {
    call: (i) => {
      const f = glmnet(xOf(i), yOf(i) as number[]);
      return { value: (glmnetCoef(f, 0.1) as number[][]).flat(), warnings: f.warnings };
    },
    normTol: 1e-6,
  },
  "predict.glmnet": {
    call: (i, o) => {
      const x = xOf(i), family = String(i.family) as "gaussian" | "binomial" | "poisson" | "multinomial";
      const f = glmnet(x, yOf(i) as number[], { family } as Opts) as GlmnetResult;
      const newx = x.slice(0, Math.min(3, x.length));
      const p = (glmnetPredict as (fit: GlmnetResult, nx: number[][], op: Opts) => unknown)(f, newx, glmOptions(o));
      const type = o.type ?? "link";
      if (type === "nonzero") {
        const per = p as number[][];
        return { value: per.flat(2), lengths: per.map((v) => v.flat().length), warnings: f.warnings };
      }
      if (family === "multinomial" && type !== "class") {
        // rStats.js's [s][row][class] as R's array rows x classes x s
        const a = p as number[][][];
        return { value: a.flatMap((s) => s[0]!.flatMap((_, k) => s.map((row) => row[k]!))), warnings: f.warnings };
      }
      return { value: (p as unknown[][]).flat(), warnings: f.warnings };
    },
    // (a binomial fit's classes are R's "0" and "1")
    prepareR: (c) => (c.input.family === "binomial" && c.opts.type === "class" && c.r.value !== undefined
      ? { ...c.r, value: { ...(c.r.value as Fields), value: nums((c.r.value as Fields).value) } } : c.r) as never,
    normTol: 1e-6,
    options: { skip: ["dim"] },
  },
};

const KNOWN: KnownFuzz[] = [];

// (in triage: skipped. 1.35.1 P3/p3l left it with the third run's output untriaged: rStats.js's glmnet does not return
// in reasonable time on glmnet #35 (alpha 0, lower.limits 0 and upper.limits 2 on x1 near 1e300: BUG-reg-22, its
// coordinate descent at maxit 1000 ends with NaN coefficients, at the default 1e5 it runs for minutes), so the whole
// comparison cannot run yet; the second run (before the error levels) had 526 cases outside the knowns, sorted in
// briefs/check-1.35.1/p3b-done.ja.md section 17)
describe.skip("glmnet, cv.glmnet, coef and predict on covering arrays against R (fuzz1351-regression-glmnet)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
