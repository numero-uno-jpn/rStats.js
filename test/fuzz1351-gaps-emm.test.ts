// The options of the estimated marginal means that no comparison reached (1.47.0 W4, briefs/check-1.35.1/todo.json;
// experiments/fuzz1351-gaps-emm.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-gaps-emm.json): emmeans, emtrends,
// refGrid and jointTests with the reference grid's options (covReduce, covKeep, at, df, nuisance, wtNuis, offset,
// regrid, multName, multLevs, nesting, the ordinal modes and rescale, lmerDf, counterfactuals, by, weights, type,
// sigma, biasAdjust), contrast's interaction methods with by, simple, exclude, include and reverse, pairs, the
// summaries' side (every spelling), null, delta, df, crossAdjust and emmTest's joint, level and adjust, regrid's
// transform. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { glm, lm } from "../src/entries/tests.js";
import { lmer } from "../src/entries/mixed.js";
import { clm } from "../src/entries/regression.js";
import { contrast, emmConfint, emmeans, emmSummary, emmTest, emtrends, jointTests, pairs, refGrid, regrid, type EmmSummary } from "../src/entries/emmeans.js";
import { manova } from "../src/entries/multivariate.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { camelOptions, checkFuzz, nums, onceEach, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-gaps-emm";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const FACTORS = new Set(["A", "B", "N", "S", "ord"]);
/** A recorded data frame (numbers as R's strings, the factors as strings) */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
/** rStats.js's own warning of glm on separated data (D0104), which R does not give */
const SEPARATION = "glm.fit: the linear predictor was still changing at convergence: the data may be separated (no finite maximum likelihood estimates)";
const noSep = (w: readonly string[]): string[] => w.filter((v) => v !== SEPARATION);
const uniq = (...ws: readonly (readonly string[])[]): string[] => noSep([...new Set(ws.flat())]);
/** The fit of a case: the kind and formula of the experiment's fit_of */
function fitOf(i: Any): { fit: Any; warnings: string[] } {
  const d = frame(i.data);
  const f = i.formula as string;
  const fit: Any = f.startsWith("cbind(") ? manova(f, d)
    : i.kind === "lm" ? lm(f, d)
    : i.kind === "poisson" ? glm(f, d, { family: "poisson" })
    : i.kind === "poissonArg" ? glm(f, d, { family: "poisson", offset: "o" })
    : i.kind === "binomial" ? glm(f, d, { family: "binomial" })
    : i.kind === "clm" ? clm(f, d)
    : i.kind === "clmScaled" ? clm(f, d, { scale: "~ B" })
    : lmer(f, d, { REML: true });
  return { fit, warnings: noSep(fit.warnings ?? []) };
}
/** A summary as the experiment records it (sumtab), the names prefixed */
function table(s: EmmSummary, prefix = ""): Fields {
  const out: Fields = { [`${prefix}cols`]: s.columns, [`${prefix}mesg`]: s.messages };
  for (const [k, v] of Object.entries(s.data)) out[`${prefix}${k}`] = v;
  return out;
}
/** R's options of the grids as rStats.js's (after camelOptions) */
function gridOpts(o: Any): Any {
  const out: Any = { ...o };
  if (typeof o.covKeep === "string") out.covKeep = [o.covKeep];
  if (typeof o.nuisance === "string") out.nuisance = [o.nuisance];
  if (o.multNames !== undefined) {
    out.multName = o.multNames;
    delete out.multNames;
  }
  if (o.at !== undefined) out.at = Object.fromEntries(Object.entries(o.at as Any).map(([k, v]) => [k, nums(v)]));
  if (o.rescale !== undefined) out.rescale = nums(o.rescale);
  return out;
}
const gridCall = (e: "em" | "et" | "rg" | "jt") => (i: Any, o: Any): Fields => {
  const { fit, warnings } = fitOf(i);
  const opts = gridOpts(o);
  if (e === "jt") {
    const s = jointTests(fit, opts);
    const out: Fields = { cols: s.columns };
    for (const [k, v] of Object.entries(s.data)) out[k] = v;
    return { ...out, warnings: uniq(warnings, s.warnings) };
  }
  const g = e === "em" ? emmeans(fit, "A", opts) : e === "et" ? emtrends(fit, "A", { var: "x", ...opts }) : refGrid(fit, opts);
  const s = emmSummary(g as Any);
  return { ...table(s), warnings: uniq(warnings, s.warnings) };
};
// D0842: R's joint_tests rounds F to 3 decimals and df2 to 2 in its data frame (Chisq is the rounded F times df1)
const JOINT_TOL = { fieldTol: { "F.ratio": 5.0001e-4, Chisq: 3.0001e-3, df2: 5.0001e-3 } };
const ABBR = { em: "emmeans", et: "emtrends", rg: "ref_grid", jt: "joint_tests" } as const;
const TOPICS = ["cov", "offset", "regrid", "mult", "nest", "mode", "lmer"];

