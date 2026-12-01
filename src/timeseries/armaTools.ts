// ARMA tools and simulation: R's ARMAacf, ARMAtoMA, acf2AR and arima.sim (stats).
//
// Written for rStats.js from R's help pages, Brockwell and Davis (1991, sections 3.3 and 5.2) and the output of R's
// functions on designed inputs (experiments/ts132-log.md, sections 9 and 10; Decisions 16 and 17 of
// oracle/ts132-behaviour.md). ARMAacf solves the linear equations of the autocovariances
// gamma(k) - sum_i phi_i gamma(|k - i|) = sum_{j >= k} theta_j psi_{j - k} for k = 0..p and recurses beyond; the partial
// autocorrelations come from them by the Durbin-Levinson recursion. arima.sim follows R's stream exactly: the n.start
// burn-in draws first (n.start = p + q + ceiling(6 / log(minroots)) with an AR part), then the n innovations; the MA
// filter (first q values 0), the AR recursion, the burn-in dropped, then d integrations from 0.
import { minRootModulus } from "./arima.js";
import { rnorm } from "../random/continuous.js";

/** psi_0..psi_lag of the MA(infinity) representation */
function psiWeights(ar: readonly number[], ma: readonly number[], lag: number): number[] {
  const psi = [1];
  for (let j = 1; j <= lag; j++) {
    let s = j <= ma.length ? ma[j - 1]! : 0;
    for (let i = 1; i <= Math.min(j, ar.length); i++) s += ar[i - 1]! * psi[j - i]!;
    psi.push(s);
  }
  return psi;
}

/** Solves a small linear system (Gaussian elimination with partial pivoting) */
function solve(A: number[][], b: number[]): number[] {
  const n = A.length;
  const M = A.map((r, i) => [...r, b[i]!]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[p]![c]!)) p = r;
    [M[c], M[p]] = [M[p]!, M[c]!];
    for (let r = c + 1; r < n; r++) {
      const k = M[r]![c]! / M[c]![c]!;
      for (let q = c; q <= n; q++) M[r]![q]! -= k * M[c]![q]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i]![n]!;
    for (let q = i + 1; q < n; q++) s -= M[i]![q]! * x[q]!;
    x[i] = s / M[i]![i]!;
  }
  return x;
}

/** The partial autocorrelations at lags 1..k from the autocorrelations rho[0..k] (Durbin-Levinson) */
function durbinLevinson(rho: readonly number[], k: number): { pacf: number[]; rows: number[][] } {
  const pacf: number[] = [], rows: number[][] = [];
  let phi: number[] = [];
  let v = rho[0]!;
  for (let m = 1; m <= k; m++) {
    let num = rho[m]!;
    for (let j = 1; j < m; j++) num -= phi[j - 1]! * rho[m - j]!;
    const a = num / v;
    const next = phi.map((p, j) => p - a * phi[m - 2 - j]!);
    next.push(a);
    phi = next;
    v *= 1 - a * a;
    pacf.push(a);
    rows.push(phi.slice());
  }
  return { pacf, rows };
}

/**
 * Options for {@link armaAcf}.
 *
 * @category Time series
 */
export interface ArmaAcfOptions {
  /** The largest lag. Default `max(p, q + 1)`. */
  lagMax?: number;
  /** The partial autocorrelations at lags 1..lagMax instead. Default `false`. */
  pacf?: boolean;
}

/**
 * The theoretical autocorrelations (lags 0..lagMax) or partial autocorrelations (lags 1..lagMax) of a stationary ARMA
 * process x_t = sum ar_i x_{t-i} + e_t + sum ma_j e_{t-j}. Equivalent to R's `ARMAacf()`. Unlike R, a non-stationary AR
 * part is an error (R returns the formal solution, such as 1.1^k) and lagMax 0 gives [1] (R: two values) or an empty
 * pacf (R crashes).
 *
 * @example
 * ```ts
 * armaAcf([1, -0.25], [1], { lagMax: 3 }); // [1, 0.875, 0.625, 0.40625]
 * armaAcf([0.8], [], { lagMax: 3, pacf: true }); // [0.8, 0, 0]
 * ```
 *
 * @throws RangeError for an empty model, missing coefficients, a non-stationary AR part or a negative lagMax.
 * @category Time series
 */
