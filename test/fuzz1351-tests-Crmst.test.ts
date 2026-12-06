// survRM2's rmst2 on covering arrays of its options and input axes (1.35.1 P3w, tests group C,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Crmst.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-Crmst.json).
// See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { rmst2 } from "../src/index.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-Crmst";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type Est = { estimate: number; se: number; confInt: [number, number] };
type Con = { estimate: number; confInt: [number, number]; pValue: number };
const est = (e: Est): number[] => [e.estimate, e.se, ...e.confInt];
const con = (c: Con): number[] => [c.estimate, ...c.confInt, c.pValue];
/** R's table record (rows of numbers) flattened by rows */
const flat = (t: Opts): number[] => (t.values as unknown[]).flatMap((r) => nums(r));

const CALLS: Record<string, FuzzCall> = {
  rmst2: {
    call: (i, o) => {
      const { covariates, tau, covariateNames, ...rest } = o as Opts;
      const r = rmst2(nums(i.time), nums(i.status), nums(i.arm), {
        ...rest, ...(tau === undefined ? {} : { tau: nums(tau)[0] }), ...(covariateNames === undefined ? {} : { covariateNames: [covariateNames].flat() }),
        ...(covariates === undefined ? {} : { covariates: (covariates as unknown[]).map(nums) }),
      });
      const out: Fields = { tau: r.tau, warnings: r.warnings };
      if (r.arm1 !== undefined && r.arm0 !== undefined) {
        out.arm1 = [...est(r.arm1.rmst), ...est(r.arm1.rmtl)];
        out.arm0 = [...est(r.arm0.rmst), ...est(r.arm0.rmtl)];
        out.unadjusted = [...con(r.difference), ...con(r.ratio), ...con(r.rmtlRatio)];
      }
      if (r.adjusted !== undefined && r.coefficients !== undefined) {
        out.adjusted = [...con(r.adjusted.difference), ...con(r.adjusted.ratio), ...con(r.adjusted.rmtlRatio)];
        for (const k of ["difference", "ratio", "rmtlRatio"] as const) {
          const t = r.coefficients[k];
          // R's table: coef, se(coef), z, p, (the ratio models: exp(coef),) lower, upper by rows
          out[k] = t.estimate.flatMap((e, j) => [e, t.se[j]!, t.z[j]!, t.pValue[j]!, ...(k === "difference" ? [] : [Math.exp(e)]), t.confInt[0][j]!, t.confInt[1][j]!]);
          out[`${k}.names`] = t.names;
        }
      }
      return out;
    },
    // (covariateNames are strings)
    keepStrings: true,
    // R's record flattened as the call's (the tables by rows; their row names for the coefficient tables)
    prepareR: (c) => {
      const v = c.r.value as Opts;
      if (v === undefined) return c.r;
      const out: Fields = { tau: v.tau };
      for (const k of ["arm1", "arm0", "unadjusted", "adjusted"]) if (v[k] !== undefined) out[k] = flat(v[k]);
      for (const k of ["difference", "ratio", "rmtlRatio"]) if (v[k] !== undefined) { out[k] = flat(v[k]); out[`${k}.names`] = [v[k].rows].flat(); }
      return { ...c.r, value: out };
    },
  },
};

