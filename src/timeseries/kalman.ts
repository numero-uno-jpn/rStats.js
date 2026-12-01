// The Kalman filter on a state-space model: R's makeARIMA, KalmanLike, KalmanRun, KalmanSmooth and KalmanForecast
// (stats).
//
// Written for rStats.js from R's help pages, Durbin and Koopman (2001, sections 4.2 and 4.3) and the output of R's
// functions on designed inputs (experiments/ts132-log.md, section 7; Decisions 14 and 15 of oracle/ts132-behaviour.md).
// The model: y_t = Z a_t + e_t (variance h), a_{t+1} = T a_t + u_t (variance V); `a` and `P` are the current state and
// its variance, `Pn` the variance of the state predicted for the first observation. For observation t = 0, 1, ...:
// when t > nit the state is predicted (a = T a, Pn = T P T' + V), otherwise the model's a and Pn are used as they are
// (nit 0: arima's convention; -1: StructTS's, which predicts before every observation); then, when y_t is observed,
// v = y_t - Z a, F = Z Pn Z' + h, a = a + Pn Z' v / F, P = Pn - Pn Z' Z Pn / F. Lik = 0.5 (log(ssq / nu) + sumlog / nu)
// and s2 = ssq / nu over the nu observed values. The smoother is the fixed-interval smoother of Durbin and Koopman
// (backward recursion for r and N; no matrix is inverted). Unlike R, nit must be -1 or 0, the shapes are checked, and
// makeArima rejects a non-stationary AR part and an unknown SSinit.
import { stationaryCovariance, minRootModulus } from "./arima.js";

/**
 * A linear Gaussian state-space model (R's list of T, Z, h, V, a, P, Pn; matrices as arrays of rows).
 *
 * @category Time series
 */
export interface StateSpaceModel {
  /** The transition matrix. */
  T: number[][];
  /** The observation vector. */
  Z: number[];
  /** The observation variance. */
  h: number;
  /** The variance of the state innovations. */
  V: number[][];
  /** The current state. */
  a: number[];
  /** The variance of the current state. */
  P: number[][];
  /** The variance of the state predicted for the next observation. */
  Pn: number[][];
  /** makeArima's AR coefficients. */
  phi?: number[];
  /** makeArima's MA coefficients. */
  theta?: number[];
  /** makeArima's differencing polynomial (without its leading 1, signs as R's: Delta of d = 1 is [1]). */
  Delta?: number[];
}

type M = number[][];
const mv = (A: M, x: readonly number[]): number[] => A.map((r) => r.reduce((s, v, k) => s + v * x[k]!, 0));
const mm = (A: M, B: M): M => A.map((r) => B[0]!.map((_, j) => r.reduce((s, v, k) => s + v * B[k]![j]!, 0)));
const tr = (A: M): M => A[0]!.map((_, j) => A.map((r) => r[j]!));
const add = (A: M, B: M): M => A.map((r, i) => r.map((v, j) => v + B[i]![j]!));
const dot = (a: readonly number[], b: readonly number[]): number => a.reduce((s, v, k) => s + v * b[k]!, 0);
const copyM = (A: M): M => A.map((r) => r.slice());

function checkModel(mod: StateSpaceModel): number {
  const p = mod.a?.length ?? 0;
  const square = (A: unknown, name: string): void => {
    if (!Array.isArray(A) || A.length !== p || A.some((r) => !Array.isArray(r) || r.length !== p)) throw new RangeError(`'${name}' must be a ${p} x ${p} matrix`);
  };
  if (p === 0) throw new RangeError("the model needs a state 'a' of length 1 or more");
  square(mod.T, "T"); square(mod.V, "V"); square(mod.P, "P"); square(mod.Pn, "Pn");
  if (!Array.isArray(mod.Z) || mod.Z.length !== p) throw new RangeError(`'Z' must have length ${p}`);
  if (typeof mod.h !== "number" || Number.isNaN(mod.h)) throw new RangeError("'h' must be a number");
  return p;
}

const checkNit = (nit: number): void => {
  if (nit !== 0 && nit !== -1) throw new RangeError("'nit' must be -1 or 0");
};