const rMesg = (c: FuzzCase): string[] => [((c.r.value ?? {}) as Any).mesg ?? []].flat() as string[];
// R's mvt adjustment is Monte Carlo (mvtnorm's default absolute error 1e-3): the p-values and intervals of the cases R
// adjusted by mvt within 2e-3, as test/helpers/fuzzEmmixed.ts; R's test(joint = TRUE) rounds F to 3 decimals as
// joint_tests (D0842)
const MVT_TOL = 2e-3;
// contrast's simple = "each": R's summary is a list of summaries (an emm_list's), recorded as its data frame without
// messages (the notes of only some of them are printed, not kept): rStats.js's notes are checked in
// test/emmeansSimpleEach.test.ts
function tolOf(c: FuzzCase): Any {
  const fieldTol: Record<string, number> = {};
  if (rMesg(c).some((m) => /mvt method/.test(m)) || c.opts.adjust === "mvt") Object.assign(fieldTol, { "p.value": MVT_TOL, "lower.CL": MVT_TOL, "upper.CL": MVT_TOL, "asymp.LCL": MVT_TOL, "asymp.UCL": MVT_TOL });
  if (c.opts.joint === true || c.fn.startsWith("joint_tests.")) Object.assign(fieldTol, JOINT_TOL.fieldTol);
  return { fieldTol, ...(c.opts.simple === "each" ? { skip: ["mesg"] } : {}) };
}

const CALLS: Record<string, FuzzCall> = onceEach({
  ...Object.fromEntries((Object.entries(ABBR) as [keyof typeof ABBR, string][]).flatMap(([e, name]) => TOPICS.filter((t) => t !== "lmer" || e === "et" || e === "rg")
    .map((t) => [`${name}.${t}`, { call: gridCall(e), keepStrings: true, options: tolOf } as FuzzCall]))),
  "contrast.w4": {
    call: (i, o: Any) => {
      const { fit, warnings } = fitOf({ ...i, kind: "lm", formula: "y ~ A * B" });
      const s = emmSummary(contrast(emmeans(fit, "~ A * B") as Any, "pairwise", o));
      return { ...table(s), warnings: uniq(warnings, s.warnings) };
    },
    keepStrings: true,
    options: tolOf,
  },
  "pairs.w4": {
    call: (i, o: Any) => {
      const { fit, warnings } = fitOf({ ...i, kind: "lm", formula: "y ~ A * B" });
      const s = emmSummary(pairs(emmeans(fit, "~ A * B") as Any, o));
      return { ...table(s), warnings: uniq(warnings, s.warnings) };
    },
    keepStrings: true,
    options: tolOf,
  },
  ...Object.fromEntries((["summary", "confint", "test"] as const).map((k) => [`${k}.w4`, {
    call: (i: Any, o: Any) => {
      const { fit, warnings } = fitOf({ ...i, kind: "lm", formula: "y ~ A * B" });
      const e = emmeans(fit, "~ A | B") as Any;
      const s = k === "summary" ? emmSummary(e, o) : k === "confint" ? emmConfint(e, o) : emmTest(e, o);
      return { ...table(s), warnings: uniq(warnings, s.warnings) };
    },
    keepStrings: true,
    options: tolOf,
  } as FuzzCall])),
  "regrid.w4": {
    call: (i, o: Any) => {
      const { fit, warnings } = fitOf({ ...i, kind: "binomial", formula: "yb ~ A + x" });
      const s = emmSummary(regrid(emmeans(fit, "A") as Any, o));
      return { ...table(s), warnings: uniq(warnings, s.warnings) };
    },
    keepStrings: true,
  },
});