const times = (c: FuzzCase): number[] => nums(c.input.time);
const axis = (c: FuzzCase, a: string): boolean => c.axes?.includes(a) === true;
const rError = (c: FuzzCase, re: RegExp): boolean => c.r.error !== undefined && re.test(c.r.error);
/** R's record has an infinite or missing number where rStats.js's is finite (the same fields) */
function rNonFinite(c: FuzzCase): boolean {
  if (c.r.value === undefined) return false;
  const r = CALLS.rmst2!.prepareR!(c).value as Fields;
  let js: Fields;
  try {
    js = CALLS.rmst2!.call(c.input, camelOptions(c.opts, true));
  } catch {
    return false;
  }
  return Object.keys(r).some((k) => Array.isArray(r[k]) && Array.isArray(js[k]) && nums(r[k]).some((v, j) => !Number.isFinite(v) && Number.isFinite((js[k] as number[])[j]!)));
}
/** R's standard errors (the per-arm tables' and the coefficient tables') include a 0 where rStats.js's is positive */
function rZeroSe(c: FuzzCase): boolean {
  if (c.r.value === undefined) return false;
  const r = CALLS.rmst2!.prepareR!(c).value as Fields;
  const js = CALLS.rmst2!.call(c.input, camelOptions(c.opts, true));
  const se = (v: unknown, step: number, at: number): number[] => (Array.isArray(v) ? nums(v).filter((_, j) => j % step === at) : []);
  return [["arm1", 4, 1], ["arm0", 4, 1], ["difference", 6, 1], ["ratio", 7, 1], ["rmtlRatio", 7, 1]].some(([k, step, at]) => {
    const a = se(r[k as string], step as number, at as number);
    const b = se(js[k as string], step as number, at as number);
    return a.some((v, j) => v === 0 && b[j]! > 0);
  }) || nums(r.unadjusted).some((v, j) => j % 4 === 3 && v === 0 && (js.unadjusted as number[])[j]! > 0);
}
/** a censoring time equal to an event time in the same arm */
function censoringTiedWithEvent(c: FuzzCase): boolean {
  const t = times(c);
  const s = nums(c.input.status);
  const a = nums(c.input.arm);
  return t.some((u, i) => s[i] === 0 && t.some((v, j) => v === u && s[j] === 1 && a[j] === a[i]));
}

const KNOWN: KnownFuzz[] = [
  {
    fn: "rmst2",
    when: (c) => c.opts.tau !== undefined && !(nums(c.opts.tau)[0]! > 0),
    reason: "D0635: a restriction time tau <= 0 is an error (R gives degenerate estimates, with \"NaNs produced\" for tau < 0)",
  },
  {
    fn: "rmst2",
    when: (c) => axis(c, "scaleHuge") && (rNonFinite(c) || rError(c, /NA\/NaN\/Inf in 'x'/)),
    reason: "D0638, D0639: times near 1e300: R's variances overflow (standard errors and limits Inf or NaN; with covariates its fit stops, \"NA/NaN/Inf in 'x'\"); rStats.js works on the times divided by a power of two",
  },
  {
    fn: "rmst2",
    when: (c) => axis(c, "scaleTiny") && rZeroSe(c),
    reason: "D0638 (1.35.1 P3w, also below): times near 1e-300: R's variances underflow to 0 (standard errors 0, limits at the estimate, p-values 0 or 1); rStats.js works on the times multiplied by a power of two",
  },
  {
    fn: "rmst2",
    when: (c) => c.opts.covariates !== undefined && rError(c, /incorrect number of dimensions/) && new Set(times(c).filter((v) => !Number.isNaN(v))).size === 1,
    reason: "D1350 (NEW-Crmst-1, r-fails): every time equal with covariates: R stops (\"incorrect number of dimensions\"); rStats.js gives the fit",
  },
  {
    fn: "rmst2",
    when: (c) => c.opts.covariates !== undefined && rError(c, /invalid 'times' argument/) && censoringTiedWithEvent(c),
    reason: "D1350 (NEW-Crmst-2, r-fails): covariates with a censoring time equal to an event time in the same arm: R stops (\"invalid 'times' argument\"; the same data with the ties broken by 0.01 / n give a value: experiments/check1351-p3w-rmst2.txt); rStats.js gives the fit",
  },
  {
    fn: "rmst2",
    when: (c) => c.opts.covariates !== undefined && (c.r.warnings ?? []).some((w) => /glm.fit: algorithm did not converge/.test(w)) && Math.min(...times(c).filter((v) => !Number.isNaN(v))) > 1e7,
    reason: "D1351 (NEW-Crmst-3, R's warning): times near 1e8 with covariates: R's Poisson fits warn \"glm.fit: algorithm did not converge\" where the values agree with rStats.js's (experiments/check1351-p3w-rmst1.txt)",
  },
];

describe("fuzz1351-tests-Crmst: rmst2 on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
