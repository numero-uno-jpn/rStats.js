// The rest of the tests area's group A on covering arrays of their options and the input axes (1.35.1 P3s,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-htestA2.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-htestA2.json): polycor's polychor and polyserial, lawstat's
// brunner.munzel.test, coin's lbl_test, car's leveneTest, BSDA's z.test and epitools' oddsratio (the score method:
// epiR's epi.2by2). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { brunnerMunzelTest, lblTest, leveneTest, oddsRatio, polychor, polyserial, zTest } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-htestA2";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const mat = (v: unknown): number[][] => (v as unknown[]).map((r) => nums(r));
const polycorFields = (t: Any): Record<string, unknown> => ({
  rho: t.rho,
  ...(t.var === undefined ? {} : { var: t.var.flat(), chisq: t.chisq, df: t.df, n: t.n }),
  ...(t.rowCuts === undefined ? {} : { rowCuts: t.rowCuts, colCuts: t.colCuts }),
  ...(t.cuts === undefined ? {} : { cuts: t.cuts }),
  warnings: t.warnings,
});
const htest = (t: Any): Record<string, unknown> => ({
  statistic: t.statistic,
  p: t.pValue,
  ...(t.parameter === undefined ? {} : { parameter: t.parameter }),
  ...(t.confInt === undefined ? {} : { conf: t.confInt }),
  ...(t.estimate === undefined ? {} : { estimate: t.estimate }),
  warnings: t.warnings,
});

const CALLS: Record<string, FuzzCall> = {
  polychor: {
    call: (i, o) => polycorFields(i.table !== undefined ? polychor(mat(i.table), o as Any) : polychor(nums(i.x), nums(i.y), o as Any)),
  },
  polyserial: { call: (i, o) => polycorFields(polyserial(nums(i.x), nums(i.y), o as Any)) },
  "brunner.munzel.test": { call: (i, o) => htest(brunnerMunzelTest(nums(i.x), nums(i.y), o as Any)) },
  lbl_test: {
    call: (i, o) => {
      const opts: Any = { ...o };
      if (o.rowScores !== undefined) opts.rowScores = nums(o.rowScores);
      if (o.colScores !== undefined) opts.colScores = nums(o.colScores);
      const t = lblTest(mat(i.table), opts);
      return { statistic: t.statistic, p: t.pValue, warnings: t.warnings };
    },
    keepStrings: true,
  },
  leveneTest: {
    call: (i, o) => {
      const t = leveneTest(nums(i.y), [i.g].flat() as string[], o as Any);
      return { df: [t.table[0]![0], t.table[1]![0]], F: t.table[0]![1], p: t.table[0]![2], warnings: t.warnings };
    },
    keepStrings: true,
  },
  "z.test": { call: (i, o) => htest(i.y === undefined ? zTest(nums(i.x), o as Any) : zTest(nums(i.x), nums(i.y), o as Any)), keepStrings: true },
  oddsratio: {
    call: (i, o) => {
      const t = oddsRatio(mat(i.table), o as Any);
      const base = { estimate: t.estimate, lower: t.confInt[0], upper: t.confInt[1] };
      return o.method === "score" ? { ...base, warnings: t.warnings } : { ...base, midp: t.pValue.midp, fisher: t.pValue.fisher, chiSquare: t.pValue.chiSquare, warnings: t.warnings };
    },
    keepStrings: true,
    // the score method is epiR's epi.2by2, which does not give epitools' warnings (rStats.js's come with its chi-square
    // p-value, compared with epitools for the other methods)
    options: (c) => (c.opts.method === "score" ? { warnings: false } : {}),
  },
};

