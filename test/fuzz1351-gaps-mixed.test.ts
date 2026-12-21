// The options of the mixed models that no comparison reached (1.47.0 W4, briefs/check-1.35.1/todo.json;
// experiments/fuzz1351-gaps-mixed.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-gaps-mixed.json): lmer's contrasts
// and levels; glmer of the families Gamma, inverse.gaussian, gaussian, binomial and poisson with named links, weights,
// offset, start, contrasts and levels; lmerAnova's type as a number and names; lmerPredict's randomOnly and type. See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { glmer, lmer, lmerAnova, lmerPredict, lmerSummary, type GlmerResult, type LmerResult } from "../src/entries/mixed.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { camelOptions, checkFuzz, nums, onceEach, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-gaps-mixed";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const FACTORS = new Set(["A", "S"]);
/** A recorded data frame (numbers as R's strings, the factors as strings) */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
/** Warnings in R's order, each once */
const uniq = (...ws: readonly (readonly string[])[]): string[] => [...new Set(ws.flat())];
/** lmerTest::lmer gives the Hessian's warnings when it fits; rStats.js gives them with the tests (D0550) */
const fitWarnings = (f: LmerResult): string[] => [...f.warnings, ...lmerSummary(f).warnings];
const rec = (f: LmerResult | GlmerResult, crit: number): Fields => ({
  names: f.fixefNames, fixef: f.fixef, se: f.coefTable.stdError, theta: f.theta, sigma: f.sigma, crit,
});
const lmerRec = (f: LmerResult): Fields => ({ ...rec(f, f.REMLcrit), warnings: fitWarnings(f) });
/** The options of a case's glmer call */
function glmerOptions(o: Any): Any {
  const opts: Any = { family: o.family ?? "binomial", ...(o.link === undefined ? {} : { link: o.link }) };
  if (o.weights !== undefined) opts.weights = Array.isArray(o.weights) ? nums(o.weights) : o.weights;
  if (o.offset !== undefined) opts.offset = Array.isArray(o.offset) ? nums(o.offset) : o.offset;
  if (o.contrasts !== undefined) opts.contrasts = o.contrasts;
  if (o.levels !== undefined) opts.levels = o.levels;
  if (o.start !== undefined) opts.start = Object.fromEntries(Object.entries(o.start).map(([k, v]) => [k, nums(v)]));
  return opts;
}

const CALLS: Record<string, FuzzCall> = onceEach({
  "lmer.w4": {
    call: (i, o: Any) => lmerRec(lmer("y ~ x + A + (1 | S)", frame(i.data), {
      ...(o.REML === undefined ? {} : { REML: o.REML }), ...(o.contrasts === undefined ? {} : { contrasts: o.contrasts }),
      ...(o.levels === undefined ? {} : { levels: o.levels }),
    })),
    keepStrings: true,
  },
  "glmer.w4": {
    call: (i, o: Any) => {
      const d = frame(i.data);
      const f = glmer(i.formula as string, d, glmerOptions(o));
      return { ...rec(f, -2 * f.logLik), warnings: f.warnings };
    },
    keepStrings: true,
  },
  "anova.lmer.w4": {
    call: (i, o: Any) => {
      const f = lmer(i.formula as string, frame(i.data));
      const a = lmerAnova(f, o.type === undefined ? {} : { type: o.type });
      return { terms: a.terms, sumSq: a.sumSq, meanSq: a.meanSq, numDF: a.numDF, denDF: a.denDF, F: a.F, p: a.pValue, warnings: uniq(fitWarnings(f), a.warnings) };
    },
  },
  "anova.lmer2.w4": {
    call: (i, o: Any) => {
      // (the fits of one data object, as lmerAnova requires: D0553)
      const d = frame(i.data);
      const f0 = lmer("y ~ x + (1 | S)", d);
      const f1 = lmer("y ~ x + A + (1 | S)", d);
      // (without model.names, R's names are the expressions of its arguments, f0 and f1)
      const a = lmerAnova([f0, f1], { names: o.modelNames === undefined ? ["f0", "f1"] : [o.modelNames].flat(), ...(o.refit === undefined ? {} : { refit: o.refit }) });
      return {
        names: a.names, npar: a.npar, AIC: a.AIC, BIC: a.BIC, logLik: a.logLik, deviance: a.deviance, Chisq: a.Chisq, Df: a.Df, p: a.pValue,
        warnings: uniq(fitWarnings(f1), fitWarnings(f0), a.warnings),
      };
    },
    keepStrings: true,
  },
  "predict.lmer.w4": {
    call: (i, o: Any) => {
      const f = lmer(i.formula as string, frame(i.data));
      const p = lmerPredict(f, {
        ...(i.newdata === undefined || i.newdata === null ? {} : { newdata: frame(i.newdata), allowNewLevels: true }),
        ...(o.randomOnly === undefined ? {} : { randomOnly: o.randomOnly }),
        ...(o.type === undefined ? {} : { type: o.type }),
      });
      return { fit: p.fit, theta: f.theta, crit: f.REMLcrit, warnings: uniq(fitWarnings(f), p.warnings ?? []) };
    },
  },
});

