// barylag (pracma's) and ode (deSolve's) of /numerics on covering arrays of the input axes and extra factors (1.35.1
// P2d, briefs/check-1.35.1.ja.md; experiments/fuzz1351-numerics-pkg.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-numerics-pkg.json). ode's derivatives are the experiment's, written with the same
// operations.
//
// The comparison is relative (FuzzCall.relTol of test/helpers/fuzz.ts).
import { describe, expect, it } from "vitest";
import { barylag, ode } from "../src/entries/numerics.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-numerics-pkg";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
const TOL = 1e-12;

const DERIVS: Record<string, (t: number, y: number[], p: number[]) => number[]> = {
  decay: (t, y, p) => y.map((v) => -p[0]! * v),
  osc: (t, y, p) => [y[1]!, -p[0]! * y[0]!],
  logis: (t, y, p) => y.map((v) => p[0]! * v * (1 - v / p[1]!)),
  time: (t, y, p) => y.map(() => p[0]! * t),
  lv: (t, y, p) => [p[0]! * y[0]! - p[1]! * y[0]! * y[1]!, p[1]! * y[0]! * y[1]! - p[2]! * y[1]!],
};

const CALLS: Record<string, FuzzCall> = {
  barylag: { call: (i) => ({ value: barylag(nums(i.xi), nums(i.yi), nums(i.x)) }), relTol: TOL },
  ode: {
    call: (i, o) => {
      const out = ode(nums(i.y), nums(i.times), DERIVS[String(i.fn)]!, nums(i.parms), o as Opts);
      return { value: out.flat(), nrow: out.length };
    },
    relTol: TOL,
  },
};

const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes";
const rValues = (c: FuzzCase): number[] => nums((c.r.value as Record<string, unknown> | undefined)?.value);
const jsBarylag = (c: FuzzCase): number[] => barylag(nums(c.input.xi), nums(c.input.yi), nums(c.input.x));

const KNOWN: KnownFuzz[] = [
  {
    fn: "ode",
    when: (c) => has(c, "single") && /`hmax' must be a non-negative value/.test(c.r.error ?? ""),
    reason: "D1170 (NEW-num-7, r-fails): deSolve's ode with one time stops (\"`hmax' must be a non-negative value\": no interval to take a step from); rStats.js returns the one row [t, y]",
  },
  {
    fn: "barylag",
    when: (c) => has(c, "na") && /missing value where TRUE\/FALSE needed/.test(c.r.error ?? ""),
    reason: "D1171 (NEW-num-8, r-fails): pracma's barylag stops on an NA node or value (\"missing value where TRUE/FALSE needed\"); rStats.js returns NaN where the NA reaches",
  },
  {
    fn: "barylag",
    when: (c) => has(c, "scaleTiny") && rValues(c).every(Number.isNaN) && jsBarylag(c).every(Number.isFinite),
    reason: "D0183 (r-fails): nodes of about 1e-300: the products of the node differences underflow and pracma's weights are 0/0 = NaN; rStats.js scales them",
  },
  {
    fn: "barylag",
    when: (c) => c.axes?.includes("largeN") === true && rValues(c).every((r, k) => Math.abs(jsBarylag(c)[k]! - r) <= 1e-9 * Math.abs(r)),
    reason: "rounding (both): Lagrange interpolation through 40 random nodes in [-3, 3] is ill-conditioned (values near 1e6 from data near 1, a Lebesgue constant of that size), so the weights' products formed in another order move the result by up to 3e-11 relative",
  },
];

describe("barylag and ode on covering arrays against R (fuzz1351-numerics-pkg)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
