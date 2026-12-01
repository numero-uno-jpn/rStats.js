// Basic structural models: R's StructTS, tsSmooth and the numbers tsdiag draws (stats).
//
// Written for rStats.js from R's help pages, Harvey (1989) and Durbin and Koopman (2001), and the output of R's functions
// on designed inputs (experiments/ts132-log.md, sections 6 and 8; Decisions 10 to 13 and 18 of
// oracle/ts132-behaviour.md). The models: a local level (level, epsilon), a local linear trend (level, slope, epsilon)
// and the basic structural model with a dummy seasonal of the series' frequency (level, slope, seas, epsilon). As R:
// the variances are estimated in units of var(x) / 100 from the start 1 each, within [0, Inf), by L-BFGS-B with R's
// defaults on 0.5 (sum log F + sum v^2 / F) / N; the filter starts from a0 = (x_1, 0, ...) and P0 with every entry
// 1e6 var(x) / 100, predicting before every observation (nit = -1). The variances agree with R's to about 1e-6
// relative (R's optimiser stops at a relative tolerance of 1e7 eps; the same algorithm here). Unlike R, `loglik` is the
// Gaussian log-likelihood -0.5 (sum log F + sum v^2 / F) - 0.5 N log(2 pi) over the N observed values also with missing
// values (R multiplies the first part by n / N, Decisions 11); lengths of `init` and `fixed` and their values are
// checked; a constant series is a clear error.
import { optim, type OptimControl } from "../optim/optim.js";
import { kalmanRun, kalmanSmooth, type StateSpaceModel } from "./kalman.js";
import { acf } from "./acf.js";
import { boxTest } from "./statsTs.js";
import { qnorm } from "../distributions/normal.js";
import type { ArimaResult } from "./arima.js";

/**
 * Options for {@link structTS}.
 *
 * @category Time series
 */
export interface StructTSOptions {
  /** "level", "trend" or "BSM". Default: "BSM" when the frequency is above 1, else "trend". */
  type?: "level" | "trend" | "BSM";
  /** The number of observations per unit of time (the seasonal period of "BSM"). Default `1`. */
  frequency?: number;
  /** The starting values of the variances (all of them, in the order of the coefficients; positive). */
  init?: readonly number[];
  /** Fixed variances, NaN for those to estimate (all of them, in the order of the coefficients). */
  fixed?: readonly number[];
  /** The control of {@link optim} (L-BFGS-B). */
  optimControl?: OptimControl;
}

/**
 * Result of {@link structTS}.
 *
 * @category Time series
 */
export interface StructTSResult {
  /** The variances: level, (slope), (seas), epsilon. */
  coef: Record<string, number>;
  /** The Gaussian log-likelihood (with missing values not R's: Decisions 11). */
  loglik: number;
  /** R's loglik0 (the constant used before R 3.0.0): -0.5 (sum log F + sum v^2 / F) + n log(2 pi). */
  loglik0: number;
  /** optim's convergence code (0 success). */
  code: number;
  /** The standardised innovations (the first is 0; NaN at missing values). */
  residuals: number[];
  /** The filtered states: level, (slope), (sea), one array each. */
  fitted: Record<string, number[]>;
  /** The model at the start, with the fitted variances. */
  model0: StateSpaceModel;
  /** The model at the end of the series (the filtered state). */
  model: StateSpaceModel;
  /** The series. */
  data: number[];
  /** The type fitted. */
  type: "level" | "trend" | "BSM";
  /** R's warnings (a convergence problem of optim). */
  warnings: string[];
}

const NAMES = { level: ["level", "epsilon"], trend: ["level", "slope", "epsilon"], BSM: ["level", "slope", "seas", "epsilon"] } as const;

function structure(type: "level" | "trend" | "BSM", f: number): { p: number; T: number[][]; Z: number[] } {
  const p = type === "level" ? 1 : type === "trend" ? 2 : 2 + f - 1;
  const T = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const Z = new Array<number>(p).fill(0);
  Z[0] = 1;
  T[0]![0] = 1;
  if (type !== "level") { T[0]![1] = 1; T[1]![1] = 1; }
  if (type === "BSM") {
    Z[2] = 1;
    for (let j = 2; j < p; j++) T[2]![j] = -1;
    for (let j = 3; j < p; j++) T[j]![j - 1] = 1;
  }
  return { p, T, Z };
}

function modelOf(type: "level" | "trend" | "BSM", f: number, v: readonly number[], a0: number[], P0: number[][]): StateSpaceModel {
  const { p, T, Z } = structure(type, f);
  const V = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  V[0]![0] = v[0]!;
  if (type !== "level") V[1]![1] = v[1]!;
  if (type === "BSM") V[2]![2] = v[2]!;
  return { T, Z, h: v[v.length - 1]!, V, a: a0, P: P0, Pn: Array.from({ length: p }, () => new Array<number>(p).fill(0)) };
}