/** rStats.js's record of a case (undefined where it throws; computed once, onceEach) */
function jsOf(c: FuzzCase): Fields | undefined {
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
  } catch {
    return undefined;
  }
}
const jsError = (c: FuzzCase): string => {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
    return "";
  } catch (e) {
    return String(e);
  }
};
/** rStats.js's criterion minus R's, relative to R's (NaN where either has none) */
const critGap = (c: FuzzCase): number => {
  const js = jsOf(c);
  const r = nums((c.r.value as Any)?.crit)[0] ?? NaN;
  return js === undefined ? NaN : ((js.crit as number) - r) / Math.max(1, Math.abs(r));
};
const has = (c: FuzzCase, re: RegExp): boolean => c.r.warnings.some((w) => re.test(w));
const D0555_SHORT = "D0555: rStats.js's glmer fit has a lower criterion than lme4's (with the tighter stopping rules): lme4 stops short of the optimum (or, with its warning, elsewhere), so the estimates and everything from them differ";
const D0555_INEXACT = "D0555: the criteria within 1e-5 relative, rStats.js's not lower: lme4's Laplace deviance takes its log determinant from the weights before PIRLS's last update and stops PIRLS at 1e-7 (off by up to about 1e-5), so its optimum moves by as much (theta up to 3e-3 relative here); rStats.js converges to the same point from lme4's estimates, the case's start and its own (experiments/w147/w4/m4-refit.mts). lme4's criterion re-evaluated by a refit started at each point (probe 05) cannot tell the two apart (6e-8 to 9e-6, while its value at its own estimates moves by up to 1.4e-3 from the fit's)";

const KNOWN: KnownFuzz[] = [
  { fn: "glmer.w4", when: (c) => /PIRLS loop resulted in NaN value|Downdated VtV is not positive definite/.test(c.r.error ?? "") && jsOf(c) !== undefined, reason: "D1536: lme4's penalised IRLS ends with \"PIRLS loop resulted in NaN value\" (or \"Downdated VtV is not positive definite\") where a step takes a mean out of the family's range (the identity link of Gamma and poisson, Gamma's inverse link, inverse.gaussian's 1/mu^2, gaussian's inverse link with an offset); rStats.js halves such a step and fits" },
  { fn: "glmer.w4", when: (c) => c.opts.family === "gaussian" && c.opts.link === "inverse" && c.opts.offset !== undefined && /pwrssUpdate did not converge/.test(jsError(c)) && c.r.error === undefined, reason: "UNRESOLVED-W4-1 (narrowed, 2 experiments: experiments/w147/w4/m2-ginv.mts, m3-ginv2.mts): gaussian with the inverse link and an offset whose linear predictor crosses 0 (the means pass through infinity between rows): rStats.js's PIRLS does not converge (nAGQ 0 and 1, from lme4's estimates too) where glm's IRLS does (eta -0.45 to 0.95) and lme4 returns a fit (theta 0, 0.217, 0.373)" },
  { fn: "glmer.w4", when: (c) => critGap(c) < -1e-8, reason: D0555_SHORT },
  { fn: "glmer.w4", when: (c) => critGap(c) >= -1e-8 && critGap(c) <= 1e-5, reason: D0555_INEXACT },
  { fn: "anova.lmer2.w4", when: (c) => has(c, /convergence code|failed to converge/), reason: "D0556: lmer does not return lme4's convergence warnings (here bobyqa's of the ML refit)" },
  { fn: "predict.lmer.w4", when: (c) => nums((c.r.value as Any)?.theta).some((t) => t > 0 && t < 1e-4) && (jsOf(c)?.theta as number[] | undefined)?.some((t) => t === 0) === true, reason: "D0542: the same criterion, the optimum on the boundary: rStats.js's theta is exactly 0 where lme4's optimiser stops at 1e-9 to 1e-5" },
];

describe("fuzz1351-gaps-mixed: the options of the mixed models left unreached", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
