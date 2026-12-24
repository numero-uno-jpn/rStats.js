// The options of the models that no comparison reached (1.47.0 W4, briefs/check-1.35.1/todo.json;
// experiments/fuzz1351-gaps-models.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-gaps-models.json): lm's weights,
// levels and intercept; aov's weights, contrasts and levels; glm with the family and the link as strings; glmAnova,
// glmCooksDistance and glmPredict with dispersion, glmPredict's newoffset, glmConfint's parm; step's and stepAIC's
// scope as one formula; svyglm with the family and the link as strings or in the family object; factanal of a
// covariance matrix and its scores, lower and start; naResid. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  aov, aovSummary, factanal, glm, glmAnova, glmConfint, glmCooksDistance, glmPredict, glmSummary, lm, naResid, step, stepAIC,
  svyglm, type StepResult,
} from "../src/entries/tests.js";
import { solve } from "../src/linalg/solve.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-gaps-models";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const STRINGS = new Set(["g", "h"]);
/** A recorded data frame: the factors as strings, the rest as numbers */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = STRINGS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
/**
 * rStats.js's own warning when glm's linear predictor still moved in the last step (D0104: separated data), which R
 * does not give
 */
const SEPARATION = "glm.fit: the linear predictor was still changing at convergence: the data may be separated (no finite maximum likelihood estimates)";
const noSep = (w: readonly string[]): string[] => w.filter((v) => v !== SEPARATION);
/** The fit of the gaussian, binomial, poisson or Gamma cases (family in the input) */
const fitOf = (i: Any, formula = "y ~ x1 + x2 + g"): Any => glm(formula, frame(i.data), { family: i.family });
const lmRec = (f: Any): Fields => ({
  coef: f.coefficients, se: f.coefTable.stdError, sigma: f.sigma, df: f.dfResidual, rank: f.rank, r2: f.rSquared, warnings: f.warnings,
});
/** An anova table as the experiment records it: the row names and one field per column */
function table(a: { colNames: string[]; rowNames: string[]; table: number[][] }): Fields {
  const r: Fields = { rows: a.rowNames };
  a.colNames.forEach((c, j) => { r[c] = a.table.map((row) => row[j]!); });
  return r;
}
/** glm's options from R's: the family and the link as strings, or the family object (family.family, ...) */
function glmOptions(o: Any): Any {
  const out: Any = {};
  if (o.familyFamily !== undefined) {
    out.family = { family: o.familyFamily, ...(o.familyLink === undefined ? {} : { link: o.familyLink }), ...(o.familyVariance === undefined ? {} : { variance: o.familyVariance }) };
  } else if (o.family !== undefined) out.family = o.family;
  if (o.linkPower !== undefined) out.link = { power: nums(o.linkPower)[0] };
  else if (o.link !== undefined) out.link = o.link;
  return out;
}
/** Each loadings column turned so that its largest absolute entry is positive, the scores' columns with it (as R's) */
function signfix(L: number[][], S?: number[][]): { L: number[][]; S?: number[][] } {
  const l = L.map((r) => [...r]);
  const s = S?.map((r) => [...r]);
  for (let j = 0; j < (l[0]?.length ?? 0); j++) {
    let k = 0;
    for (let i = 1; i < l.length; i++) if (Math.abs(l[i]![j]!) > Math.abs(l[k]![j]!)) k = i;
    if (l[k]![j]! < 0) {
      for (const r of l) r[j] = -r[j]!;
      if (s !== undefined) for (const r of s) r[j] = -r[j]!;
    }
  }
  return { L: l, ...(s === undefined ? {} : { S: s }) };
}
const path = (s: StepResult): Fields => ({ ...(s.anova as unknown as Fields), coef: s.fit.coefficients, coefNames: (s.fit as Any).coefNames, warnings: noSep(s.warnings ?? []) });

