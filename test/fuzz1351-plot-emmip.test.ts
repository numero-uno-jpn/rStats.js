// emmipData (emmeans' emmip(fit, formula, plotit = FALSE)) on covering arrays of its options, the fit, the formula and the
// input axes (1.35.1 P2, briefs/check-1.35.1.ja.md; experiments/fuzz1351-plot-emmip.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-plot-emmip.json). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { glm, lm } from "../src/entries/tests.js";
import { lmer } from "../src/entries/mixed.js";
import { clm } from "../src/entries/regression.js";
import { emmipData } from "../src/entries/plot.js";
import { manova } from "../src/entries/multivariate.js";
import { quantile } from "../src/entries/descriptive.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-plot-emmip";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Input = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const FACTORS = new Set(["A", "B", "S", "ord"]);
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
interface Model { f: string; family?: string; mixed?: boolean; mlm?: boolean; clm?: boolean }
const MODELS: Record<string, Model> = {
  default: { f: "y ~ A * B + x" },
  log: { f: "log(y) ~ A * B + x" },
  logit: { f: "yb ~ A + B + x", family: "binomial" },
  poisson: { f: "cnt ~ A * B + x", family: "poisson" },
  lmer: { f: "log(y) ~ A * B + x + (1 | S)", mixed: true },
  mlm: { f: "cbind(y1, y2) ~ A * B + x", mlm: true },
  clm: { f: "ord ~ A + B + x", clm: true },
};
function fitOf(i: Input): { fit: object; warnings: string[] } {
  const m = MODELS[i.model as string]!;
  const d = frame(i.data);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fit: any = m.mlm ? manova(m.f, d) : m.mixed ? lmer(m.f, d, { REML: true })
    : m.clm ? clm(m.f, d, { levels: { ord: ["lo", "mid", "hi"] } } as never)
    : m.family === undefined ? lm(m.f, d) : glm(m.f, d, { family: m.family as never });
  return { fit, warnings: [...(fit.warnings ?? [])].filter((w: string) => w !== SEPARATION) };
}
/**
 * rStats.js's own warning when glm's linear predictor still moved in the last step (D0104: separated data), which R
 * does not give; left out of the comparison of the warnings (as test/fuzz1351-emmeans-new.test.ts)
 */
const SEPARATION = "glm.fit: the linear predictor was still changing at convergence: the data may be separated (no finite maximum likelihood estimates)";
const strs = (v: unknown): string[] => [v].flat().map(String);
const camelKey = (k: string): string => k.split(".").map((p, i) => (i === 0 ? p : p.charAt(0).toUpperCase() + p.slice(1))).join("");
/** The recorded options as rStats.js's (R's names camelCased by checkFuzz; the custom values decoded) */
function optionsOf(o: Opts): Opts {
  const out: Opts = { ...o };
  if (o.at !== undefined) out.at = { x: nums(o.at.x) };
  if (o.covReduce === "q25") out.covReduce = (x: number[]) => quantile(x, 0.25) as number;
  if (o.covKeep !== undefined) out.covKeep = typeof o.covKeep === "string" || Array.isArray(o.covKeep) ? strs(o.covKeep) : nums(o.covKeep)[0];
  if (o.nuisance !== undefined) out.nuisance = strs(o.nuisance);
  if (o.rescale !== undefined) out.rescale = nums(o.rescale);
  if (o.multLevs !== undefined) out.multLevs = { resp: strs(o.multLevs.resp) };
  for (const k of ["level", "offset", "df", "sigma"]) if (o[k] !== undefined) out[k] = nums(o[k])[0];
  if (Array.isArray(o.weights)) out.weights = nums(o.weights);
  return out;
}

const CALLS: Record<string, FuzzCall> = {
  emmip: {
    call: (i, o) => {
      const { fit, warnings } = fitOf(i);
      // vectors of strings from the input (the reading of opts makes numbers of them)
      const sopts: Opts = Object.fromEntries(Object.entries((i.sopts ?? {}) as Record<string, unknown>).map(([k, v]) => [camelKey(k), strs(v)]));
      const p = emmipData(fit, i.formula as string, { ...optionsOf(o), ...sopts });
      const rows = p.layers.lines;
      const names = Object.keys(rows[0] ?? {});
      const out: Fields = { cols: names };
      for (const c of names) out[c] = rows.map((r) => r[c] as number | string);
      // (the separation warning left out of the plot's warnings too, which carry the fit's: 1.47.0, case 20)
      return { ...out, warnings: [...new Set([...warnings, ...(p.meta.warnings ?? []).filter((w) => w !== SEPARATION)])] };
    },
  },
};