const ax = (c: FuzzCase, a: string): boolean => (c.axes ?? []).includes(a);
const scaled = (c: FuzzCase): boolean => ax(c, "scaleHuge") || ax(c, "scaleTiny");
const finite = (v: unknown): number[] => nums(v).filter((x) => !Number.isNaN(x));
const rv = (c: FuzzCase): Any => c.r.value ?? {};
/** The fields of rStats.js's value that differ from R's (relative 1e-6), the call made again */
function differing(c: FuzzCase): string[] {
  let js: Any;
  try {
    js = CALLS[c.fn]!.call(c.input, Object.fromEntries(Object.entries(c.opts).map(([k, v]) => [k.replace(/\.(\w)/g, (_, a: string) => a.toUpperCase()), v])));
  } catch {
    return ["(throws)"];
  }
  return Object.entries(rv(c)).filter(([f, e]) => {
    const a = [js[f]].flat(Infinity) as number[];
    const r = nums(e);
    return a.length !== r.length || r.some((x, i) => (Number.isNaN(x) ? !Number.isNaN(a[i]!) : a[i] !== x && !(Math.abs(a[i]! - x) <= 1e-6 * Math.max(1, Math.abs(x)))));
  }).map(([f]) => f);
}
const only = (c: FuzzCase, fields: readonly string[]): boolean => {
  const d = differing(c);
  return d.length > 0 && d.every((f) => fields.includes(f));
};
const table = (c: FuzzCase): number[][] => mat(c.input.table);
const zeroCell = (c: FuzzCase): boolean => table(c).flat().includes(0);
/** Weighted variance of the scores of the rows (or columns) with observations is 0: one such row (column) */
const scoresFixed = (c: FuzzCase): boolean => {
  const t = table(c);
  const rowsUsed = t.filter((r) => r.some((v) => v > 0)).length;
  const colsUsed = t[0]!.filter((_, j) => t.some((r) => r[j]! > 0)).length;
  return rowsUsed < 2 || colsUsed < 2;
};