/** sum log F, sum v^2 / F and N of the filter predicting before every observation */
function pieces(y: readonly number[], mod: StateSpaceModel): [number, number, number] {
  const { T, Z, V, h } = mod;
  const p = Z.length;
  let a = mod.a.slice(), P = mod.P.map((r) => r.slice());
  let S1 = 0, S2 = 0, N = 0;
  const TP = new Array<number[]>(p);
  for (const yt of y) {
    a = T.map((r) => r.reduce((s, v, k) => s + v * a[k]!, 0));
    for (let i = 0; i < p; i++) TP[i] = P[0]!.map((_, j) => T[i]!.reduce((s, v, k) => s + v * P[k]![j]!, 0));
    P = TP.map((r, i) => T.map((row, j) => r.reduce((s, v, k) => s + v * row[k]!, 0) + V[i]![j]!));
    if (Number.isNaN(yt)) continue;
    const PZ = P.map((r) => r.reduce((s, v, k) => s + v * Z[k]!, 0));
    const F = Z.reduce((s, z, k) => s + z * PZ[k]!, 0) + h;
    const v = yt - Z.reduce((s, z, k) => s + z * a[k]!, 0);
    S1 += Math.log(F);
    S2 += (v * v) / F;
    N++;
    a = a.map((x, i) => x + (PZ[i]! * v) / F);
    P = P.map((r, i) => r.map((x, j) => x - (PZ[i]! * PZ[j]!) / F));
  }
  return [S1, S2, N];
}

/**
 * Fits a basic structural model (local level, local linear trend, or with a dummy seasonal) by maximum likelihood.
 * Equivalent to R's `StructTS()`. The variances agree with R's to about 1e-6 relative (R's default start and optimiser;
 * other starts can end at other local optima, as R's).
 *
 * @example
 * ```ts
 * const y = [10.2, 11.1, 10.8, 12.5, 12.1, 13.4, 13.0, 14.8, 14.1, 15.9, 15.2, 16.8];
 * structTS(y, { type: "level" }).coef; // { level: 1.2389, epsilon: 0.15786 }
 * ```
 *
 * @throws RangeError for a missing first value, fewer than 2 values, a constant series, a "BSM" frequency that is not
 *   an integer of at least 2, or `init` / `fixed` of the wrong length or with invalid values.
 * @category Time series
 */
export function structTS(x: readonly number[], options: StructTSOptions = {}): StructTSResult {
  const y = Array.from(x);
  const n = y.length;
  const f = options.frequency ?? 1;
  const type = options.type ?? (f > 1 ? "BSM" : "trend");
  if (type !== "level" && type !== "trend" && type !== "BSM") throw new RangeError(`'type' should be one of "level", "trend", "BSM"`);
  if (type === "BSM" && !(Number.isInteger(f) && f >= 2)) throw new RangeError("frequency must be a positive integer >= 2 for BSM");
  if (n === 0) throw new RangeError("'ts' object must have one or more observations");
  if (Number.isNaN(y[0]!)) throw new RangeError("the first value of the time series must not be missing");
  const obs = y.filter((v) => !Number.isNaN(v));
  if (obs.some((v) => !Number.isFinite(v))) throw new RangeError("infinite values in the series");
  if (obs.length < 2) throw new RangeError("StructTS needs at least 2 observed values");
  const mean = obs.reduce((a, b) => a + b, 0) / obs.length;
  const vx = obs.reduce((a, b) => a + (b - mean) ** 2, 0) / (obs.length - 1) / 100;
  if (!(vx > 0)) throw new RangeError("the series is constant: the variances cannot be estimated");
  const names = NAMES[type];
  const np = names.length;
  const fixed = options.fixed ?? new Array<number>(np).fill(NaN);
  if (fixed.length !== np) throw new RangeError(`'fixed' must have ${np} values (${names.join(", ")})`);
  if (fixed.some((v) => !Number.isNaN(v) && !(v >= 0 && Number.isFinite(v)))) throw new RangeError("fixed variances must be finite and non-negative");
  const free = fixed.map((v) => Number.isNaN(v));
  if (!free.some(Boolean)) throw new RangeError("all parameters were fixed");
  const init = options.init ?? new Array<number>(np).fill(vx);
  if (init.length !== np) throw new RangeError(`'init' must have ${np} values (${names.join(", ")})`);
  if (init.some((v, i) => free[i] && !(v > 0 && Number.isFinite(v)))) throw new RangeError("starting values must be positive and finite");
  const { p } = structure(type, f);
  const a0 = [y[0]!, ...new Array<number>(p - 1).fill(0)];
  const P0 = Array.from({ length: p }, () => new Array<number>(p).fill(1e6 * vx));
  const full = (th: readonly number[]): number[] => {
    let k = 0;
    return fixed.map((v, i) => (free[i] ? th[k++]! * vx : v));
  };
  const objective = (th: number[]): number => {
    const [S1, S2, N] = pieces(y, modelOf(type, f, full(th), a0, P0));
    return (0.5 * (S1 + S2)) / N;
  };
  const start = init.filter((_, i) => free[i]).map((v) => v / vx);
  const nf = start.length;
  const opt = optim(start, objective, { method: "L-BFGS-B", lower: new Array<number>(nf).fill(0), upper: new Array<number>(nf).fill(Infinity), ...(options.optimControl !== undefined ? { control: options.optimControl } : {}) });
  const variances = full(opt.par);
  const model0 = modelOf(type, f, variances, a0, P0);
  const [S1, S2, N] = pieces(y, model0);
  const run = kalmanRun(y, model0, { nit: -1, update: true });
  const stateNames = type === "level" ? ["level"] : type === "trend" ? ["level", "slope"] : ["level", "slope", "sea"];
  const fitted: Record<string, number[]> = {};
  stateNames.forEach((s, j) => (fitted[s] = run.states.map((r) => r[j]!)));
  const warnings = opt.convergence === 0 ? [] : [`possible convergence problem: 'optim' gave code = ${opt.convergence} and message '${opt.message ?? ""}'`];
  return {
    coef: Object.fromEntries(names.map((nm, i) => [nm, variances[i]!])),
    loglik: -0.5 * (S1 + S2) - 0.5 * N * Math.log(2 * Math.PI),
    loglik0: -0.5 * (S1 + S2) + n * Math.log(2 * Math.PI),
    code: opt.convergence,
    residuals: run.resid,
    fitted,
    model0,
    model: run.mod!,
    data: y,
    type,
    warnings,
  };
}