// ---- the known differences ----
const has = (c: FuzzCase, k: string): boolean => Object.hasOwn(c.opts, k);
const axis = (c: FuzzCase, a: string): boolean => c.factors?.[`@${a}`] === "yes" || (c.axes ?? []).includes(a);
/** rStats.js's result of a case (undefined when it throws) */
function jsResult(c: FuzzCase, input = c.input): Fields | undefined {
  try {
    return CALLS.emmip!.call(input, camelOptions(c.opts));
  } catch {
    return undefined;
  }
}
/**
 * The covariate x in ordinary units again (the axes offset, scaleHuge and scaleTiny undone, as test/fuzz1351-emmeans-new):
 * where rStats.js's plot data (but the x columns) are the same within 1e-6 there, a difference from R in those units is
 * R's loss of accuracy (its fits of a covariate near 1e±300 or of 1e8 plus small differences)
 */
const invariant = (c: FuzzCase): boolean => {
  if (!axis(c, "offset") && !axis(c, "scaleHuge") && !axis(c, "scaleTiny")) return false;
  let x = nums(c.input.data.x);
  if (axis(c, "offset")) x = x.map((v) => v - 1e8);
  if (axis(c, "scaleTiny")) x = x.map((v) => v / 1e-300);
  if (axis(c, "scaleHuge")) x = x.map((v) => v / 1e300);
  const a = jsResult(c), b = jsResult(c, { ...c.input, data: { ...c.input.data, x } });
  if (a === undefined || b === undefined) return false;
  return Object.keys(b).every((k) => {
    if (k === "warnings" || k === "x" || k === "xvar") return true;
    const va = [a[k]].flat() as unknown[], vb = [b[k]].flat() as unknown[];
    if (va.length !== vb.length) return false;
    return va.every((v, j) => {
      const w = vb[j];
      if (typeof v !== "number" || typeof w !== "number") return v === w;
      if (Number.isNaN(v) || Number.isNaN(w)) return Number.isNaN(v) && Number.isNaN(w);
      return Math.abs(v - w) <= 1e-6 * Math.max(1, Math.abs(w));
    });
  });
};
const model = (c: FuzzCase): string => c.input.model as string;
/** The link of regrid's new scale (identity for "response") */
const NEW_LINK: Record<string, [(m: number) => number, (e: number) => number]> = {
  response: [(m) => m, (e) => e],
  log: [Math.log, Math.exp],
  logit: [(m) => Math.log(m / (1 - m)), (e) => 1 / (1 + Math.exp(-e))],
  sqrt: [Math.sqrt, (e) => e * e],
};
/** A nuisance factor that interacts with another factor of the model (B of A * B) */
const nuisanceInteracts = (c: FuzzCase): boolean => has(c, "nuisance") && MODELS[model(c)]!.f.includes("A * B");
/**
 * emmeans' offset with regrid (D1549): R's plot data are rStats.js's with offset 0 (and, D1550, without a nuisance
 * factor that interacts), the offset then added on the new scale: g⁻¹(g(value) + offset) with type "response", value +
 * offset on the scale shown otherwise; the standard errors those of offset 0 where the shown scale is the new link's
 */
