import { type ForecastArimaResult } from "./forecastArima.js";
/**
 * Options of {@link autoArima}.
 *
 * @category Time series
 */
export interface AutoArimaOptions {
    /** The seasonal period. Default 1. */
    frequency?: number;
    /** The order of non-seasonal differencing. Default: chosen by a unit-root test. */
    d?: number;
    /** The order of seasonal differencing. Default: chosen by a seasonal test. */
    D?: number;
    /** The largest non-seasonal AR order p. Default 5. */
    maxP?: number;
    /** The largest non-seasonal MA order q. Default 5. */
    maxQ?: number;
    /** The largest seasonal AR order P. Default 2. */
    maxSeasonalP?: number;
    /** The largest seasonal MA order Q. Default 2. */
    maxSeasonalQ?: number;
    /** The largest p + q + P + Q of the models tried. Default 5. */
    maxOrder?: number;
    /** The largest order of non-seasonal differencing. Default 2. */
    maxD?: number;
    /** The largest order of seasonal differencing. Default 1. */
    maxSeasonalD?: number;
    /** The p of the model where the stepwise search starts. Default 2. */
    startP?: number;
    /** The q of the model where the stepwise search starts. Default 2. */
    startQ?: number;
    /** The P of the model where the stepwise search starts. Default 1. */
    startSeasonalP?: number;
    /** The Q of the model where the stepwise search starts. Default 1. */
    startSeasonalQ?: number;
    /** Restrict the search to stationary models (no differencing). Default `false`. */
    stationary?: boolean;
    /** Allow seasonal models (needs a frequency above 1). Default `true`. */
    seasonal?: boolean;
    /** The information criterion used to choose the model. Default `"aicc"`. */
    ic?: "aicc" | "aic" | "bic";
    /** Search stepwise rather than over all models. Default `true`. */
    stepwise?: boolean;
    /** The largest number of models fitted in the stepwise search. Default 94. */
    nmodels?: number;
    /** Rank the models by their CSS fits (default: n > 150 or frequency > 12), then refit the best without it. */
    approximation?: boolean;
    /** Allow models with a drift term. Default `true`. */
    allowdrift?: boolean;
    /** Allow models with a mean. Default `true`. */
    allowmean?: boolean;
    /** A Box-Cox lambda, or "auto" to choose it. Default: no transformation. */
    lambda?: number | "auto";
    /** Adjust the back-transformed values for bias (with `lambda`). Default `false`. */
    biasadj?: boolean;
    /** The unit-root test used to choose `d`. Default `"kpss"`. */
    test?: "kpss" | "adf" | "pp";
    /** The test used to choose `D`. Default `"seas"`. */
    seasonalTest?: "seas" | "ocsb";
    /** The significance level of the unit-root test. Default 0.05. */
    alpha?: number;
    /** The external regressors, one array per column. */
    xreg?: readonly (readonly number[])[];
    /** The names of the regressors. */
    xregNames?: readonly string[];
}
/**
 * One model of the search (forecast's trace).
 *
 * @category Time series
 */
export interface AutoArimaTraceEntry {
    /** The non-seasonal order (p, d, q). */
    order: [number, number, number];
    /** The seasonal order (P, D, Q). */
    seasonal: [number, number, number];
    /** Whether the model has a constant (a mean, or a drift with differencing). */
    constant: boolean;
    /** The criterion (Infinity for a rejected or failed fit; the CSS fit's value with approximation). */
    ic: number;
}
/**
 * Result of {@link autoArima}: the chosen model's fit and the search.
 *
 * @category Time series
 */
export interface AutoArimaResult extends ForecastArimaResult {
    /** The models tried, with their criterion values. */
    trace: AutoArimaTraceEntry[];
}
/**
 * Chooses and fits an ARIMA model by forecast's `auto.arima()` rules: d by {@link ndiffs} (after the seasonal
 * differences), D by {@link nsdiffs}, then the stepwise search on the AICc (or all models up to maxOrder with
 * `stepwise: false`).
 * Equivalent to `forecast::auto.arima()` in R.
 *
 * With approximation, models are ranked by the CSS fits' AICc; R's printed trace adds a constant per series whose origin
 * is not known (it does not change the choice), so the trace values here are the CSS AICc themselves.
 *
 * @category Time series
 */
export declare function autoArima(y: readonly number[], options?: AutoArimaOptions): AutoArimaResult;