const CALLS: Record<string, FuzzCall> = {
  "lm.w4": {
    call: (i, o: Any) => {
      const opts: Any = {};
      if (o.weights !== undefined) opts.weights = Array.isArray(o.weights) ? nums(o.weights) : o.weights;
      if (o.levels !== undefined) opts.levels = o.levels;
      return lmRec(lm("y ~ x1 + g", frame(i.data), opts));
    },
    keepStrings: true,
  },
  "lm.mat": {
    call: (i, o: Any) => {
      const x = rows(i.x, i.nrow as number);
      return lmRec(lm(x, nums(i.y), { ...(o.weights === undefined ? {} : { weights: nums(o.weights) }), ...(o.intercept === undefined ? {} : { intercept: o.intercept }) }));
    },
  },
  "aov.w4": {
    call: (i, o: Any) => {
      const opts: Any = {};
      if (o.weights !== undefined) opts.weights = Array.isArray(o.weights) ? nums(o.weights) : o.weights;
      if (o.levels !== undefined) opts.levels = o.levels;
      if (o.contrasts !== undefined) opts.contrasts = o.contrasts;
      const f: Any = aov(i.formula as string, frame(i.data), opts);
      const s: Any = aovSummary(f);
      const col = (name: string): number[] => s.table.map((r: number[]) => r[s.colNames.indexOf(name)]);
      // (R's coef of an aov fit leaves out the aliased coefficients)
      return { coef: f.coefficients.filter((b: number) => !Number.isNaN(b)), rows: s.rowNames, df: col("Df"), ss: col("Sum Sq"), F: col("F value"), p: col("Pr(>F)"), warnings: f.warnings };
    },
    keepStrings: true,
  },
  "glm.str": {
    call: (i, o: Any) => {
      const f: Any = glm("y ~ x1 + x2 + g", frame(i.data), { ...glmOptions(o), ...(o.weights === undefined ? {} : { weights: nums(o.weights) }) });
      const s: Any = glmSummary(f);
      return {
        coef: f.coefficients, se: s.stdError, dispersion: s.dispersion, deviance: f.deviance, null: f.nullDeviance, aic: f.aic, df: f.dfResidual,
        converged: f.converged, warnings: noSep([...new Set([...f.warnings, ...s.warnings])]),
      };
    },
    keepStrings: true,
  },
  "anova.glm.w4": {
    call: (i, o: Any) => {
      const a: Any = glmAnova([fitOf(i, "y ~ x1"), fitOf(i)], o);
      return { ...table(a), warnings: noSep(a.warnings) };
    },
  },
  "cooks.distance.w4": { call: (i, o: Any) => ({ cooks: glmCooksDistance(fitOf(i), o), warnings: [] }) },
  "predict.glm.w4": {
    call: (i, o: Any) => {
      const n = nums(i.y).length;
      const f = glm(rows(i.x, n), nums(i.y), { family: i.family, ...(i.offset === undefined || i.offset === null ? {} : { offset: nums(i.offset) }) });
      const p: Any = glmPredict(f, { ...o, newdata: rows(i.newx, 5), ...(o.newoffset === undefined ? {} : { newoffset: nums(o.newoffset) }) });
      return { fit: p.fit, se: p.seFit, warnings: p.warnings ?? [] };
    },
  },
  "confint.glm.w4": {
    call: (i, o: Any) => {
      const f: Any = fitOf(i);
      const parm = o.parm === undefined ? undefined : nums(o.parm).map((k) => k - 1);
      const ci = glmConfint(f, { ...(parm === undefined ? {} : { parm }), ...(o.test === undefined ? {} : { test: o.test }) });
      const s: Any = glmSummary(f);
      const k = parm ?? f.coefficients.map((_: number, j: number) => j);
      const z = (lim: number[]) => lim.map((v, j) => (v - f.coefficients[k[j]!]) / s.stdError[k[j]!]);
      return { lower: ci.lower, upper: ci.upper, zl: z(ci.lower), zu: z(ci.upper), warnings: [] };
    },
    // R interpolates a spline through its profile on a grid (D0514): the limits compared in standard errors from the
    // estimate within 1e-3, as test/fuzz135-models.test.ts; glmConfint has no warnings (R's are those of the profile's refits)
    options: { skip: ["lower", "upper"], fieldTol: { zl: 1e-3, zu: 1e-3 }, warnings: false },
  },
  "step.w4": {
    call: (i, o: Any) => {
      const d = frame(i.data);
      const f: Any = i.model === "lm" ? lm(i.formula as string, d) : glm(i.formula as string, d, { family: i.model });
      return path(step(f, d, o));
    },
    keepStrings: true,
  },
  "stepAIC.w4": {
    call: (i, o: Any) => {
      const d = frame(i.data);
      const f: Any = i.model === "lm" ? lm(i.formula as string, d) : glm(i.formula as string, d, { family: i.model });
      return path(stepAIC(f, d, o));
    },
    keepStrings: true,
  },
  "svyglm.w4": {
    call: (i, o: Any) => {
      const d = frame(i.data);
      const y = d.y as number[];
      const x = y.map((_, r) => [(d.x1 as number[])[r]!, (d.x2 as number[])[r]!]);
      const f: Any = svyglm(x, y, { weights: d.w as number[], ...glmOptions(o) });
      // (R's design without weights warns when it is made; rStats.js has no design object, the weights of 1 are given)
      const design = i.weighted ? [] : ["No weights or probabilities supplied, assuming equal probability"];
      return {
        names: f.names, coefficients: f.coefficients, se: f.se, tValue: f.tValue, pValue: f.pValue, vcov: f.vcov.flat(), dfResidual: [f.dfResidual],
        dispersion: [f.dispersion], deviance: [f.deviance], nullDeviance: [f.nullDeviance], converged: f.converged, warnings: [...design, ...(f.warnings ?? [])],
      };
    },
    keepStrings: true,
  },
  "factanal.w4": {
    call: (i, o: Any) => {
      const p = i.p as number;
      const opts: Any = {};
      if (o.covmat !== undefined) opts.covmat = rows(o.covmat, p);
      if (o.nObs !== undefined) opts.nObs = nums(o.nObs)[0];
      if (o.rotation !== undefined) opts.rotation = o.rotation;
      if (o.scores !== undefined) opts.scores = o.scores;
      if (o.control !== undefined) {
        opts.control = {};
        if (o.control.lower !== undefined) opts.control.lower = nums(o.control.lower)[0];
        if (o.control.start !== undefined) opts.control.start = nums(o.control.start);
      }
      const x = i.x === undefined || i.x === null ? null : rows(i.x, nums(i.x).length / p);
      const f = factanal(x, i.factors as number, opts);
      const sf = signfix(f.loadings, f.scores);
      return {
        uniquenesses: f.uniquenesses, loadings: sf.L.flat(), statistic: f.STATISTIC, dof: f.dof, p: f.PVAL,
        ...(sf.S === undefined ? {} : { scores: sf.S.flat() }), warnings: f.warnings,
      };
    },
    // R leaves the factors' correlations out of the regression scores of promax (1.49.2, review descriptive D1): its
    // scores s times Phi = (U' U)^-1 are the right ones. With s = z R^-1 L and the loadings L = L0 U, Phi follows from
    // the loadings of R itself and of the unrotated solution L0 (U = (L0' L0)^-1 L0' L)
    prepareR: (c) => {
      const v = c.r.value as Any;
      if (v?.scores === undefined || c.opts.rotation !== "promax" || c.opts.scores !== "regression") return c.r;
      const x = rows(c.input.x, nums(c.input.x).length / (c.input.p as number));
      const q = c.input.factors as number;
      const lower = (c.opts.control as Any)?.lower;
      const L0 = factanal(x, q, { rotation: "none", ...(lower === undefined ? {} : { control: { lower: nums(lower)[0]! } }) }).loadings;
      const L = rows(v.loadings, L0.length);
      const cross = (a: number[][], b: number[][]): number[][] => a[0]!.map((_, i) => b[0]!.map((_, j) => a.reduce((s, r, k) => s + r[i]! * b[k]![j]!, 0)));
      const U = solve(cross(L0, L0), cross(L0, L));
      const s = rows(v.scores, x.length);
      return { ...c.r, value: { ...v, scores: s.flatMap((r) => solve(cross(U, U), r)) } };
    },
    keepStrings: true,
  },
  naresid: {
    call: (i) => {
      const fit = lm("y ~ x", frame(i.data), { naAction: i.action === "omit" ? "omit" : "exclude" });
      const values = i.kind === "matrix" ? rows(i.values, nums(i.values).length / 2) : i.kind === "labels" ? ([i.values].flat() as string[]) : nums(i.values);
      return { value: (naResid(fit, values as Any) as unknown[]).flat() as Any, warnings: [] };
    },
  },
};