export function armaAcf(ar: readonly number[] = [], ma: readonly number[] = [], options: ArmaAcfOptions = {}): number[] {
  const p = ar.length, q = ma.length;
  if (p + q === 0) throw new RangeError("empty model supplied");
  if ([...ar, ...ma].some((v) => !Number.isFinite(v))) throw new RangeError("missing or infinite coefficients");
  if (p > 0 && !(minRootModulus(ar.map((v) => -v)) > 1)) throw new RangeError("'ar' part of model is not stationary");
  const lagMax = Math.floor(options.lagMax ?? Math.max(p, q + 1));
  if (!(lagMax >= 0)) throw new RangeError("'lagMax' must be non-negative");
  const pacf = options.pacf === true;
  const K = Math.max(lagMax, p);
  const theta = [1, ...ma];
  const psi = psiWeights(ar, ma, q);
  const rhs = (k: number): number => {
    let s = 0;
    for (let j = k; j <= q; j++) s += theta[j]! * psi[j - k]!;
    return s;
  };
  // gamma(0..p) from p + 1 equations, then the recursion
  const A = Array.from({ length: p + 1 }, () => new Array<number>(p + 1).fill(0));
  for (let k = 0; k <= p; k++) {
    A[k]![k]! += 1;
    for (let i = 1; i <= p; i++) A[k]![Math.abs(k - i)]! -= ar[i - 1]!;
  }
  const g = solve(A, Array.from({ length: p + 1 }, (_, k) => rhs(k)));
  for (let k = p + 1; k <= K; k++) {
    let s = rhs(k);
    for (let i = 1; i <= p; i++) s += ar[i - 1]! * g[k - i]!;
    g.push(s);
  }
  const rho = g.slice(0, K + 1).map((v) => v / g[0]!);
  if (!pacf) return rho.slice(0, lagMax + 1);
  return durbinLevinson(rho, lagMax).pacf;
}

/**
 * The weights psi_1..psi_lagMax of the MA(infinity) representation of an ARMA process (psi_0 = 1 is not returned).
 * Equivalent to R's `ARMAtoMA()`. As R, there is no stationarity check (a non-stationary AR part gives growing weights).
 *
 * @example
 * ```ts
 * armaToMa([1, -0.25], [1], 4); // [2, 1.75, 1.25, 0.8125]
 * ```
 *
 * @throws RangeError for lagMax below 1.
 * @category Time series
 */
export function armaToMa(ar: readonly number[] = [], ma: readonly number[] = [], lagMax: number): number[] {
  const L = Math.floor(lagMax);
  if (!(L >= 1)) throw new RangeError("invalid value of lag.max");
  return psiWeights(ar, ma, L).slice(1);
}

/**
 * The autoregressive coefficients of orders 1..n-1 fitted by the Yule-Walker equations to an autocorrelation (or
 * autocovariance) sequence acf[0..n-1]: row p holds the AR(p) coefficients (zeros after them); the diagonal is the
 * partial autocorrelation. Equivalent to R's `acf2AR()`. Unlike R, a sequence that is not positive definite (a partial
 * autocorrelation of modulus 1 or more) is an error.
 *
 * @example
 * ```ts
 * acf2Ar([1, 0.5, 0.2]); // [[0.5, 0], [0.53333, -0.066667]]
 * ```
 *
 * @throws RangeError for fewer than 2 values, missing values, or a sequence that is not positive definite.
 * @category Time series
 */
export function acf2Ar(acf: readonly number[]): number[][] {
  const n = acf.length;
  if (n < 2) throw new RangeError("'acf' must be of length two or more");
  if (acf.some((v) => !Number.isFinite(v))) throw new RangeError("missing or infinite values in 'acf'");
  if (!(acf[0]! > 0)) throw new RangeError("'acf' is not positive definite");
  const rho = acf.map((v) => v / acf[0]!);
  const { pacf, rows } = durbinLevinson(rho, n - 1);
  if (pacf.some((a) => !(Math.abs(a) < 1))) throw new RangeError("'acf' is not positive definite");
  return rows.map((r) => [...r, ...new Array<number>(n - 1 - r.length).fill(0)]);
}

/**
 * The model of {@link arimaSim}: AR and MA coefficients and, optionally, R's order (p, d, q).
 *
 * @category Time series
 */
export interface ArimaSimModel {
  /** The AR coefficients. */
  ar?: readonly number[];
  /** The MA coefficients. */
  ma?: readonly number[];
  /** The order (p, d, q): p and q must match the lengths of ar and ma; d integrations. */
  order?: readonly [number, number, number] | readonly number[];
}

/**
 * Options for {@link arimaSim}.
 *
 * @category Time series
 */
