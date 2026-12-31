// The Kalman functions and structural models on covering arrays of their options and the input axes (1.35.1 P2,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-timeseries-kalman.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-timeseries-kalman.json): kalmanLike, kalmanRun, kalmanSmooth, kalmanForecast
// (KalmanLike, KalmanRun, KalmanSmooth, KalmanForecast), structTS (StructTS) and tsSmooth. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { kalmanForecast, kalmanLike, kalmanRun, kalmanSmooth, structTS, tsSmooth, type StateSpaceModel } from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-kalman";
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
/** a square matrix recorded by rows */
const square = (v: unknown): number[][] => {
  const a = nums(v);
  const p = Math.round(Math.sqrt(a.length));
  return Array.from({ length: p }, (_, i) => a.slice(i * p, i * p + p));
};
/** the model of a case (matrices recorded by rows; phi, theta and Delta where the case has them) */
const modelOf = (m: Record<string, unknown>): StateSpaceModel => ({
  T: square(m.T), Z: nums(m.Z), h: nums(m.h)[0]!, V: square(m.V), a: nums(m.a), P: square(m.P), Pn: square(m.Pn),
  ...(m.phi !== undefined ? { phi: nums(m.phi) } : {}), ...(m.theta !== undefined ? { theta: nums(m.theta) } : {}),
  ...(m.Delta !== undefined ? { Delta: nums(m.Delta) } : {}),
});
const kopts = (o: Opts): Opts => ({ ...o, ...(o.nit !== undefined ? { nit: Number(o.nit) } : {}) });
const updated = (m: StateSpaceModel | undefined): Fields => (m === undefined ? {} : { mod_a: m.a, mod_P: m.P.flat(), mod_Pn: m.Pn.flat() });
/** the columns of a record of state series as R's matrix by rows */
const byRows = (cols: number[][]): number[] => (cols[0] ?? []).flatMap((_, t) => cols.map((c) => c[t]!));
const structOpts = (o: Opts): Opts => {
  const r: Opts = { ...o };
  for (const k of ["init", "fixed"]) if (r[k] !== undefined) r[k] = nums(r[k]);
  if (r.optimControl !== undefined) {
    r.optimControl = { ...r.optimControl };
    for (const k of ["parscale", "ndeps"]) if (r.optimControl[k] !== undefined) r.optimControl[k] = nums(r.optimControl[k]);
  }
  return r;
};

const CALLS: Record<string, FuzzCall> = {
  KalmanLike: {
    call: (i, o) => warned(() => { const k = kalmanLike(nums(i.y), modelOf(i.mod), kopts(o)); return { Lik: k.Lik, s2: k.s2, ...updated(k.mod), warnings: [] }; }),
  },
  KalmanRun: {
    call: (i, o) => warned(() => {
      const k = kalmanRun(nums(i.y), modelOf(i.mod), kopts(o));
      return { values: k.values, resid: k.resid, states: k.states.flat(), ...updated(k.mod), warnings: [] };
    }),
  },
  KalmanSmooth: {
    call: (i, o) => warned(() => { const k = kalmanSmooth(nums(i.y), modelOf(i.mod), kopts(o)); return { smooth: k.smooth.flat(), var: k.var.flat(2), warnings: [] }; }),
  },
  KalmanForecast: {
    call: (i, o) => warned(() => { const k = kalmanForecast(Number(i.nAhead), modelOf(i.mod), o as Opts); return { pred: k.pred, var: k.var, ...updated(k.mod), warnings: [] }; }),
  },
  StructTS: {
    call: (i, o) => warned(() => {
      const s = structTS(nums(i.x), structOpts(o));
      return { coef: Object.values(s.coef), names: Object.keys(s.coef), loglik: s.loglik, code: s.code, residuals: s.residuals, fitted: byRows(Object.values(s.fitted)), warnings: s.warnings };
    }),
  },
  tsSmooth: {
    call: (i) => warned(() => {
      const s = structTS(nums(i.x), { type: i.type as Opts, ...(i.frequency !== undefined ? { frequency: Number(i.frequency) } : {}) });
      return { value: byRows(Object.values(tsSmooth(s))), loglik: s.loglik };
    }),
  },
};

