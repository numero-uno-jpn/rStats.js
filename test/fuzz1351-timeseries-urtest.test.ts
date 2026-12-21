// The tests of tseries and forecast on covering arrays of their options and the input axes (1.35.1 P2,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-timeseries-urtest.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-timeseries-urtest.json): adfTest, kpssTest, ppTest, poTest, jarqueBeraTest,
// runsTest, terasvirtaTest, whiteTest (R's seed set before white.test: rStats.js's seed), ndiffs, nsdiffs, ocsbTest and
// dmTest. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  adfTest, dmTest, jarqueBeraTest, kpssTest, ndiffs, nsdiffs, ocsbTest, poTest, ppTest, runsTest, terasvirtaTest, whiteTest,
  type TseriesTest,
} from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-urtest";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;

/** The fields of f's value and the warnings given through the handler while it runs (and any of its own). */
const warned = (f: () => Fields): Fields => {
  const warnings: string[] = [];
  const previous = setWarningHandler((w) => { warnings.push(...(Array.isArray(w) ? w : [String((w as { message?: string }).message ?? w)])); });
  try {
    const v = f();
    return { ...v, warnings: [...new Set([...((v.warnings as string[] | undefined) ?? []), ...warnings])] };
  } finally {
    setWarningHandler(previous);
  }
};
const test = (t: TseriesTest | { statistic: number; parameter?: number | number[]; pValue: number; warnings: string[] }): Fields => ({
  statistic: t.statistic, p: t.pValue, ...(t.parameter === undefined || (Array.isArray(t.parameter) && t.parameter.length === 0) ? {} : { parameter: t.parameter }), warnings: t.warnings,
});

const CALLS: Record<string, FuzzCall> = {
  "adf.test": { call: (i, o) => warned(() => test(adfTest(nums(i.x), o as Opts))) },
  "kpss.test": { call: (i, o) => warned(() => test(kpssTest(nums(i.x), o as Opts))) },
  "pp.test": { call: (i, o) => warned(() => test(ppTest(nums(i.x), o as Opts))) },
  "po.test": { call: (i, o) => warned(() => test(poTest(rows(i.x, nums(i.x).length / Number(i.ncol)), o as Opts))) },
  "jarque.bera.test": { call: (i) => warned(() => test(jarqueBeraTest(nums(i.x)))) },
  "runs.test": { call: (i, o) => warned(() => test(runsTest([i.x].flat().map((v: unknown) => (v === "NA" || v === null ? NaN : v)) as never, o as Opts))) },
  "terasvirta.test": { call: (i, o) => warned(() => test(terasvirtaTest(nums(i.x), o as Opts))) },
  "white.test": { call: (i, o) => warned(() => test(whiteTest(nums(i.x), { ...(o as Opts), seed: (o as Opts).seed ?? Number(i.rseed) }))) },
  ndiffs: { call: (i, o) => warned(() => ({ value: ndiffs(nums(i.x), o as Opts) })) },
  nsdiffs: { call: (i, o) => warned(() => ({ value: nsdiffs(nums(i.x), o as Opts) })) },
  "ocsb.test": { call: (i, o) => warned(() => { const t = ocsbTest(nums(i.x), o as Opts); return { statistic: t.statistic, critical: t.critical, warnings: t.warnings }; }) },
  "dm.test": {
    call: (i, o) => warned(() => test(dmTest(nums(i.e1), nums(i.e2), o as Opts))),
    // NEW-ts-13 (design): rStats.js's parameter is the t's degrees of freedom n - 1; forecast's dm.test returns c(h, power)
    options: { skip: ["parameter"] },
  },
};