interface FilterStep {
  a: number[];
  P: M;
  v: number;
  F: number;
  observed: boolean;
}

function runFilter(y: readonly number[], mod: StateSpaceModel, nit: number) {
  const p = checkModel(mod);
  checkNit(nit);
  let a = mod.a.slice(), P = copyM(mod.P), Pn = copyM(mod.Pn);
  const Tt = tr(mod.T);
  let ssq = 0, sumlog = 0, nu = 0;
  const resid: number[] = [], states: number[][] = [], steps: FilterStep[] = [];
  y.forEach((yt, l) => {
    if (l > nit) {
      a = mv(mod.T, a);
      Pn = add(mm(mm(mod.T, P), Tt), mod.V);
    }
    const pred = { a: a.slice(), P: copyM(Pn) };
    if (!Number.isNaN(yt)) {
      const PZ = mv(Pn, mod.Z);
      const F = dot(mod.Z, PZ) + mod.h;
      const v = yt - dot(mod.Z, a);
      ssq += (v * v) / F;
      sumlog += Math.log(F);
      nu++;
      a = a.map((x, i) => x + (PZ[i]! * v) / F);
      P = Pn.map((r, i) => r.map((x, j) => x - (PZ[i]! * PZ[j]!) / F));
      resid.push(v / Math.sqrt(F));
      steps.push({ ...pred, v, F, observed: true });
    } else {
      P = copyM(Pn);
      resid.push(NaN);
      steps.push({ ...pred, v: NaN, F: NaN, observed: false });
    }
    states.push(a.slice());
  });
  void p;
  const s2 = ssq / nu;
  return { Lik: 0.5 * (Math.log(s2) + sumlog / nu), s2, resid, states, steps, a, P, Pn };
}

const updated = (mod: StateSpaceModel, a: number[], P: M, Pn: M): StateSpaceModel => ({ ...mod, a, P, Pn });

/**
 * Options for the Kalman functions.
 *
 * @category Time series
 */
export interface KalmanOptions {
  /** -1 predicts before every observation (StructTS); 0 (default) uses the model's a and Pn for the first (arima). */
  nit?: -1 | 0;
  /** Also return the model advanced to the end of the series. Default `false`. */
  update?: boolean;
}

/**
 * Result of {@link kalmanLike}.
 *
 * @category Time series
 */
export interface KalmanLikeResult {
  /** 0.5 (log(s2) + sum log F / nu): minus the log-likelihood per observation, concentrated over the scale, less constants. */
  Lik: number;
  /** The estimate of the scale, sum v^2 / F / nu. */
  s2: number;
  /** With `update`: the model at the end (a, P filtered, Pn predicted at the last step). */
  mod?: StateSpaceModel;
}

/**
 * The likelihood of a series under a state-space model by the Kalman filter (missing values skipped). Equivalent to
 * R's `KalmanLike()`.
 *
 * @example
 * ```ts
 * const mod = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] };
 * kalmanLike([1.2, 0.8, 1.9, 2.2, 1.7, 2.6, 3.1, 2.8], mod); // { Lik: -0.42361, s2: 0.35490 }
 * ```
 *
 * @throws RangeError for a model of inconsistent shapes or nit other than -1 and 0.
 * @category Time series
 */
export function kalmanLike(y: readonly number[], mod: StateSpaceModel, options: KalmanOptions = {}): KalmanLikeResult {
  const r = runFilter(y, mod, options.nit ?? 0);
  return { Lik: r.Lik, s2: r.s2, ...(options.update === true ? { mod: updated(mod, r.a, r.P, r.Pn) } : {}) };
}

/**
 * Result of {@link kalmanRun}.
 *
 * @category Time series
 */
export interface KalmanRunResult {
  /** Lik and s2 as {@link kalmanLike}. */
  values: [number, number];
  /** The standardised innovations v / sqrt(F) (NaN at missing values). */
  resid: number[];
  /** The filtered state after each observation (the predicted one at a missing value): one row per time. */
  states: number[][];
  /** With `update`: the model at the end. */
  mod?: StateSpaceModel;
}

