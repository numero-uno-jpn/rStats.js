// mauchlyTest on covering arrays of its options and the input axes (1.35.1 P3n, the tests area's group A,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-htestAmisc.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-htestAmisc.json). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { mauchlyTest, pchisq } from "../src/index.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-htestAmisc";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const CALLS: Record<string, FuzzCall> = {
  "mauchly.test": {
    call: (i, o) => {
      const opts: Any = {};
      if (o.group !== undefined) opts.group = [o.group].flat();
      if (o.idata !== undefined) opts.idata = { index: nums((o.idata as Any).index), f: [(o.idata as Any).f].flat() };
      if (o.M !== undefined) opts.M = o.M;
      if (o.X !== undefined) opts.X = o.X;
      const t = mauchlyTest((i.y as unknown[]).map((r) => nums(r)), opts);
      return { statistic: t.statistic, p: t.pValue, warnings: t.warnings };
    },
    keepStrings: true,
  },
};

const ax = (c: FuzzCase, a: string): boolean => (c.axes ?? []).includes(a);
/** Complete rows less the groups among them below the number of measures */
const tooFewResidual = (c: FuzzCase): boolean => {
  const y = (c.input.y as unknown[]).map((r) => nums(r));
  const g = c.opts.group === undefined ? undefined : ([c.opts.group].flat() as string[]);
  const keep = y.flatMap((r, i) => (r.some(Number.isNaN) ? [] : [i]));
  const groups = g === undefined ? 1 : new Set(keep.map((i) => g[i])).size;
  return keep.length - groups < y[0]!.length;
};
/** Mauchly's expansion: p the dimension tested, n the degrees of freedom, third what the third term multiplies by 3 */
const expansion = (W: number, p: number, n: number, third: number): number => {
  const rho = 1 - (2 * p * p + p + 2) / (6 * p * n);
  const w2 = ((p + 2) * (p - 1) * (p - 2) * (2 * p ** 3 + 6 * p * p + 3 * third + 2)) / (288 * (n * p * rho) ** 2);
  const up = (df: number): number => pchisq(-n * rho * Math.log(W), df, { lowerTail: false }) as number;
  const f = (p * (p + 1)) / 2 - 1;
  return up(f) + w2 * (up(f + 4) - up(f));
};
/** Without idata and groups, X = ~1: R's p is the expansion with the measurements, ours with the dimension tested */
const thirdTerm = (c: FuzzCase): boolean => {
  if (c.opts.X !== "~1" || c.opts.M !== undefined || c.opts.group !== undefined || tooFewResidual(c)) return false;
  const y = (c.input.y as unknown[]).map((r) => nums(r));
  const k = y[0]!.length;
  const n = y.filter((r) => !r.some(Number.isNaN)).length - 1;
  const r = c.r.value as Any;
  const [W] = nums(r?.statistic);
  const [pR] = nums(r?.p);
  if (k < 4 || !(W! > 0)) return false;
  const ours = mauchlyTest(y, { X: "~1" }).pValue;
  return Math.abs(expansion(W!, k - 1, n, k) / pR! - 1) < 1e-9 && Math.abs(expansion(W!, k - 1, n, k - 1) / ours - 1) < 1e-9;
};
const KNOWN: KnownFuzz[] = [
  { fn: "mauchly.test", when: thirdTerm, reason: "R has 3 times the number of measurements in the third term of the expansion, where the dimension tested belongs; the reference is made with it (experiments/fix1492/CG9)" },
  { fn: "mauchly.test", when: tooFewResidual, reason: "D0482: fewer residual degrees of freedom than measures (one subject, a few subjects in groups, rows dropped for a missing value) is an error in rStats.js; R returns NaN, or a W of rounding (6.9e-65 with p 1) for its singular matrix" },
  { fn: "mauchly.test", when: (c) => [(c.r.value as Any)?.statistic].flat()[0] === "NaN" && new Set(nums(c.input.y).filter((v) => !Number.isNaN(v))).size === 1, reason: "D0979: constant data (the residual matrix 0) have no test: rStats.js stops, R returns NaN" },
  { fn: "mauchly.test", when: (c) => ax(c, "scaleHuge") || ax(c, "scaleTiny"), reason: "D0275's kind (mauchly.test not yet named there): data near 1e+-300: R's crossproducts overflow or underflow (W and p NaN, or W of rounding); rStats.js scales by powers of 2" },
];

describe("fuzz1351-tests-htestAmisc: mauchlyTest on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