const rWarns = (re: RegExp) => (c: FuzzCase): boolean => c.r.warnings.some((w) => re.test(w));
const UNCONVERGED = /algorithm did not converge|fitted probabilities numerically 0 or 1|fitted rates numerically 0/;
const negDispersion = (c: FuzzCase): boolean => c.opts.dispersion !== undefined && Number(c.opts.dispersion) < 0;
const D0330 = "D0330: a negative dispersion is an error; R returns NaN standard errors (or tests) with a warning, or values from the negative dispersion";
const D0517 = "D0517, D0104: no convergence or separation (R's glm.fit warning): R's coefficients are where its iterations stopped, so everything computed from them differs";

const KNOWN: KnownFuzz[] = [
  { fn: "glm.str", when: rWarns(UNCONVERGED), reason: D0517 },
  { fn: "anova.glm.w4", when: negDispersion, reason: D0330 },
  { fn: "cooks.distance.w4", when: negDispersion, reason: D0330 },
  { fn: "predict.glm.w4", when: negDispersion, reason: D0330 },
  { fn: "confint.glm.w4", when: rWarns(UNCONVERGED), reason: "D0104, D1500: separated or quasi-separated binomial data: the profile is flat, rStats.js's limits infinite (or NaN where its restricted fits fail), R's where its grid or refits end" },
  { fn: "confint.glm.w4", when: (c) => c.r.warnings.length === 0, reason: "D0514: R's spline through its profile is off by more than 1e-3 standard errors (up to 0.26 seen in fuzz135-models); rStats.js's limits give the likelihood ratio statistic of the cutoff exactly" },
  ...["glm.str", "svyglm.w4"].map((fn): KnownFuzz => ({ fn, when: (c) => /no valid set of coefficients|^NA\/NaN\/Inf in 'x'/.test(c.r.error ?? ""), reason: "D1013: R's glm stops (\"no valid set of coefficients has been found\", or \"NA/NaN/Inf in 'x'\" after an infinite working response) where the first step from the family's start leaves the range of the link; rStats.js starts again from the constant linear predictor and returns the fit (1.49.2)" })),
];

describe("fuzz1351-gaps-models: the options of the models left unreached", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
