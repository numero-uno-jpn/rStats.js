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
 * armaAcf([0.8], [], { lagMax: 1, pacf: true }); // [0.8]
 * ```
 *
 * @throws RangeError for an empty model, missing coefficients, a non-stationary AR part or a negative lagMax.
 * @param ar Autoregressive coefficients.
 * @param ma Moving-average coefficients.
 * @param options See {@link ArmaAcfOptions}; selects the maximum lag and ACF versus PACF.
 * @category Time series
 */
export declare function armaAcf(ar?: readonly number[], ma?: readonly number[], options?: ArmaAcfOptions): number[];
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
 * @param ar Autoregressive coefficients.
 * @param ma Moving-average coefficients.
 * @param lagMax Number of MA-infinity weights to return.
 * @category Time series
 */
export declare function armaToMa(ar: readonly number[] | undefined, ma: readonly number[] | undefined, lagMax: number): number[];
/**
 * The autoregressive coefficients of orders 1..n-1 fitted by the Yule-Walker equations to an autocorrelation (or
 * autocovariance) sequence acf[0..n-1]: row p holds the AR(p) coefficients (zeros after them); the diagonal is the
 * partial autocorrelation. Equivalent to R's `acf2AR()`. Unlike R, a sequence that is not positive definite (a partial
 * autocorrelation of modulus 1 or more) is an error.
 *
 * @param acf Autocorrelation or autocovariance sequence, starting with lag 0.
 * @example
 * ```ts
 * acf2Ar([1, 0.5, 0.2]); // [[0.5, 0], [0.53333, -0.066667]]
 * ```
 *
 * @throws RangeError for fewer than 2 values, missing values, or a sequence that is not positive definite.
 * @category Time series
 */
export declare function acf2Ar(acf: readonly number[]): number[][];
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
 * @param model ARIMA orders and coefficients; `ar`, `ma`, and `d` specify the process.
 * @param n Number of innovations to generate (before integration adds the initial differencing values).
 * @param options See {@link ArimaSimOptions}; controls burn-in and optional supplied innovations.
 * @category Time series
 */
export declare function arimaSim(model: ArimaSimModel, n: number, options?: ArimaSimOptions): number[];