/**
 * Runs the Kalman filter: the likelihood, the standardised innovations and the filtered states. Equivalent to R's
 * `KalmanRun()`.
 *
 * @example
 * ```ts
 * const mod = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] };
 * kalmanRun([1.2, 0.8, 1.9], mod).states; // [[1.2], [0.96667], [1.4725]]
 * ```
 *
 * @throws RangeError for a model of inconsistent shapes or nit other than -1 and 0.
 * @category Time series
 */
export function kalmanRun(y: readonly number[], mod: StateSpaceModel, options: KalmanOptions = {}): KalmanRunResult {
  const r = runFilter(y, mod, options.nit ?? 0);
  return { values: [r.Lik, r.s2], resid: r.resid, states: r.states, ...(options.update === true ? { mod: updated(mod, r.a, r.P, r.Pn) } : {}) };
}

/**
 * Result of {@link kalmanSmooth}.
 *
 * @category Time series
 */
export interface KalmanSmoothResult {
  /** The smoothed states, one row per time. */
  smooth: number[][];
  /** Their variances, one matrix per time. */
  var: number[][][];
}

/**
 * The fixed-interval smoothed states and their variances (Durbin and Koopman's backward recursion). Equivalent to R's
 * `KalmanSmooth()`.
 *
 * @example
 * ```ts
 * const mod = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] };
 * kalmanSmooth([1.2, 0.8, 1.9, 2.2], mod).smooth.map((r) => r[0]); // [1.3011, 1.3936, 1.8160, 2.0098]
 * ```
 *
 * @throws RangeError for a model of inconsistent shapes or nit other than -1 and 0.
 * @category Time series
 */
export function kalmanSmooth(y: readonly number[], mod: StateSpaceModel, options: { nit?: -1 | 0 } = {}): KalmanSmoothResult {
  const r = runFilter(y, mod, options.nit ?? 0);
  const p = mod.a.length, n = y.length;
  const T = mod.T, Tt = tr(T), Z = mod.Z;
  let rv = new Array<number>(p).fill(0);
  let N: M = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const smooth: number[][] = new Array(n), vars: number[][][] = new Array(n);
  for (let t = n - 1; t >= 0; t--) {
    const s = r.steps[t]!;
    let u: number[], Nn: M;
    if (s.observed) {
      const K = mv(T, mv(s.P, Z)).map((v) => v / s.F);
      const L = T.map((row, i) => row.map((v, j) => v - K[i]! * Z[j]!));
      const Lt = tr(L);
      u = Z.map((z, i) => (z * s.v) / s.F + dot(Lt[i]!, rv));
      Nn = add(Z.map((zi) => Z.map((zj) => (zi * zj) / s.F)), mm(mm(Lt, N), L));
    } else {
      u = mv(Tt, rv);
      Nn = mm(mm(Tt, N), T);
    }
    smooth[t] = s.a.map((v, i) => v + dot(s.P[i]!, u));
    const PN = mm(s.P, Nn);
    vars[t] = s.P.map((row, i) => row.map((v, j) => v - dot(PN[i]!, s.P.map((q) => q[j]!))));
    rv = u;
    N = Nn;
  }
  return { smooth, var: vars };
}

/**
 * Result of {@link kalmanForecast}.
 *
 * @category Time series
 */
export interface KalmanForecastResult {
  /** The predictions Z a of the observations. */
  pred: number[];
  /** Their variances Z P Z' + h (unscaled: multiply by s2 for the variance of a fitted model). */
  var: number[];
  /** With `update`: the model advanced by nAhead steps. */
  mod?: StateSpaceModel;
}

/**
 * Forecasts nAhead observations from the model's current (filtered) state. Equivalent to R's `KalmanForecast()`.
 *
 * @example
 * ```ts
 * const mod = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] };
 * kalmanForecast(3, mod); // { pred: [1.2, 1.2, 1.2], var: [2.8, 3.1, 3.4] }
 * ```
 *
 * @throws RangeError for a negative nAhead or a model of inconsistent shapes.
 * @category Time series
 */