// ---- the known differences ----
/** the largest size of the case's series */
const maxAbs = (v: unknown): number => Math.max(0, ...nums(v).filter(Number.isFinite).map(Math.abs));
/** every number of R's field within tol times the field's largest size (a normwise agreement) */
const normwise = (r: unknown, js: readonly number[], tol: number): boolean => {
  const a = nums(r);
  const m = maxAbs(a);
  return a.length === js.length && a.every((v, i) => (Number.isNaN(v) ? Number.isNaN(js[i]!) : Math.abs(v - js[i]!) <= tol * m));
};
const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const observedCount = (c: FuzzCase): number => nums(c.input.x).filter((v) => !Number.isNaN(v)).length;
const rWarns = (c: FuzzCase, re: RegExp): boolean => c.r.warnings.some((w) => re.test(w));
/** R's loglik is its constant term alone: optim's value, never set, was 0 (NEW-num-9) */
const constantLoglik = (c: FuzzCase): boolean => Math.abs(nums(rValue(c).loglik)[0]! + 0.5 * observedCount(c) * Math.log(2 * Math.PI)) < 1e-9;
/** rStats.js's StructTS fit of a case (undefined where it throws) */
const jsFit = (c: FuzzCase): ReturnType<typeof structTS> | undefined => {
  try {
    return structTS(nums(c.input.x), c.fn === "tsSmooth" ? { type: c.input.type as Opts, ...(c.input.frequency !== undefined ? { frequency: Number(c.input.frequency) } : {}) } : structOpts(camelOptions(c.opts)));
  } catch {
    return undefined;
  }
};
const rLoglik = (c: FuzzCase): number => nums(rValue(c).loglik)[0]!;
/** rStats.js's log-likelihood is at least R's: R's optimiser stopped short (D0930) */
const notWorse = (c: FuzzCase): boolean => { const f = jsFit(c); return f !== undefined && f.loglik >= rLoglik(c) - 1e-9; };
/** A pgtol above 0 ends the search early, at a point that the rounding of the likelihood's differences moves; the log-likelihoods agree */
const stoppedEarly = (c: FuzzCase): boolean => { const f = jsFit(c); return f !== undefined && Number((c.opts["optim.control"] as Opts)?.pgtol) > 0 && Math.abs(f.loglik - rLoglik(c)) < 1e-6; };
/** R's loglik is rStats.js's with the first part times n / N (D0929: n the length, N the observed values) */
const inflated = (c: FuzzCase): boolean => {
  const f = jsFit(c);
  const n = nums(c.input.x).length, N = observedCount(c), k = 0.5 * N * Math.log(2 * Math.PI);
  return f !== undefined && N < n && Math.abs((n / N) * (f.loglik + k) - k - rLoglik(c)) <= 1e-4 * Math.abs(rLoglik(c));
};
const KNOWN: KnownFuzz[] = [
  {
    fn: "StructTS",
    when: (c) => observedCount(c) < 2 && c.r.error === undefined,
    reason: "D1254 (NEW-ts-36, design): structTS of fewer than two observed values is an error (no variance to estimate); R returns NaN variances or the start",
  },
  {
    fn: "StructTS",
    when: (c) => rWarns(c, /code = 52 and message .ERROR: (M \.LE\. 0|FACTR \.LT\. 0)/) && constantLoglik(c),
    reason: "D1164 (NEW-num-9, r-bug): where L-BFGS-B refuses its control (\"ERROR: M .LE. 0\" for lmm < 1, \"FACTR .LT. 0\") before evaluating the objective, R's value is memory never set (about 0), and StructTS's loglik is made from it: -0.5 N log(2 pi), the constant alone; rStats.js's is the log-likelihood at the start, where both stop",
  },
  {
    fn: "StructTS",
    when: (c) => inflated(c),
    reason: "D0929: structTS with missing values: R's loglik is -0.5 (n / N)(sum log F + sum v^2 / F) - 0.5 N log(2 pi), the first part inflated by n / N (checked here from rStats.js's), and its variances stop short of the maximum (D0930)",
  },
  {
    fn: "StructTS",
    when: (c) => notWorse(c) || stoppedEarly(c),
    reason: "D0930: R's L-BFGS-B stops at its relative tolerance (factr 1e7 eps): the variances up to about 1e-5 relative off, rStats.js's log-likelihood at least R's (checked here), or within 1e-6 of it where a pgtol above 0 ends the search early",
  },
  {
    fn: "tsSmooth",
    when: (c) => notWorse(c),
    reason: "D0930: R's fit stops short of the maximum (rStats.js's log-likelihood at least R's, checked here), and the smoothed states move with the variances (4e-5 relative)",
  },
  {
    fn: "tsSmooth",
    when: (c) => Math.abs(nums(c.input.x).filter(Number.isFinite).reduce((a, b) => a + b, 0) / observedCount(c)) >= 1e6 && (() => { const f = jsFit(c); return f !== undefined && normwise(rValue(c).value, byRows(Object.values(tsSmooth(f))), 1e-9); })(),
    reason: "D0945: StructTS of a series near 1e8: the smoothed states agree (checked here), R's log-likelihood loses digits to the shift (298.16 against 293.28); rStats.js fits the series shifted by its first value",
  },
  {
    fn: "KalmanSmooth",
    when: (c) => maxAbs(c.input.y) > 1e100 && normwise(rValue(c).smooth, kalmanSmooth(nums(c.input.y), modelOf(c.input.mod), kopts(c.opts)).smooth.flat(), 1e-4),
    reason: "both (rounding): a series near 1e290 under a model with a diffuse state (makeARIMA's kappa 1e6): the smoothed states that cancel to far below the series' size (1e285 next to 1e290) are rounding in both, R's and rStats.js's in another order; normwise they agree within 1e-4 of the largest",
  },
];

describe("fuzz1351-timeseries-kalman: the Kalman functions and structural models on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
