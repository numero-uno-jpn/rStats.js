// WebPower's wp.rmanova and wp.correlation on covering arrays of their options (1.44.0 stage 3;
// experiments/fuzz1351-ssize-wp.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-ssize-wp.json, the specification
// oracle/ssize144-behaviour.md section 2). A case's options are R's (the quantity solved for left out, or alpha = NULL);
// its input holds `ref`, the power by a reference in base R at the given values or at R's solved one. See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { wpCorrelation, wpRmanova } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-ssize-wp";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const num1 = (v: unknown): number => nums(v)[0]!;
/** An option of a case as rStats.js takes it: R's NULL (left out, or null) as null */
const opt = (o: Any, k: string): Any => (o[k] === undefined || o[k] === null ? null : o[k]);

const rmOptions = (o: Any): Any => ({
  n: opt(o, "n"),
  ng: o.ng,
  nm: o.nm,
  f: opt(o, "f"),
  ...(o.nscor === undefined ? {} : { nscor: o.nscor }),
  ...(o.alpha === undefined ? {} : { alpha: o.alpha }),
  power: opt(o, "power"),
  ...(o.type === undefined ? {} : { type: o.type }),
});
const corOptions = (o: Any): Any => ({
  n: opt(o, "n"),
  r: opt(o, "r"),
  power: opt(o, "power"),
  ...(o.p === undefined ? {} : { p: o.p }),
  ...(o.rho0 === undefined ? {} : { rho0: o.rho0 }),
  // alpha left out is R's 0.05; alpha = NULL (recorded as null) is solved for
  ...("alpha" in o ? { alpha: o.alpha } : {}),
  ...(o.alternative === undefined ? {} : { alternative: o.alternative }),
});

const CALLS: Record<string, FuzzCall> = {
  "wp.rmanova": {
    call: (_i, o) => {
      const z = wpRmanova(rmOptions(o));
      return { n: z.n, f: z.f, ng: z.ng, nm: z.nm, nscor: z.nscor, alpha: z.alpha, power: z.power, note: z.note, method: z.method, warnings: [] };
    },
    relTol: 1e-12,
    keepStrings: true,
  },
  "wp.correlation": {
    call: (_i, o) => {
      const z = wpCorrelation(corOptions(o));
      return { n: z.n, r: z.r, alpha: z.alpha, power: z.power, alternative: z.alternative, method: z.method, warnings: [] };
    },
    relTol: 1e-12,
    keepStrings: true,
  },
};

// ---- the causes of the known differences ----

/** rStats.js's result of a case, or the error it throws */
function jsOf(c: FuzzCase): { value?: Any; error?: string } {
  try {
    return { value: CALLS[c.fn]!.call(c.input, c.opts as Record<string, unknown>) };
  } catch (e) {
    return { error: String(e) };
  }
}
/** The quantity solved for: n, f (wp.rmanova), r or alpha (wp.correlation, alpha = NULL); null when the power is computed */
function solvedOf(c: FuzzCase): string | null {
  const o = c.opts as Any;
  const unknown = (k: string): boolean => o[k] === undefined || o[k] === null;
  if (unknown("power")) return null;
  if (unknown("n")) return "n";
  if (c.fn === "wp.rmanova") return unknown("f") ? "f" : null;
  if (unknown("r")) return "r";
  return "alpha" in o && o.alpha === null ? "alpha" : null;
}
/** The fields of R's value that rStats.js's differs from (1e-12 relative, strings exactly) */
function differing(c: FuzzCase, js: Any): string[] {
  return Object.entries((c.r.value ?? {}) as Any).flatMap(([k, v]) => {
    if (typeof v === "string" && !/^(NA|NaN|-?Inf|[-+0-9.eE]+)$/.test(v)) return js[k] === v ? [] : [k];
    const e = num1(v);
    const a = js[k] as number;
    if (Number.isNaN(e)) return Number.isNaN(a) ? [] : [k];
    return Math.abs(a - e) <= 1e-12 * Math.max(Math.abs(e), 2 ** -1022) ? [] : [k];
  });
}
/** The power at rStats.js's solved value gives the power asked for back (within 1e-12) */
function backSubstitutes(c: FuzzCase, js: Any): boolean {
  const k = solvedOf(c)!;
  const o = { ...(c.opts as Any), [k]: js[k] };
  delete o.power;
  const back = num1(CALLS[c.fn]!.call(c.input, o).power);
  return Math.abs(back - num1((c.opts as Any).power)) <= 1e-12;
}
/** The level enters below 1e-8 (alpha, or alpha/2 two-sided): R's quantile of 1 − alpha loses its digits */
function tinyAlpha(c: FuzzCase): boolean {
  const o = c.opts as Any;
  if (!("alpha" in o) || o.alpha === null) return false;
  const two = c.fn === "wp.correlation" && (o.alternative ?? "two.sided") === "two.sided";
  return (two ? o.alpha / 2 : o.alpha) < 1e-8;
}
/** rStats.js's power, where it computes one, equals the reference (`ref`, 1e-12 relative; no reference: not checked) */
function powerIsRef(c: FuzzCase, js: Any): boolean {
  const ref = num1(c.input.ref);
  return Number.isNaN(ref) || Math.abs(js.power - ref) <= 1e-12 * Math.abs(ref);
}