/**
 * The smoothed states of a structural model fit: level, (slope), (sea), from all observations (the fixed-interval
 * smoother on the model at the start, predicting before every observation, as R). Equivalent to R's `tsSmooth()` for a
 * StructTS fit.
 *
 * @example
 * ```ts
 * const y = [10.2, 11.1, 10.8, 12.5, 12.1, 13.4, 13.0, 14.8, 14.1, 15.9, 15.2, 16.8];
 * tsSmooth(structTS(y, { type: "level" })).level.length; // 12
 * ```
 *
 * @category Time series
 */
export function tsSmooth(fit: StructTSResult): Record<string, number[]> {
  const s = kalmanSmooth(fit.data, fit.model0, { nit: -1 });
  const stateNames = fit.type === "level" ? ["level"] : fit.type === "trend" ? ["level", "slope"] : ["level", "slope", "sea"];
  return Object.fromEntries(stateNames.map((nm, j) => [nm, s.smooth.map((r) => r[j]!)]));
}

/**
 * Result of {@link tsdiag}.
 *
 * @category Time series
 */
export interface TsdiagResult {
  /** The standardised residuals. */
  stdResiduals: number[];
  /** Their autocorrelations at lags 0..10 log10(n). */
  acf: number[];
  /** The 95% band of a white noise, qnorm(0.975) / sqrt(n). */
  acfBand: number;
  /** The Ljung-Box p-values at lags 1..gofLag (fitdf 0, as R). */
  pValues: number[];
}

/**
 * The three panels of R's diagnostic plot of a time series fit, as numbers: the standardised residuals, their
 * autocorrelations with the white-noise band, and the Ljung-Box p-values at lags 1..gofLag (with fitdf 0, as R).
 * Equivalent to R's `tsdiag()` for StructTS and arima fits (nothing is drawn).
 *
 * @example
 * ```ts
 * const y = [10.2, 11.1, 10.8, 12.5, 12.1, 13.4, 13.0, 14.8, 14.1, 15.9, 15.2, 16.8];
 * tsdiag(structTS(y, { type: "level" }), { gofLag: 3 }).pValues.length; // 3
 * ```
 *
 * @category Time series
 */
export function tsdiag(fit: StructTSResult | ArimaResult, options: { gofLag?: number } = {}): TsdiagResult {
  const gofLag = options.gofLag ?? 10;
  const rs = "model0" in fit ? fit.residuals : (fit as ArimaResult).residuals.map((v) => v / Math.sqrt((fit as ArimaResult).sigma2));
  const ok = rs.filter((v) => !Number.isNaN(v));
  const a = acf(rs, { naAction: "pass" });
  return {
    stdResiduals: rs,
    acf: a.acf,
    acfBand: qnorm(0.975) / Math.sqrt(ok.length),
    pValues: Array.from({ length: gofLag }, (_, i) => boxTest(rs, { lag: i + 1, type: "Ljung-Box", fitdf: 0 }).pValue),
  };
}