const KNOWN: KnownFuzz[] = [
  // ---- polychor, polyserial (polycor) ----
  { fn: "polychor", when: (c) => (c.opts.ML === true || c.opts["std.err"] === true) && c.r.error === undefined && only(c, ["rho", "var", "chisq", "rowCuts", "colCuts"]), reason: "D0133: polycor's ML (optim) and std.err (BFGS, a Hessian by finite differences) stop short of the maximum: #25 (2 x 2, where ML is the two-step estimate) R -0.4227598 with a negative log-likelihood 1.4e-9 above that of rStats.js's -0.4227527, which a maximisation written in R finds (experiments/check1351-p3s-polychorml1.txt)" },
  { fn: "polychor", when: (c) => c.opts.ML === undefined && c.opts["std.err"] === undefined && Math.abs(nums(rv(c).rho)[0]!) > 0.95 && only(c, ["rho"]), reason: "D1318 (NEW-htestA2-5): the two-step estimate near +-1 (a table with an almost empty row or column): the likelihood in rho is flat to 1e-13 relative over [0.9688, 0.9754] (953) and [-0.9947, -0.9914] (952), and polycor's optimize and rStats.js stop at different points of it; at 950 polycor's point is 3.6e-6 below the maximum (with \"NaNs produced\"), rStats.js's at it (experiments/check1351-p3s-polychor2s1.txt)" },
  { fn: "polyserial", when: (c) => /missing value where TRUE\/FALSE/.test(c.r.error ?? "") && new Set(nums(c.input.x).filter((v, i) => !Number.isNaN(v) && !Number.isNaN(nums(c.input.y)[i]!))).size === 1, reason: "D1318 (NEW-htestA2-3): constant x: polycor stops (\"missing value where TRUE/FALSE needed\"); rStats.js returns rho NaN" },
  { fn: "polyserial", when: (c) => ax(c, "scaleHuge") || (ax(c, "scaleTiny") && c.r.error !== undefined), reason: "D0296: x around 1e300: polycor's sums of squares of x overflow (rho, var and chisq off or NaN); around 1e-300 they underflow (\"function cannot be evaluated at initial parameters\"); rStats.js scales x by a power of 2" },
  { fn: "polyserial", when: (c) => /exactly singular/.test(c.r.error ?? "") && Math.abs(polyserial(nums(c.input.x), nums(c.input.y), { ML: c.opts.ML as boolean, stdErr: true }).rho) === 0.9999, reason: "D1318 (NEW-htestA2-4): ML with std.err where the correlation stops at polycor's bound 0.9999 (3 values): polycor's finite-difference Hessian is singular and it stops (\"Lapack routine dgesv: system is exactly singular\"); rStats.js returns rho 0.9999 with its warnings and var NaN" },
  { fn: "polyserial", when: (c) => (c.opts.ML === true || c.opts["std.err"] === true) && c.r.error === undefined && only(c, ["rho", "var", "chisq", "cuts"]), reason: "D0133: polycor's ML and std.err stop short of the maximum (see polychor)" },
  // ---- brunner.munzel.test (lawstat) ----
  { fn: "brunner.munzel.test", when: (c) => finite(c.input.x).length < 2 || finite(c.input.y).length < 2, reason: "D0436: a sample of one value (after NA are dropped) throws \"not enough observations\"; lawstat returns NaN" },
  // ---- lbl_test (coin) ----
  { fn: "lbl_test", when: scoresFixed, reason: "D0493: scores that do not vary over the observations (one row or column with counts): rStats.js throws, coin returns NaN, or -Inf with \"The conditional covariance matrix has zero diagonal elements\"" },
  // ---- leveneTest (car) ----
  { fn: "leveneTest", when: scaled, reason: "D0275: data around 1e+-300: car's squared deviations overflow or underflow (F and p NaN); rStats.js scales by powers of 2" },
  // ---- z.test (BSDA) ----
  { fn: "z.test", when: (c) => [c.opts["sigma.x"], c.opts["sigma.y"]].some((s) => s !== undefined && !(Number(s) > 0)), reason: "D0401: a known standard deviation <= 0 is an error; BSDA returns a value (a reversed interval)" },
  { fn: "z.test", when: (c) => c.opts.alternative !== undefined && c.opts.alternative !== "two.sided" && only(c, ["conf"]) && nums(rv(c).conf).some(Number.isNaN), reason: "D1319 (NEW-htestA2-1): BSDA reports NA for the open end of a one-sided interval; rStats.js -Inf or Inf (its TSDoc)" },
  { fn: "z.test", when: scaled, reason: "D0275: data around 1e+-300 (BSDA's z.test is named there)" },
  // ---- oddsratio (epitools; score: epiR) ----
  { fn: "oddsratio", when: (c) => c.opts.method === "score" && c.r.error !== undefined && zeroCell(c), reason: "D1320 (NEW-htestA2-2): epiR's epi.2by2 stops on a table with an empty row or column (\"missing value where TRUE/FALSE needed\", \"f() values at end points not of opposite sign\") or [[0, 150], [1, 1]] (\"object 'ceval.p' not found\"); rStats.js gives the estimate NaN and [0, Inf] (0 and its upper limit for the zero cell)" },
  { fn: "oddsratio", when: (c) => c.opts.method === "score" && c.r.error === undefined && only(c, ["lower", "upper"]), reason: "D0068: epiR's score interval steps 0.1% from 1.1 times the estimate" },
  { fn: "oddsratio", when: (c) => (c.opts.method === undefined || c.opts.method === "midp") && /f\(\) values at end points/.test(c.r.error ?? ""), reason: "D0158: epitools' mid-p uniroot on [0, 1000] stops with a zero cell or an odds ratio beyond 1000" },
  { fn: "oddsratio", when: (c) => (c.opts.method === undefined || c.opts.method === "midp") && c.r.error === undefined && only(c, ["estimate", "lower", "upper"]), reason: "D0066: epitools' mid-p estimate and limits by uniroot with the tolerance 1.22e-4 (the p-values agree)" },
  { fn: "oddsratio", when: (c) => c.opts.method === "fisher" && c.r.error === undefined && only(c, ["estimate", "lower", "upper"]), reason: "D0061: fisher.test's conditional MLE and limits by uniroot with the absolute tolerance eps^0.25 (the p-values agree)" },
];

describe("fuzz1351-tests-htestA2: the rest of group A on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