const DEGENERATE =
  /needs at least 2 groups|at least 2 measurements|'nscor' must be in|'n' must exceed the number of groups|'r' must be between -1 and 1|'n' must be at least 4 and exceed 3 \+ p/;
const KNOWN: KnownFuzz[] = [
  ...["wp.rmanova", "wp.correlation"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => c.r.error === undefined && DEGENERATE.test(jsOf(c).error ?? ""),
    reason: "D1452: a degenerate design (one group for the between effect or the interaction, nscor outside [1/(nm − 1), 1], |r| > 1, n ≤ 3 + p): an error naming the cause; R's NaN (with qf's or atanh's warning), 0 or 1 (check: rStats.js's error message)",
  })),
  ...["wp.rmanova", "wp.correlation"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => c.r.error === undefined && /'alpha' must be strictly between 0 and 1|'rho0' must be strictly between -1 and 1/.test(jsOf(c).error ?? ""),
    reason: "D1452 (alpha of 0 or 1, and |rho0| = 1 in wpCorrelation): an error naming the cause; R computes a power with them (check: rStats.js's error message)",
  })),
  ...["wp.rmanova", "wp.correlation"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => {
      const js = jsOf(c).value;
      if (js === undefined || !tinyAlpha(c)) return false;
      return solvedOf(c) === null ? powerIsRef(c, js) : backSubstitutes(c, js);
    },
    reason: "D0163 (WebPower's powers): alpha (alpha/2 two-sided) below 1e-8: R's quantile of 1 − alpha loses the digits of alpha (Inf below 1.1e-16, where WebPower's root search then stops), its power is off or underflows with a warning; rStats.js takes the upper-tail quantile (check: the power equals the reference, or the power at the solved value is the one asked for)",
  })),
  {
    fn: "wp.rmanova",
    when: (c) => {
      const js = jsOf(c).value;
      if (js === undefined || solvedOf(c) !== null || c.r.error !== undefined) return false;
      const d = differing(c, js);
      return d.length === 1 && d[0] === "power" && Math.abs(js.power - num1((c.r.value as Any).power)) <= 2e-9 && powerIsRef(c, js);
    },
    reason: "D0003: R's noncentral F upper tail is accurate to about 1e-9 absolute (wp.rmanova's power); rStats.js's equals the Poisson mixture of central beta tails in base R (check: only the power differs, by at most 2e-9, and equals the reference)",
  },
  ...["wp.rmanova", "wp.correlation"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => {
      const js = jsOf(c).value;
      const k = solvedOf(c);
      if (js === undefined || k === null || c.r.error !== undefined) return false;
      const d = differing(c, js);
      const e = num1((c.r.value as Any)[k]);
      return d.length === 1 && d[0] === k && (Math.abs(js[k] - e) <= 1e-4 * Math.abs(e) || Math.abs(js[k] - e) <= 1.3e-4) && backSubstitutes(c, js);
    },
    reason: "D1453: WebPower's solved n, f, r or alpha carries uniroot's tolerance (about 1.22e-4 absolute); rStats.js's is solved to the last digits (check: only the solved value differs, within 1e-4 relative or 1.3e-4 absolute, and the power at rStats.js's value is the one asked for)",
  })),
  {
    fn: "wp.rmanova",
    when: (c) => {
      const js = jsOf(c).value;
      return js !== undefined && c.r.error !== undefined && /end points not of opposite sign|f\.(upper|lower) = f\((upper|lower)\) is NA/.test(c.r.error) && solvedOf(c) !== null && backSubstitutes(c, js);
    },
    reason: "D1453 (the range searched): WebPower stops (\"f() values at end points not of opposite sign\", or its power NA at an end) where the solved n lies below its search interval (n = 1.25, 3.56 and 6.38 found here with ng = 1, 3, 3) or the power at the end of its interval for f is not a number (n = 1e7); rStats.js searches n above ng and f above 0, widening the interval (check: the power at rStats.js's value is the one asked for)",
  },
  // (last, so that the entries above keep their cases)
  {
    fn: "wp.correlation",
    when: (c) => {
      const o = c.opts as Any;
      if (c.r.value === undefined || (o.alternative ?? "two.sided") !== "two.sided" || !o.rho0 || !(o.r < 0)) return false;
      const t = { ...c, opts: { ...o, r: -o.r } } as FuzzCase;
      const js = jsOf(t).value;
      return js !== undefined && differing(c, { ...js, r: (c.r.value as Any).r === undefined ? js.r : num1((c.r.value as Any).r) }).every((k) => k === solvedOf(c));
    },
    reason: "1.49.2 (review htest-4 P1, r-bug): two-sided with rho0 != 0 WebPower takes |r|, as is right for rho0 = 0 only; rStats.js keeps the sign (check: R's value is rStats.js's at |r|)",
  },
];

describe("fuzz1351-ssize-wp: WebPower's wp.rmanova and wp.correlation on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