const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
const jsError = (c: FuzzCase): string => {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
    return "";
  } catch (e) {
    return String(e);
  }
};
const GRIDS = ["emmeans", "emtrends", "ref_grid", "joint_tests"];
const each = (topic: string, k: Omit<KnownFuzz, "fn">): KnownFuzz[] => GRIDS.map((g) => ({ fn: `${g}.${topic}`, ...k }));
const D1541 = "D1541: not supported (an error): exclude or include with interaction contrasts; emmeans applies them to each variable's contrasts";
const R_COLUMNS = /numbers of columns of arguments do not match/;

const KNOWN: KnownFuzz[] = [
  { fn: "contrast.w4", when: (c) => c.opts.interaction !== undefined && (c.opts.exclude !== undefined || c.opts.include !== undefined) && /fewer than 2 levels left|not supported with poly|invalid position/.test(jsError(c)), reason: "D0847: exclude/include check their values and are not supported with poly; R gives \"(nothing)\" rows with NA when fewer than two levels are left and ignores them with poly (1.48.0: D1541 supports them with interaction contrasts)" },
  // (simple = "each": the part of B, two levels, with exclude 1 or include c(1, 3))
  ...["contrast.w4", "pairs.w4"].map((fn) => ({ fn, when: (c: FuzzCase) => c.opts.simple === "each" && /fewer than 2 levels left|invalid position 3 in 'include'/.test(jsError(c)), reason: "D0847: exclude/include check their values: R ignores a position out of range and gives \"(nothing)\" rows with NA when fewer than two levels are left; rStats.js throws" })),
  { fn: "contrast.w4", when: (c) => c.opts.reverse === true && (c.opts.interaction === undefined || c.opts.interaction === "pairwise" || c.opts.interaction === "revpairwise"), reason: "D1539: contrast's reverse with pairwise and revpairwise reverses the differences (as pairs); emmeans' contrast ignores reverse for those methods (pairwise.emmc takes none)" },
  { fn: "test.w4", when: (c) => c.opts.joint === true && c.opts.df !== undefined, reason: "D1542: emmTest(joint: true) with df: rStats.js takes the given df as the joint test's df2; emmeans' test(joint = TRUE) ignores df (the model's df)" },
  ...["emmeans.regrid", "ref_grid.regrid", "joint_tests.regrid", "emtrends.regrid"].map((fn) => ({ fn, when: (c: FuzzCase) => c.opts.regrid === "identity" && rError(/'arg' should be one of/)(c), reason: "D1540: regrid \"identity\" is rStats.js's name of \"response\"; emmeans takes no \"identity\" (an error)" })),
  { fn: "regrid.w4", when: (c) => c.opts.transform === "identity" && rError(/'arg' should be one of/)(c), reason: "D1540: regrid \"identity\" is rStats.js's name of \"response\"; emmeans takes no \"identity\" (an error)" },
  { fn: "joint_tests.regrid", when: rError(R_COLUMNS), reason: "D1544: emmeans' joint_tests stops with \"numbers of columns of arguments do not match\" for a regridded grid (any regrid) and for the ordinal probability modes; rStats.js tests" },
  { fn: "joint_tests.mode", when: rError(R_COLUMNS), reason: "D1544: emmeans' joint_tests stops with \"numbers of columns of arguments do not match\" for the ordinal probability modes; rStats.js tests" },
  { fn: "joint_tests.nest", when: rError(/Nonexistent variables specified in 'nesting'/), reason: "D1544: emmeans' joint_tests with nesting stops (\"Nonexistent variables specified in 'nesting'\"); rStats.js tests" },
  { fn: "emtrends.mode", when: (c) => c.input.kind === "clmScaled" && (c.opts.mode === undefined || ["latent", "linear.predictor", "mean.class", "prob"].includes(c.opts.mode)), reason: "D1548: emtrends of a clm with a scale model: emmeans' trends in the latent, linear.predictor and mean.class modes are not the difference quotients of its own emmeans at x0 and x0 + h (rStats.js's are, but for linear.predictor averaged over the scale model's factor, UNRESOLVED-W4-3), and its note names x where the averaging is over B (prob too)" },
  { fn: "emtrends.offset", when: (c) => c.opts.offset !== undefined, reason: "D1538: emmeans' emtrends adds the offset argument to the trends (the trend plus 0.5 for offset = 0.5, experiments/w147/w4/11-emtrends-offset.txt); rStats.js's trend is the derivative, which a constant offset does not change" },
  { fn: "ref_grid.offset", when: (c) => c.input.kind === "poissonArg", reason: "D1545: the reference grid of a fit with an offset argument: R's summary has a column .static.offset.; refGrid's summary does not (the predictions include the offset, as R's)" },
  { fn: "emmeans.mode", when: (c) => c.opts.mode === "prob" && c.input.kind === "clm", reason: "D1543: the class probabilities averaged over the classes are 1/K exactly; their standard error is rounding residue: R 0, rStats.js about 1e-10 or NaN (a negative residue)" },
  { fn: "emtrends.regrid", when: (c) => c.r.warnings.some((w) => /fitted probabilities numerically 0 or 1/.test(w)), reason: "D0104: separated binomial data (glm's warning): the trends' standard errors near 1e4 differ in the sixth digit" },
  // ---- narrowed, not resolved (1.47.0 W4; experiments/w147/w4/log.md) ----
  ...["emmeans.mode", "ref_grid.mode"].map((fn) => ({ fn, when: (c: FuzzCase) => c.input.kind === "clmScaled", reason: "UNRESOLVED-W4-3 (2 experiments, e1-emm-case.mts, probe 13 of log.md 8.2): emmeans and refGrid of a clm fit with a scale model: averaged over the scale model's factor (linear.predictor, mean.class, prob) the values differ by up to 3% (linear.predictor: R's mean divides by the averaged scale, rStats.js's averages the levels' values) (and R's SE NA for mean.class with rescale, its means near -48 where rStats.js's are near -5e4 for linear.predictor with rescale); the reference grid itself agrees but for 2 cases (5e-6). The plain clm agrees in every mode" })),
  { fn: "joint_tests.mode", when: (c) => c.r.error === undefined, reason: "UNRESOLVED-W4-2 (1 experiment): joint tests of clm fits in the linear.predictor and probability modes and of fits with a scale model: rStats.js labels the threshold term \"(confounded)\" where R tests \"cut\" (or \"B\"), and the F statistics differ (latent and scale of the plain clm agree)" },
  { fn: "joint_tests.cov", when: (c) => c.opts.counterfactuals !== undefined || c.opts["cov.keep"] === "x", reason: "UNRESOLVED-W4-4 (1 experiment): jointTests with counterfactuals (rStats.js one term, R three or four; an error with nuisance, where R tests; R's \"subscript out of bounds\" with cov.keep x) and with cov.keep of the covariate (R's note \"d\")" },
  { fn: "joint_tests.offset", when: (c) => /linearly dependent rows need null = 0/.test(jsError(c)) || rError(/Irregular reference grid/)(c), reason: "UNRESOLVED-W4-5 (1 experiment): jointTests of a fit with an offset argument: rStats.js stops (\"linearly dependent rows need null = 0 (and no offsets)\") where R tests, and R stops (\"Irregular reference grid\") where rStats.js tests with the offset option" },
  { fn: "emtrends.cov", when: (c) => c.opts["cov.keep"] === "x", reason: "UNRESOLVED-W4-6 (1 experiment): emtrends of a covariate kept as a factor (cov.keep = \"x\"): R's trends NA with by, rStats.js's the slope; with nuisance or weights rStats.js NaN where R gives trends" },
];

describe("fuzz1351-gaps-emm: the options of the estimated marginal means left unreached", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
