// Autocorrelation, the Box test and the ARMA tools on covering arrays of their options and the input axes (1.35.1 P2,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-timeseries-acf.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-timeseries-acf.json): acf, pacf, ccf, boxTest (Box.test), armaAcf (ARMAacf),
// armaToMa (ARMAtoMA) and acf2Ar (acf2AR). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { acf, acf2Ar, armaAcf, armaToMa, boxTest, ccf, pacf } from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-acf";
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

const acfFields = (r: { acf: number[]; lag: number[]; nUsed: number; warnings: string[] }) => ({ acf: r.acf, lag: r.lag, "n.used": r.nUsed, warnings: r.warnings });

const CALLS: Record<string, FuzzCall> = {
  acf: { call: (i, o) => warned(() => acfFields(acf(nums(i.x), o as Opts))) },
  pacf: { call: (i, o) => warned(() => acfFields(pacf(nums(i.x), o as Opts))) },
  ccf: { call: (i, o) => warned(() => acfFields(ccf(nums(i.x), nums(i.y), o as Opts))) },
  "Box.test": {
    call: (i, o) => warned(() => {
      const t = boxTest(nums(i.x), o as Opts);
      return { statistic: t.statistic, p: t.pValue, parameter: t.parameter, warnings: t.warnings };
    }),
  },
  ARMAacf: { call: (i, o) => warned(() => ({ value: armaAcf(nums(i.ar), nums(i.ma), o as Opts) })) },
  ARMAtoMA: { call: (i) => warned(() => ({ value: armaToMa(nums(i.ar), nums(i.ma), Number(i.lagMax)) })) },
  acf2AR: { call: (i) => warned(() => { const r = acf2Ar(nums(i.acf)); return { value: r.flat(), nrow: r.length }; }) },
};

// ---- the known differences ----
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const ciOut = (c: FuzzCase): boolean => c.opts.ci !== undefined && !(Number(c.opts.ci) > 0 && Number(c.opts.ci) < 1);
const rHasNaN = (c: FuzzCase): boolean => c.r.value !== undefined && Object.values(c.r.value as object).some((v) => nums(v).some(Number.isNaN));
const extreme = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny");
const D0698 = "D0698: the correlations are computed after a scaling by a power of two; R's sums of products overflow or underflow near 1e±300 (NaN where rStats.js has the values)";
const D0810 = "D0810: a series plus 1e8 with differences of 1e-5 or less (offset with pow2): R's mean loses digits (relative 1e-6 to 1e-4 here); rStats.js's centring is exact";
const KNOWN: KnownFuzz[] = [
  {
    fn: "acf", when: ciOut,
    reason: "D1231 (NEW-ts-1, design): acf and ccf take ci, the coverage of the band clim, and it must be in (0, 1); R's ci is an argument of plot.acf, which acf without a plot ignores (no interval is returned)",
  },
  { fn: "ccf", when: ciOut, reason: "D1231 (NEW-ts-1, design): as acf (R's ccf passes ci to the plot)" },
  {
    fn: "acf", when: (c) => c.opts.type === "partial" && c.opts.demean === false,
    reason: "D1232 (NEW-ts-2, design): acf with type \"partial\" and demean false takes the partial autocorrelations of the covariances about 0; R's acf hands the partial type to pacf without demean (acf(u, type = \"partial\", demean = FALSE) is pacf(u): experiments/check1351-p2f-acf-probe3.txt)",
  },
  {
    fn: "ccf", when: (c) => nums(c.input.x).length === 1 && c.opts.type !== "covariance",
    reason: "D1233 (NEW-ts-3, r-bug): the cross-correlation of one observation is NaN (0 / 0); R leaves the cross term unnormalised (ccf(3, 5, lag.max = 0) is 0, acf(cbind(3, 5), demean = FALSE) has the cross correlation 15: experiments/check1351-p2f-acf-probe3.txt)",
  },
  ...(["acf", "pacf", "ccf", "Box.test"] as const).map((fn) => ({ fn, when: (c: FuzzCase) => extreme(c) && rHasNaN(c), reason: D0698 })),
  ...(["ccf", "Box.test"] as const).map((fn) => ({ fn, when: (c: FuzzCase) => has(c, "offset") && has(c, "pow2"), reason: D0810 })),
  {
    fn: "ARMAacf", when: (c) => c.r.value !== undefined,
    reason: "D0933: R's ARMAacf does not check stationarity (a non-stationary AR part gives growing values) and returns two values for lag.max below 1; rStats.js: an error, and [1]",
  },
  { fn: "acf2AR", when: (c) => c.r.value !== undefined, reason: "D0933: R's acf2AR accepts a sequence that is not positive definite (garbage coefficients); rStats.js: an error" },
];

describe("fuzz1351-timeseries-acf: autocorrelation and the ARMA tools on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
