// afex's aov_ez on covering arrays of its options and the input axes (1.35.1 P3, the tests area's group B,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Baovez.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Baovez.json; experiments/check1351-baovez-log.md). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { aovEz } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Baovez";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const strs = (v: unknown): string[] => (v === undefined ? [] : ([v].flat() as string[]));
/** A table as fields "<name>.rowNames", "<name>.colNames", "<name>.table" (the table by row) */
const tab = (name: string, t: { rowNames: string[]; colNames: string[]; table: number[][] }): Any => ({
  [`${name}.rowNames`]: t.rowNames, [`${name}.colNames`]: t.colNames, [`${name}.table`]: t.table.flat(),
});

const CALLS: Record<string, FuzzCall> = {
  aov_ez: {
    call: (i, o) => {
      const d = i.data;
      const data = { id: strs(d.id), G: strs(d.G), W: strs(d.W), V: strs(d.V), y: nums(d.y) };
      const opts: Any = { id: "id", dv: "y" };
      if (i.between !== undefined) opts.between = strs(i.between);
      if (i.within !== undefined) opts.within = strs(i.within);
      if (o.type !== undefined) opts.type = nums(o.type)[0];
      if (o.correction !== undefined) opts.correction = [o.correction].flat()[0];
      if (o.es !== undefined) opts.es = strs(o.es);
      if (o.observed !== undefined) opts.observed = strs(o.observed);
      const r = aovEz(data, opts);
      return { ...tab("anova", r.anova), ...(r.corrections === undefined ? {} : tab("corrections", r.corrections)), warnings: r.warnings };
    },
    // (R's tables flattened as the call's fields)
    // afex's warning of the removed subjects prints their rows after "Below the first few rows ..." (a data frame as R
    // prints it); rStats.js's message stops before (NEW-Baovez-1): R's is cut there
    prepareR: (c) => {
      const v = c.r.value as Any;
      const warnings = c.r.warnings.map((w) => w.replace(/\nBelow the first few rows[\s\S]*$/, ""));
      if (v === undefined) return { ...c.r, warnings };
      const flat: Any = {};
      for (const [k, t] of Object.entries(v as Record<string, Any>)) for (const f of ["rowNames", "colNames", "table"]) flat[`${k}.${f}`] = t[f];
      return { ...c.r, value: flat, warnings };
    },
    keepStrings: true,
  },
};

// ---- the checks of the known differences ----
const thrown = (c: FuzzCase): string => {
  try {
    CALLS[c.fn]!.call(c.input, c.opts);
    return "";
  } catch (e) {
    return String(e);
  }
};
const mineWarnings = (c: FuzzCase): string[] => {
  try {
    return (CALLS[c.fn]!.call(c.input, c.opts) as Any).warnings as string[];
  } catch {
    return [];
  }
};
/** The response far from 1: beyond 1e6 (offset, scaleHuge) or every value below 1e-3 (pow2, scaleTiny) */
const farFromOne = (c: FuzzCase): boolean => {
  const y = nums(c.input.data.y).filter(Number.isFinite);
  return y.some((v) => Math.abs(v) > 1e6) || y.every((v) => Math.abs(v) < 1e-3);
};
const KNOWN: KnownFuzz[] = [
  {
    fn: "aov_ez",
    when: (c) => mineWarnings(c).some((w) => /The error SSP matrix of .* is 0/.test(w)),
    reason: "D0457 (design): an error SSP matrix of 0 (a constant response, or one whose within-subject differences are 0): rStats.js gives no sphericity corrections, with its warning, and its F of 0 / 0 is NaN; car's corrections and F are those of the rounding residue (F 0, p 1, or eps 1) (check: rStats.js's warning)",
  },
  {
    fn: "aov_ez",
    when: farFromOne,
    reason: "D1304 (NEW-Baovez-2, R's failure, D0733's kind): a response far from 1: car and afex fail (\"infinite or missing values in 'x'\" near 1e300, \"residual sum of squares is 0\") or judge with absolute tolerances (pow2's 2^-20, an exact scaling, gives R's uncorrected df 2 for rStats.js's GG-corrected 1.53, scaleTiny NaN F); rStats.js's results are those of the response rescaled, and its own check of a zero residual is relative (check: the response beyond 1e6 or below 1e-3)",
  },
];

describe("fuzz1351-tests-Baovez: afex's aov_ez on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
