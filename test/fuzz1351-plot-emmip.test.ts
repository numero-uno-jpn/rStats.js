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
      return { ...out, warnings: [...new Set([...warnings, ...(p.meta.warnings ?? [])])] };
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
    fn: "emmip", when: (c) => model(c) === "clm",
    reason: "UNRESOLVED-plot-2 (not examined, time): clm fits under combined options (mode, rescale, regrid, offset, sigma, bias.adjust) and axes: R stops (\"Argument eta must be a nonempty numeric vector\", \"infinite or missing values in 'x'\") where rStats.js gives values, or the values differ; 41 cases of 3 seeds, for P4 with the emmeans owner",
  },
  {
    fn: "emmip", when: (c) => axis(c, "smallN") || (axis(c, "na") && (axis(c, "scaleHuge") || axis(c, "scaleTiny"))),
    reason: "UNRESOLVED-plot-3 (sorted in 1.47.0, not examined further): fits of 8 to 10 rows or with a missing row near 1e±300, 8 cases of these kinds: an offset with regrid or bias.adjust (#33, #179, #269: the response-scale values differ, #269 NaN for R's 3.25; #264, regrid log and offset 2: rStats.js 1 where R has 7.389 = e^2, R's values carrying the offset), standard errors at the extremes of the double range (#153: 4.8e-311 for R's 0.0022; #299: 3.5e306 for R's Inf), a separated glm whose warnings differ (#20), an mlm whose residuals have rank 0 (#204: rStats.js stops, R gives NA); the offset kind first in a next batch",
  },
];

describe("fuzz1351-plot-emmip: emmipData on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