// ---- the known differences ----
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const extreme = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny");
const observed = (c: FuzzCase): number[] => nums(c.input.x).filter((v) => !Number.isNaN(v));
const constant = (c: FuzzCase): boolean => { const x = observed(c); return x.every((v) => v === x[0]); };
const D0808 = "D0808: the tests do not depend on the scale of the series; near 1e±300 R's regressions overflow or underflow (NaN, \"NA/NaN/Inf in foreign function call\", negative KPSS statistics)";
const D0810 = "D0810: the tests do not depend on a common value; a series plus 1e8 with small differences: R's regressions lose digits (relative 1e-5 to 1e-3, \"Singularities in regression\", other decisions in ndiffs)";
const NEW_TS_10 = "D1254 (NEW-ts-10, design): a test on too few values for its regression (or without an observed value) is an error; R returns NaN, a value of an underdetermined fit, or 0 (ndiffs, nsdiffs)";
const KNOWN: KnownFuzz[] = [
  {
    fn: "kpss.test", when: (c) => constant(c),
    reason: "D1257 (NEW-ts-12, r-inaccurate): the KPSS test of a constant series is NaN (no variance about the level); R's statistic comes from the rounding residues of the fitted level (0.833 for three values of 1e8) or is NaN, with or without summary.lm's warning \"essentially perfect fit\"",
  },
  ...(["kpss.test", "adf.test", "terasvirta.test", "ndiffs", "nsdiffs"] as const).map((fn) => ({
    fn, when: (c: FuzzCase) => c.r.error === undefined && (has(c, "single") || has(c, "smallN") || observed(c).length === 0), reason: NEW_TS_10,
    // kpss.test on 2 or 3 values: R's statistic differs from run to run (cases 55 and 91: -2.8e-297 and -5.4e-7 in
    // experiments/, 0.0929 and 0.25 in the fixture of the 1.35.1 integration, which rStats.js's agree with)
    ...(fn === "kpss.test" ? { optional: true } : {}),
  })),
  ...(["ndiffs", "nsdiffs"] as const).map((fn) => ({
    fn, when: (c: FuzzCase) => c.r.warnings.some((w) => /encountered an error/.test(w)),
    reason: "D1258 (NEW-ts-15, design): ndiffs and nsdiffs stop the differencing silently where the test fails (a series too short for it); forecast warns with the test's own error (\"The chosen unit root test encountered an error ... From embed(): wrong embedding dimension\")",
  })),
  { fn: "runs.test", when: (c) => new Set([c.input.x].flat()).size < 2, reason: "D0996: runsTest of a series with one value is an error; R's runs.test of a factor with an unused second level returns NaN" },
  {
    fn: "po.test", when: (c) => c.r.value !== undefined && constant({ ...c, input: { x: rows(c.input.x, nums(c.input.x).length / Number(c.input.ncol)).map((r) => r[0]) } }),
    reason: "D1257 (NEW-ts-11, design): poTest of columns that fit exactly (a constant first column) is an error; R's value comes from residuals of rounding noise",
  },
  {
    fn: "dm.test", when: (c) => Number(c.opts.h) === 2 && nums(c.input.e1).filter((v) => !Number.isNaN(v)).length === 2,
    reason: "D1257 (NEW-ts-14, both, rounding): two differences with h = 2 (after the missing ones at the ends are dropped): the long-run variance is 0 up to rounding; R's is a tiny positive number (the statistic -1.02e8 for e1 = (NA, 0, 0)), rStats.js's exactly 0 (horizon 1 with forecast's warning, as R where its rounding is negative)",
  },
  // (UNRESOLVED-ts-2 of p2f settled in p2h: R's constancy is all.equal's, src/timeseries/stl.ts nearlyConstant; the series
  // without an observed value are NEW-ts-10 above)
  {
    fn: "nsdiffs", when: (c) => has(c, "scaleTiny") && !has(c, "scaleHuge"),
    reason: "D1243 (NEW-ts-27, r-inaccurate): R's nsdiffs takes a series whose first value is below 1.5e-8 in size as constant when its mean absolute difference from that value is below 1.5e-8 (all.equal compares absolutely there): 0 for any series near 1e-305, also at frequency 1; rStats.js compares relatively (the decision does not depend on the scale)",
  },
  // (after the specific ones: the generic causes of the scale and the common value)
  // (ocsb.test left both lists in 1.45.0: its differing cases there had maxlag -1, now an error as R's; LB16)
  ...(["adf.test", "kpss.test", "pp.test", "po.test", "jarque.bera.test", "terasvirta.test", "dm.test"] as const).map((fn) => ({ fn, when: (c: FuzzCase) => extreme(c), reason: D0808 })),
  ...(["pp.test", "jarque.bera.test", "dm.test"] as const).map((fn) => ({ fn, when: (c: FuzzCase) => has(c, "offset"), reason: D0810 })),
];

describe("fuzz1351-timeseries-urtest: the tests of tseries and forecast on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