const offsetAfterRegrid = (c: FuzzCase): boolean => {
  const off = c.opts.offset === undefined ? 0 : nums(c.opts.offset)[0]!;
  const link = NEW_LINK[c.opts.regrid as string];
  if (off === 0 || link === undefined || ["clm", "mlm"].includes(model(c))) return false;
  const { nuisance: _, ...noNuisance } = c.opts;
  const drop = nuisanceInteracts(c);
  const { nuisance: __, ...soptsLeft } = (c.input.sopts ?? {}) as Record<string, unknown>;
  const base = jsResult({ ...c, opts: { ...(drop ? noNuisance : c.opts), offset: 0 } }, drop ? { ...c.input, sopts: soptsLeft } : c.input);
  const r = nums((c.r.value as Record<string, unknown> | undefined)?.yvar);
  if (base === undefined || r.length === 0) return false;
  const v = nums(base.yvar), se = nums(base.SE), rse = nums((c.r.value as Record<string, unknown>).SE);
  const back = c.opts.type === "response";
  const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
  return v.length === r.length && v.every((x, j) => close(back ? link[1](link[0](x) + off) : x + off, r[j]!))
    // (the standard errors where they are on the scale shown and x is not 1e8 plus small differences, whose standard
    // errors keep a few digits in R and rStats.js alike: D1110)
    && ((back && c.opts.regrid !== "response") || axis(c, "offset") ? true : se.every((s, j) => close(s, rse[j]!)));
};
/** rStats.js's result with x and the `at` values times 2^k (k bringing x near 1): the same but for the x columns */
const invariantAt = (c: FuzzCase): boolean => {
  const x = nums(c.input.data.x), at = c.opts.at === undefined ? undefined : nums((c.opts.at as { x: unknown }).x);
  const k = -Math.round(Math.log2(Math.max(...x.filter(Number.isFinite).map(Math.abs))));
  const a = jsResult(c);
  const b = jsResult({ ...c, input: { ...c.input, data: { ...c.input.data, x: x.map((v) => v * 2 ** k) } }, opts: { ...c.opts, ...(at === undefined ? {} : { at: { x: at.map((v) => v * 2 ** k) } }) } });
  if (a === undefined || b === undefined) return false;
  return ["yvar", "SE"].every((f) => nums(a[f]).every((v, j) => Math.abs(v - nums(b[f])[j]!) <= 1e-9 * Math.max(1e-300, Math.abs(v))));
};
const KNOWN: KnownFuzz[] = [
  {
    fn: "emmip",
    when: (c) => ((has(c, "mode") || has(c, "rescale")) && model(c) !== "clm") || ((has(c, "mult.levs") || has(c, "mult.name")) && model(c) !== "mlm")
      || (has(c, "mult.levs") && has(c, "mult.name")) || (has(c, "counterfactuals") && ["clm", "mlm"].includes(model(c)))
      || (has(c, "counterfactuals") && (has(c, "nuisance") || has(c, "nesting") || has(c, "regrid"))),
    reason: "D1228 (NEW-plot-1, design): rStats.js's emmeans stops on options that do not apply to the fit (mode and rescale but for ordinal fits, multLevs and multName but for multivariate responses, both of them, counterfactuals of ordinal or multivariate fits or with nuisance, nesting or regrid); emmeans ignores or combines them",
  },
  {
    fn: "emmip", when: (c) => has(c, "nuisance") && (/B/.test(c.input.formula as string) || has(c, "by")),
    reason: "D1228 (NEW-plot-3, design): a nuisance factor that the formula or by names: rStats.js stops ('B' is not a variable of the grid); emmeans gives the plot data",
  },
  {
    fn: "emmip", when: (c) => c.opts.regrid === "identity",
    reason: "D1228 (NEW-plot-4, design): rStats.js takes regrid \"identity\"; emmeans 2.0.4 does not (\"'arg' should be one of ...\")",
  },
  {
    fn: "emmip",
    when: (c) => {
      if (!has(c, "nesting") || c.r.error !== "invalid argument type") return false;
      // rStats.js's grid with the nesting has the estimates of the crossed cells (emmeans' own with the nesting)
      const { nesting: _, ...rest } = c.opts;
      const a = CALLS.emmip!.call(c.input, camelOptions(c.opts)) as Fields, b = CALLS.emmip!.call(c.input, camelOptions(rest)) as Fields;
      const key = (f: Fields): string => JSON.stringify(nums(f.yvar).map((v) => v.toPrecision(12)).sort());
      return key(a) === key(b);
    },
    reason: "D1515 (r-fails; was UNRESOLVED-plot-1): emmip stops (\"invalid argument type\") with any nesting argument, also on factors that are nested where emmeans detects it itself, while emmeans with the same nesting gives the estimates (experiments/w147/w3/13-emmip-nesting.R); rStats.js gives them (checked: on crossed factors those of the cells, as without nesting)",
  },
  {
    fn: "emmip", when: (c) => has(c, "counterfactuals") && model(c) === "lmer",
    reason: "D1229 (NEW-plot-5, r-fails): emmeans' counterfactuals of an lmer fit stop (\"argument \\\"options\\\" is missing, with no default\"); rStats.js gives them",
  },
  {
    fn: "emmip", when: (c) => typeof c.input.sopts?.["cov.keep"] !== "undefined",
    reason: "D1230 (NEW-plot-6, rStats.js lacks it): a covariate kept as a factor (cov.keep = \"x\") whose values each occur in one cell of A:B: emmeans detects that x is nested in A:B and averages over each cell's own values (the cell means of y for y ~ A * B + x), rStats.js averages over all values (experiments/check1351-p2c-plot-probe2.R: 3.1946 vs 3.1453 for every fit)",
  },
  {
    fn: "emmip", when: (c) => model(c) !== "clm" && invariant(c),
    reason: "D1109 (NEW-plot-7, r-inaccurate, as test/fuzz1351-emmeans-new.test.ts): a covariate near 1e±300 or of 1e8 plus small differences: R's fits lose it (values, NA standard errors, its optimisers' failures); rStats.js's plot data do not depend on the units of x",
  },
  {
    fn: "emmip",
    when: (c) => model(c) === "clm" && /^infinite or missing values in 'x'/.test(c.r.error ?? "") && axis(c, "scaleHuge") && jsResult(c) !== undefined,
    reason: "D1279 (r-fails; part of UNRESOLVED-plot-2 until 1.47.0): x near 1e300: R's clm itself stops (\"infinite or missing values in 'x'\" in its convergence check's eigen; experiments/w147/w3/47-clm-emmip-shrink.txt); rStats.js fits with the columns divided by powers of 2",
  },
  {
    fn: "emmip",
    when: (c) => {
      if (model(c) !== "clm" || !/^Argument eta must be a nonempty numeric vector/.test(c.r.error ?? "") || !has(c, "mode")) return false;
      // (rStats.js's fit has x aliased: a constant x, or x of 1e8 plus small differences or near 1e-300)
      const f = fitOf(c.input).fit as { coefficients: number[]; coefNames: string[] };
      return Number.isNaN(f.coefficients[f.coefNames.indexOf("x")] ?? 0) && jsResult(c) !== undefined;
    },
    reason: "D1554 (r-fails; part of UNRESOLVED-plot-2 until 1.47.0): an ordinal mode (prob, cum.prob, exc.prob, mean.class, linear.predictor) of a clm fit whose x is aliased (constant, or 1e8 plus small differences, or near 1e-300), at x values where the grid's rows are not estimable (at = 3, 7, cov.reduce range or a quantile): emmeans stops (\"Argument eta must be a nonempty numeric vector\"; without the mode or the x values it gives the grid: experiments/w147/w3/47-clm-emmip-shrink.txt); rStats.js gives the rows, NaN where not estimable",
  },
  // the clm cases of UNRESOLVED-plot-2 (1.47.0), sorted in 1.48.0 A1 (experiments/w148/a1/log.md; #71 agrees from then:
  // a sigma given with regrid kept for the summaries, D1560)
  {
    fn: "emmip",
    when: (c) => {
      if (model(c) !== "clm") return false;
      // (only the warnings differ: R's yvar and SE are rStats.js's, missing values in the same rows)
      const a = jsResult(c); const r = c.r.value as Record<string, unknown> | undefined;
      if (a === undefined || r === undefined) return false;
      const same = (f: string): boolean => { const x = nums(a[f]), y = nums(r[f]); return x.length === y.length && x.every((v, j) => (Number.isNaN(v) ? Number.isNaN(y[j]!) : Math.abs(v - y[j]!) <= 1e-6 * Math.max(1, Math.abs(y[j]!)))); };
      return same("yvar") && same("SE") && c.r.warnings.some((w) => /Hessian is numerically singular|Model failed to converge/.test(w));
    },
    reason: "D1561 (note): clm fits with an aliased x (a constant, 1e8 plus small differences, near 1e+-300): the fits' convergence messages (\"(1) Hessian is numerically singular ...\" with or without R's \"In addition: ...\" line, R's \"(-1) Model failed to converge ...\") follow each optimiser's path; the plot data are the same",
  },
  {
    fn: "emmip",
    when: (c) => model(c) === "clm" && has(c, "offset") && Number(c.opts.offset) !== 0 && (["prob", "cum.prob", "exc.prob", "mean.class"].includes(String(c.opts.mode)) || has(c, "regrid")),
    reason: "D1549 (r-bug, suspected): emmeans adds the offset after a regrid in the same call, on the new scale, and an ordinal probability mode (prob, cum.prob, exc.prob, mean.class) is such a regrid: R adds the offset to the probabilities (cum.prob 0.856 + 0.5 = 1.356 on experiments/w147/w3/46-clm-emmip-offset.txt; #145 prob 0.333 + 0.5), or with regrid sqrt as (sqrt(mu) + 0.5)^2 (#277: 7.6823 to 10.7039); rStats.js applies the offset to the linear predictor only (the probability modes without it)",
  },
  {
    fn: "emmip",
    when: (c) => {
      if (model(c) !== "clm") return false;
      // (rStats.js's fit has x aliased, and its rows at the grid's x are NaN where R gives values)
      const f = fitOf(c.input).fit as { coefficients: number[]; coefNames: string[] };
      const a = jsResult(c); const r = nums((c.r.value as Record<string, unknown> | undefined)?.yvar);
      return Number.isNaN(f.coefficients[f.coefNames.indexOf("x")] ?? 0) && a !== undefined && nums(a.yvar).some((v, j) => Number.isNaN(v) && Number.isFinite(r[j]!));
    },
    reason: "D0839's kind (design-choice): rows at x values of a clm fit whose x is aliased (constant, or 1e8 plus small differences) are not estimable in rStats.js (NaN), where R's emmeans gives values from its own alias (as D1554, where R stops instead)",
  },
  {
    fn: "emmip", when: (c) => model(c) === "clm",
    reason: "UNRESOLVED-plot-2 (narrowed in 1.48.0 A1; 3 R experiments, experiments/w147/w3/46-clm-emmip-offset.R, 47-clm-emmip-shrink.R, experiments/w148/a1/10-emm-regrid-sigma.R): #289 (latent, regrid logit, rescale: one value 2e-6 relative apart) and #294 (prob, offset 0, regrid probit, rescale: 1% apart), not separated",
  },
  // (UNRESOLVED-plot-3 until 1.47.0: its 8 cases sorted and settled by the five entries below and the separation
  // warning left out of the plot's warnings, case 20; experiments/w147/w3/log.md, batch 4)
  {
    fn: "emmip", when: offsetAfterRegrid,
    reason: "D1549 (r-bug, suspected), D1550: emmeans' offset argument with regrid in the same call: R regrids the grid's estimates without the offset and adds the offset on the new scale (#33 rate + 0.5, #264 e^2 times a probability of 1; experiments/w147/w3/38-emm-offset-regrid.R, where regrid() afterwards puts the offset on the link scale as rStats.js does); in #179 R also leaves out the nuisance factor B, which interacts with A (D1550, 39-emm-offset-cases.R). Checked: R's values are rStats.js's with offset 0 (and without the interacting nuisance factor), the offset added on the new scale",
  },
  {
    fn: "emmip",
    when: (c) => {
      if (model(c) !== "lmer") return false;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const f = fitOf(c.input).fit as any;
      return f.REML === true && f.nObs - f.fixef.length === 1;
    },
    reason: "D1551 (note), D0839: REML with one residual degree of freedom (#269: 7 rows, 6 fixed effects after x near 1e8 is dropped as aliased): the criterion profiled over sigma does not depend on theta (5.232278068816875 from theta 0 to 100, experiments/w147/w3/40-lmer-269-ridge.R), so theta and the fixed effects are arbitrary (R 1.93 with \"Hessian is numerically singular\", rStats.js 1); rStats.js's means at x's mean are not estimable (D0839, the aliased x) where R gives values; with offset and regrid D1549 on top",
  },
  {
    fn: "emmip",
    when: (c) => {
      if (model(c) !== "logit" || c.opts.type !== "response") return false;
      const link = jsResult({ ...c, opts: { ...c.opts, type: "link" } });
      const rse = nums((c.r.value as Record<string, unknown> | undefined)?.SE);
      // (to 1e-4: the link-scale standard errors at x of 1e8 plus small differences keep a few digits, D1110)
      return link !== undefined && rse.length > 0 && nums(link.SE).every((s, j) => Math.abs(rse[j]! - 2 ** -52 * s) <= 1e-4 * rse[j]!);
    },
    reason: "D0840: probabilities within 2.2e-16 of 1 (#153: a separated logit at x 1e8 from the data, D0104): R's binomial mu.eta is floored at 2.2e-16, so its standard errors on the response scale are 2.2e-16 times those on the link scale (checked), rStats.js's the exact derivative's (4.8e-311; checked to 1e-4, D1110's digits)",
  },
  {
    fn: "emmip",
    when: (c) => {
      if (model(c) !== "mlm") return false;
      try {
        fitOf(c.input);
        return false;
      } catch (e) {
        return /residuals have rank/.test((e as Error).message);
      }
    },
    reason: "D1111 (unsupported): emmip of a multivariate lm whose residuals are not of full rank (#204: rank 0, two responses): rStats.js's fit is manova's, which stops; R's lm(cbind()) gives the grid (NA there)",
  },
  {
    fn: "emmip",
    when: (c) => nums((c.r.value as Record<string, unknown> | undefined)?.SE).some((s) => !Number.isFinite(s)) && invariantAt(c),
    reason: "D1109's kind (r-inaccurate): a covariate near 1e-306 and the means at x = 3, 7 (#299: the linear predictor 3.4e306 in both): R's standard errors overflow to Inf (the slope's variance near 1e611); rStats.js's are finite, and the same with x and the at values times 2^k",
  },
];

describe("fuzz1351-plot-emmip: emmipData on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