export interface ArimaSimOptions {
  /** The generator of innovations, given the number of values. Default: normal with standard deviation `sd`. */
  randGen?: (n: number) => number[];
  /** The standard deviation of the default generator. Default `1`. */
  sd?: number;
  /** The n innovations (the burn-in draws are still made, as R). */
  innov?: readonly number[];
  /** The length of the burn-in. Default `p + q + ceiling(6 / log(minroots))` (p + q without an AR part). */
  nStart?: number;
  /** The burn-in innovations (the first nStart are used). */
  startInnov?: readonly number[];
}

/**
 * Simulates an ARIMA process, drawing as R does (the burn-in first, then the n innovations, from R's random stream; see
 * {@link setSeed}), so the values equal R's for the same seed. Equivalent to R's `arima.sim()`. The output has n values,
 * or n + d with d integrations (the first d are 0). Unlike R, an `innov` shorter than n, unknown model fields and a
 * non-integer n are errors.
 *
 * @example
 * ```ts
 * setSeed(42);
 * arimaSim({ ar: [0.7] }, 3); // [-4.1195, -1.5635, -1.4011]
 * ```
 *
 * @throws RangeError for a non-stationary AR part, an inconsistent order, n not a positive integer, a burn-in shorter
 *   than p + q, or innovations that are too short.
 * @category Time series
 */
export function arimaSim(model: ArimaSimModel, n: number, options: ArimaSimOptions = {}): number[] {
  if (model === null || typeof model !== "object" || Array.isArray(model)) throw new RangeError("'model' must be list");
  for (const key of Object.keys(model)) if (key !== "ar" && key !== "ma" && key !== "order") throw new RangeError(`unknown model element '${key}' (ar, ma, order)`);
  if (!Number.isInteger(n) || n <= 0) throw new RangeError("'n' must be a positive integer");
  const ar = Array.from(model.ar ?? []), ma = Array.from(model.ma ?? []);
  let d = 0;
  if (model.order !== undefined) {
    if (model.order.length !== 3) throw new RangeError("'model$order' must be of length 3");
    const [p0, d0, q0] = model.order as [number, number, number];
    if (p0 !== ar.length) throw new RangeError("inconsistent specification of 'ar' order");
    if (q0 !== ma.length) throw new RangeError("inconsistent specification of 'ma' order");
    if (!Number.isInteger(d0) || d0 < 0) throw new RangeError("'d' must be a non-negative integer");
    d = d0;
  }
  if (ar.some((v) => !Number.isFinite(v))) throw new RangeError("invalid polynomial coefficient");
  if (ma.some((v) => !Number.isFinite(v))) throw new RangeError("missing values in 'filter'");
  const p = ar.length, q = ma.length;
  let minroots = Infinity;
  if (p > 0) {
    minroots = minRootModulus(ar.map((v) => -v));
    if (!(minroots > 1)) throw new RangeError("'ar' part of model is not stationary");
  }
  const nStart = options.nStart ?? p + q + (p > 0 ? Math.ceil(6 / Math.log(minroots)) : 0);
  if (!Number.isInteger(nStart) || nStart < p + q) throw new RangeError("burn-in 'n.start' must be as long as 'ar + ma'");
  const gen = options.randGen ?? ((k: number) => rnorm(k, { sd: options.sd ?? 1 }));
  // R's order: the burn-in draws, then the innovations
  const start = options.startInnov !== undefined ? Array.from(options.startInnov) : gen(nStart);
  if (start.length < nStart) throw new RangeError(`'start.innov' is too short: need ${nStart} point${nStart === 1 ? "" : "s"}`);
  const innov = options.innov !== undefined ? Array.from(options.innov) : gen(n);
  if (innov.length < n) throw new RangeError(`'innov' is too short: need ${n} values`);
  let x = [...start.slice(0, nStart), ...innov.slice(0, n)];
  if (q > 0) {
    const y = x.map((v, t) => {
      if (t < q) return 0;
      let s = v;
      for (let j = 1; j <= q; j++) s += ma[j - 1]! * x[t - j]!;
      return s;
    });
    x = y;
  }
  if (p > 0) {
    const y: number[] = [];
    x.forEach((v, t) => {
      let s = v;
      for (let i = 1; i <= p && t - i >= 0; i++) s += ar[i - 1]! * y[t - i]!;
      y.push(s);
    });
    x = y;
  }
  x = x.slice(nStart);
  for (let k = 0; k < d; k++) {
    let s = 0;
    x = [0, ...x.map((v) => (s += v))];
  }
  return x;
}
