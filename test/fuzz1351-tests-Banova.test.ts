// car's Anova, summary of aov and model.matrix on covering arrays of their options and the input axes (1.35.1 P3, the
// tests area's group B, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Banova.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Banova.json; experiments/check1351-banova-log.md). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { lm } from "../src/models/lm.js";
import { Anova, aov, aovSummary, modelMatrix } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Banova";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const na = (v: number[]): (number | null)[] => v.map((t) => (Number.isNaN(t) ? null : t));
function dataOf(i: Any): Any {
  const d = i.data;
  const x = nums(d.x);
  return { y: na(nums(d.y)), A: [d.A].flat() as string[], B: [d.B].flat() as string[], x: na(x), z: na(x.map((t) => 2 * t)), id: [d.id].flat() as string[] };
}
const table = (t: Any): Any => ({ rowNames: t.rowNames, colNames: t.colNames, table: t.table.flat(), warnings: t.warnings ?? [] });

const CALLS: Record<string, FuzzCall> = {
  Anova: {
    call: (i, o) => {
      const d = dataOf(i);
      const vars = ["A", "B"].filter((v) => new RegExp(`\\b${v}\\b`).test(i.formula));
      const f = lm(i.formula, d, i.sum === true ? { contrasts: Object.fromEntries(vars.map((v) => [v, "contr.sum"])) } : {});
      const type = o.type === undefined ? undefined : ({ II: "II", III: "III", "2": 2, "3": 3 } as Any)[String([o.type].flat()[0])];
      const t = Anova(f, type === undefined ? {} : { type });
      return { ...table(t), warnings: [...new Set([...f.warnings.filter((w: string) => !/essentially perfect/.test(w)), ...t.warnings])] };
    },
    keepStrings: true,
  },
  "summary.aov": {
    call: (i) => {
      const s: Any = aovSummary(aov(i.formula, dataOf(i)) as Any);
      if (s.strata === undefined) return table(s);
      return { strata: s.strata.map((t: Any) => t.stratum), tables: s.strata.map(table), warnings: s.warnings };
    },
    keepStrings: true,
  },
  "model.matrix": {
    call: (i, o) => {
      const opts: Any = {};
      if ((o.contrastsArg ?? o["contrasts.arg"]) !== undefined) opts.contrasts = { A: "contr.sum" };
      if (o.levels !== undefined) opts.levels = { A: ["c", "b", "a"] };
      const m = modelMatrix(i.formula, dataOf(i), opts);
      return { x: m.x.flat(), colNames: m.colNames, assign: m.assign, rows: m.rows, warnings: m.warnings };
    },
    keepStrings: true,
  },
};

// ---- the checks of the known differences ----
const finite = (v: unknown): number[] => nums(v).filter((t) => !Number.isNaN(t));
const constant = (v: readonly number[]): boolean => v.length > 0 && v.every((t) => t === v[0]);
/** Whether the squares of the deviations of y leave the doubles (D0275) */
function squaresOut(v: readonly number[]): boolean {
  if (v.length < 2) return false;
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  if (!Number.isFinite(m)) return true;
  return v.some((t) => !Number.isFinite((t - m) ** 2) || (t !== m && (t - m) ** 2 < 2 ** -1022));
}
const y = (c: FuzzCase): number[] => finite(c.input.data.y);
/** rStats.js's residual sum of squares over the uncentred sum of squares of the response (NaN when lm fails) */
const rssRatio = (c: FuzzCase): number => {
  try {
    const f = lm(c.input.formula.replace(/ \+ Error\(.*\)$/, ""), dataOf(c.input));
    return f.rss / y(c).reduce((a, t) => a + t * t, 0);
  } catch {
    return NaN;
  }
};
/** An exact fit (rStats.js's residual sum of squares at rounding level, 1e-30 of the squares since 1.44.1, or y constant) */
const exact = (c: FuzzCase): boolean => constant(y(c)) || rssRatio(c) <= 1e-30;
const RSS0 = /residual sum of squares is 0 \(within rounding error\)/;
const thrown = (c: FuzzCase): string => {
  try {
    CALLS[c.fn]!.call(c.input, c.opts);
    return "";
  } catch (e) {
    return String(e);
  }
};
const KNOWN: KnownFuzz[] = [
  { fn: "Anova", when: (c) => RSS0.test(c.r.error ?? "") !== RSS0.test(thrown(c)), reason: "D0458: car's \"residual sum of squares is 0 (within rounding error)\" compares the residual sum of squares with sqrt(eps) in the units of the data; rStats.js with 1e-24 times the sum of squares of the response (check: one of the two gives that error)" },
  // (1.44.1, experiments/debug144-log.md F1: case 45, y = 1e8 + about 1e-5, F 0.5835334043953352 with y and with y - 1e8,
  // bit for bit; R 0.583584342974735)
  { fn: "Anova", when: (c) => !RSS0.test(c.r.error ?? "") && rssRatio(c) > 1e-30 && rssRatio(c) <= 1e-24, reason: "D0458 (1.44.1): residuals between 1e-15 and 1e-12 of the response's size are data, not rounding, for rStats.js since 1.44.1 (it took them for rounding before); R's QR loses the digits of such residuals of a response far from 0 (F off by 1e-4), rStats.js's values are those of the response moved to 0 (check: rss between 1e-30 and 1e-24 of the squares)" },
  ...["Anova", "summary.aov"].map((fn): KnownFuzz => ({ fn, when: (c) => squaresOut(y(c)), reason: "D0275: a response around 1e±150 and beyond: R's sums of squares overflow or underflow (Inf, 0, NaN F values); rStats.js scales (check: the squares of y's deviations leave the doubles)" })),
  { fn: "summary.aov", when: exact, reason: "D0975: an exact fit (a constant response, or a residual sum of squares at rounding level): rStats.js takes the residue as 0 (F Infinity or NaN), R's F comes from the residue, and whether summary.aov warns depends on it (check: rStats.js's rss at rounding level or y constant)" },
];

describe("fuzz1351-tests-Banova: analysis of variance tables and model matrices on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