export function kalmanForecast(nAhead: number, mod: StateSpaceModel, options: { update?: boolean } = {}): KalmanForecastResult {
  checkModel(mod);
  const n = Math.floor(nAhead);
  if (!(n >= 0)) throw new RangeError("'nAhead' must be non-negative");
  let a = mod.a.slice(), P = copyM(mod.P);
  const Tt = tr(mod.T);
  const pred: number[] = [], vr: number[] = [];
  for (let k = 0; k < n; k++) {
    a = mv(mod.T, a);
    P = add(mm(mm(mod.T, P), Tt), mod.V);
    pred.push(dot(mod.Z, a));
    vr.push(dot(mod.Z, mv(P, mod.Z)) + mod.h);
  }
  return { pred, var: vr, ...(options.update === true ? { mod: updated(mod, a, P, copyM(P)) } : {}) };
}

/**
 * Options for {@link makeArima}.
 *
 * @category Time series
 */
export interface MakeArimaOptions {
  /** The prior variance of the differencing states. Default `1e6`. */
  kappa?: number;
  /** The method for the stationary covariance: "Gardner1980" (default) or "Rossignol2011" (the same values here). */
  ssInit?: "Gardner1980" | "Rossignol2011";
}

/**
 * The state-space form of an ARIMA model (Harvey's, as R's arima): r = max(p, q + 1) ARMA states and d differencing
 * states; Pn is the stationary covariance of the ARMA part and kappa on the differencing states. Equivalent to R's
 * `makeARIMA()`. `delta` is the differencing polynomial as R's Delta (d = 1: [1]; d = 2: [2, -1]).
 *
 * @example
 * ```ts
 * makeArima([0.6], [0.3], []).Pn; // [[2.2656, 0.3], [0.3, 0.09]]
 * ```
 *
 * @throws RangeError for a non-stationary AR part, missing coefficients or an unknown ssInit.
 * @category Time series
 */
export function makeArima(phi: readonly number[], theta: readonly number[], delta: readonly number[], options: MakeArimaOptions = {}): StateSpaceModel {
  const ss = options.ssInit ?? "Gardner1980";
  if (ss !== "Gardner1980" && ss !== "Rossignol2011") throw new RangeError(`unknown 'ssInit' "${String(ss)}" ("Gardner1980", "Rossignol2011")`);
  if ([...phi, ...theta, ...delta].some((v) => !Number.isFinite(v))) throw new RangeError("missing or infinite coefficients");
  if (phi.length > 0 && !(minRootModulus(phi.map((v) => -v)) > 1)) throw new RangeError("non-stationary AR part");
  const kappa = options.kappa ?? 1e6;
  const p = phi.length, q = theta.length, d = delta.length;
  const r = Math.max(p, q + 1), rd = r + d;
  const zeros = (): M => Array.from({ length: rd }, () => new Array<number>(rd).fill(0));
  const T = zeros();
  for (let i = 0; i < p; i++) T[i]![0] = phi[i]!;
  for (let i = 0; i < r - 1; i++) T[i]![i + 1] = 1;
  if (d > 0) {
    T[r]![0] = 1;
    for (let j = 0; j < d; j++) T[r]![r + j] = delta[j]!;
    for (let i = 1; i < d; i++) T[r + i]![r + i - 1] = 1;
  }
  const R = [1, ...Array.from({ length: r - 1 }, (_, i) => theta[i] ?? 0)];
  const V = zeros();
  for (let i = 0; i < r; i++) for (let j = 0; j < r; j++) V[i]![j] = R[i]! * R[j]!;
  const Pn = zeros();
  const S = stationaryCovariance(phi, theta, r);
  for (let i = 0; i < r; i++) for (let j = 0; j < r; j++) Pn[i]![j] = S[i]![j]!;
  for (let i = r; i < rd; i++) Pn[i]![i] = kappa;
  const Z = [1, ...new Array<number>(r - 1).fill(0), ...delta];
  return { phi: Array.from(phi), theta: Array.from(theta), Delta: Array.from(delta), Z, a: new Array<number>(rd).fill(0), P: zeros(), T, V, h: 0, Pn };
}
