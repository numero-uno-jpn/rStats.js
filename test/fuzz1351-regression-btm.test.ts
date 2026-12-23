// btm (BradleyTerry2's BTm) with btAbilities, qvcalc and worstErrors of each fit, and countsToBinomial, on covering
// arrays of their options and the input axes (1.35.1 P3s, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-btm.R,
// the arrays briefs/check-1.35.1/arrays/fuzz1351-regression-btm.json). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { btAbilities, btm, countsToBinomial, qvcalc, worstErrors } from "../src/models/bradleyterry.js";
import { checkFuzz, nums, onceEach, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-btm";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const strs = (v: unknown): string[] => [v].flat() as string[];

/** The contests and options of a case as btm takes them */
function fit(i: Any, o: Any): ReturnType<typeof btm> {
  const d: Any = { player1: strs(i.player1), player2: strs(i.player2) };
  for (const k of ["win1", "win2", "result", "home1", "home2"]) if (i[k] !== undefined) d[k] = nums(i[k]);
  const op: Any = {};
  if (o.outcome !== undefined) op.outcome = Array.isArray(o.outcome) ? o.outcome : o.outcome;
  for (const k of ["player1", "player2", "formula", "refcat", "link"]) if (o[k] !== undefined) op[k] = o[k];
  if (o.levels !== undefined) op.levels = strs(o.levels);
  if (o.predictors !== undefined) op.predictors = { x: nums(o.predictors.x) };
  if (o.contestCovariates !== undefined) op.contestCovariates = { home: strs(o.contestCovariates.home) };
  return btm(d, op);
}
const fits = new WeakMap<object, ReturnType<typeof btm>>();
const fitOf = (i: Any, o: Any): ReturnType<typeof btm> => {
  let f = fits.get(i);
  if (f === undefined) {
    f = fit(i, o);
    fits.set(i, f);
  }
  return f;
};

const CALLS: Record<string, FuzzCall> = onceEach({
  BTm: {
    call: (i, o) => {
      const f = fitOf(i, o);
      if (f.sigma !== null) return { coefficients: f.coefficients, sigma: f.sigma, fitted: f.fittedValues, warnings: f.warnings };
      return { coefficients: f.coefficients, se: f.stdError, deviance: f.deviance, nullDeviance: f.nullDeviance, aic: f.aic, dfResidual: f.dfResidual, fitted: f.fittedValues, warnings: f.warnings };
    },
    keepStrings: true,
  },
  BTabilities: {
    call: (i, o) => {
      const a = btAbilities(fitOf(i, o));
      return { ability: a.ability, se: a.se, vcov: a.vcov.flat(), warnings: a.warnings };
    },
    keepStrings: true,
    // the fit's warnings are compared with BTm's
    options: { warnings: false },
  },
  qvcalc: {
    call: (i, o) => {
      const q = qvcalc(btAbilities(fitOf(i, o)));
      return { estimate: q.estimate, se: q.se, quasiSE: q.quasiSE, quasiVar: q.quasiVar, relerrs: q.relerrs, warnings: q.warnings };
    },
    keepStrings: true,
    options: { warnings: false },
  },
  worstErrors: {
    call: (i, o) => ({ worst: worstErrors(qvcalc(btAbilities(fitOf(i, o)))), warnings: [] }),
    keepStrings: true,
    options: { warnings: false },
  },
  countsToBinomial: {
    call: (i) => {
      const r = countsToBinomial((i.table as unknown[]).map((r) => nums(r)), strs(i.levels));
      return { player1: r.player1, player2: r.player2, win1: r.win1, win2: r.win2, warnings: [] };
    },
    keepStrings: true,
  },
});

const ax = (c: FuzzCase, a: string): boolean => (c.axes ?? []).includes(a);
const fitWarns = (c: FuzzCase, re: RegExp): boolean => {
  try {
    return fitOf(c.input, c.opts).warnings.some((w) => re.test(w));
  } catch {
    return false;
  }
};
const separated = (c: FuzzCase): boolean => fitWarns(c, /data may be separated/);
/** Both fits stopped at the iteration limit ("algorithm did not converge" in R's warnings and rStats.js's) */
const bothStopped = (c: FuzzCase): boolean => fitWarns(c, /algorithm did not converge/) && (c.fn !== "BTm" || (c.r.warnings ?? []).some((w) => /did not converge/.test(w)));
const saturated = (c: FuzzCase): boolean => fitWarns(c, /Player ability saturated/);
const random = (c: FuzzCase): boolean => /\(1 \| \.\.\)/.test(String(c.opts.formula ?? ""));
/** A contest without a win on either side (or with a missing count) */
const noOutcome = (c: FuzzCase): boolean => {
  const data = c.input as Any;
  if (data.result !== undefined) return nums(data.result).some(Number.isNaN);
  const w1 = nums(data.win1), w2 = nums(data.win2);
  return w1.some((w, i) => !(w + w2[i]! > 0));
};
/** The largest difference of the numbers of the fields from R's: relative, or absolute for the fields `abs` */
const relDiff = (c: FuzzCase, fields: readonly string[], abs: readonly string[] = []): number => {
  const js = CALLS[c.fn]!.call(c.input, c.opts) as Any;
  let m = 0;
  for (const f of [...fields, ...abs]) {
    const r = nums((c.r.value as Any)?.[f]), a = [js[f]].flat() as number[];
    r.forEach((x, i) => { m = Math.max(m, Math.abs(a[i]! - x) / (abs.includes(f) ? 1 : Math.max(Math.abs(x), 1e-300))); });
  }
  return m;
};
const KNOWN: KnownFuzz[] = [
  { fn: "BTm", when: (c) => random(c) && c.r.error !== undefined && noOutcome(c), reason: "D-new (fix1492 D2, C2 cat F7): random player effects with a contest that has no outcome: BTm stops on the missing outcome; rStats.js leaves the contest out, as its fit without random effects does" },
  // ---- covariates that saturate the abilities (players of the contests at most the covariates + 1) ----
  ...["BTm", "BTabilities", "qvcalc"].map((fn): KnownFuzz => ({ fn, when: (c) => saturated(c) && random(c), reason: "D1193 (NEW-btm-1): random player effects where the covariates saturate the abilities: BTm reports sigma 0.1 (its value without a fit; rStats.js NaN, the glm's fit), BTabilities' variances with that sigma, and fails where x is far from 1 (\"the leading minor of order 1 is not positive\") or in qvcalc (\"no valid set of coefficients has been found\"); experiments/check1351-p3s-btmsat1.txt" })),
  // ---- separation (D0104): rStats.js warns, both stop where the iterations stop ----
  ...["BTm", "BTabilities", "qvcalc", "worstErrors"].map((fn): KnownFuzz => ({ fn, when: separated, reason: "D0104: separated contests (one player always winning, one contest): no finite estimates; rStats.js warns (\"the data may be separated\"), BTm does not, the coefficients and variances are where each one's iterations stopped (BTabilities' variances 0 in R, NaN in rStats.js; R's BTabilities fails on its variances, \"the leading minor of order 1 is not positive\")" })),
  ...["BTm", "BTabilities"].map((fn): KnownFuzz => ({ fn, when: (c) => c.r.error === undefined && bothStopped(c), reason: "D0104's kind: separated contests where both fits stop at the iteration limit (\"algorithm did not converge\" in both): the coefficients are where the iterations stopped (2 contests with home and cauchit: 7.7e-5 and R's -1.2e-4 beside a home effect of 4.6e7)" })),
  { fn: "BTm", when: (c) => ax(c, "scaleTiny") && nums((c.r.value as Any)?.se).some((v) => v === Infinity), reason: "D1194 (NEW-btm-3): x around 1e-292: the variance of x's coefficient, about 1 / x^2, overflows in R (se Inf); rStats.js's is finite" },
  { fn: "BTabilities", when: (c) => (ax(c, "scaleHuge") || ax(c, "scaleTiny")) && /leading minor/.test(c.r.error ?? ""), reason: "D1194 (NEW-btm-3): x around 1e+-300: the variances of the abilities, x^2 times the variance of x's coefficient, underflow or overflow in R and its BTabilities stops (\"the leading minor of order 1 is not positive\"); rStats.js's are finite" },
  { fn: "qvcalc", when: (c) => /no valid set of coefficients/.test(c.r.error ?? "") && /x\[\.\.\]/.test(String(c.opts.formula)), reason: "D1195 (NEW-btm-5): the abilities of one covariate (their covariance of rank 1): qvcalc stops (\"no valid set of coefficients has been found: please supply starting values\"); rStats.js returns its least squares fit" },
  { fn: "countsToBinomial", when: (c) => strs(c.input.levels).length === 1, reason: "D1196 (NEW-btm-2): a table of one player: BradleyTerry2 stops (\"r > n and repeats.allowed=FALSE\"); rStats.js returns no pairs" },
  // ---- qvcalc ----
  { fn: "qvcalc", when: (c) => ax(c, "offset") && /not all contrasts have positive variance/.test(c.r.error ?? ""), reason: "D1194's kind (NEW-btm-3): x around 1e8 with differences about 1: the variances of the contrasts, V_ii + V_jj - 2 V_ij with V_ii about 1e16 var(beta), cancel; qvcalc stops where one is not positive; rStats.js's values are those of the same cancellation (not checked further)" },
  { fn: "BTabilities", when: (c) => c.opts.levels !== undefined && strs(c.opts.levels).some((l) => !strs(c.input.player1).includes(l) && !strs(c.input.player2).includes(l)), reason: "D1197 (NEW-btm-6): levels given with players that have no contest: their abilities are not estimable (BTm's coefficients NA); BTabilities gives them variance 0, rStats.js NaN" },
  { fn: "qvcalc", when: (c) => c.r.error === undefined && relDiff(c, ["quasiSE", "quasiVar"], ["relerrs"]) < 1e-4, reason: "D0786: qvcalc's optimiser stops short of the least squares solution (to 1.5e-6 relative in the quasi standard errors here)" },
  { fn: "worstErrors", when: (c) => c.r.error === undefined && relDiff(c, ["worst"]) < 1e-4, reason: "D0786: the worst errors of qvcalc's quasi variances, short of the solution" },
];

describe("fuzz1351-regression-btm: btm and its companions on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
