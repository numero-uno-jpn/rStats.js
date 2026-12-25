import { type LmResult } from "../models/lm.js";
import type { AcfResult } from "../timeseries/acf.js";
import type { ForecastResult } from "../timeseries/forecastArima.js";
import type { MatrixInput } from "../linalg/matrix.js";
import type { Sample } from "../htest/types.js";
import type { DataFrame } from "../models/modelFrame.js";
/**
 * Options for {@link lmDiagnosticsData}.
 *
 * @category Plot data
 */
export interface LmDiagnosticsDataOptions {
    /** How many of the most extreme points each panel flags (R's `id.n`). Default `3`. */
    idN?: number;
    /** The levels of Cook's distance contours. Default `[0.5, 1]`. */
    cookLevels?: readonly number[];
    /** The span of the lowess smooths (panel.smooth's). Default `2/3`. */
    span?: number;
}
/**
 * Plot data for the four default diagnostic plots of a linear model ({@link lm}), as R's `plot.lm` (`which = c(1, 2,
 * 3, 5)`), for the rows of non-zero weight (the residuals weighted as in R).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers (`index` is the row of the fit, `extreme` flags the `idN` most extreme points as R labels them):
 * `residualsFitted` (`x` = fitted, `y` = residual) and its `residualsFittedSmooth`; `qq` (`x` = theoretical
 * quantile, `y` = standardized residual); `scaleLocation` (`x` = fitted, `y` = sqrt |standardized residual|) and
 * `scaleLocationSmooth`; `leverage` (`x` = leverage, `y` = standardized residual, `cooks`) and `leverageSmooth`;
 * `cookContours` (`level`, `side` +1 or -1, `x`, `y`: the curves where Cook's distance equals each level). Rows of
 * leverage 1 are left out of the panels that need standardized residuals (R does the same, with a warning).
 *
 * @param fit The fitted linear model whose diagnostic plots are represented.
 * @param options The number of extreme points to label, Cook's distance contours, and the span of the smooths.
 * @example
 * ```ts
 * const d = lmDiagnosticsData(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * d.layers.leverage.length; // 5
 * ```
 *
 * @category Plot data
 */
export declare function lmDiagnosticsData(fit: LmResult, options?: LmDiagnosticsDataOptions): {
    /** The data layers, one or two per panel. */
    layers: {
        /** Residuals against fitted values: points (`x`, `y`, `index`, `extreme`). */
        residualsFitted: {
            /** The fitted value. */
            x: number;
            /** The (weighted) residual. */
            y: number;
            /** The row of the fit. */
            index: number;
            /** Whether the point is one of the `idN` most extreme (by absolute residual). */
            extreme: boolean;
        }[];
        /** The lowess smooth of the residuals against fitted values (`x`, `y`). */
        residualsFittedSmooth: {
            /** The x value of the smooth. */
            x: number;
            /** The smoothed y value. */
            y: number;
        }[];
        /** The normal Q-Q plot of the standardized residuals: points (`x`, `y`, `index`, `extreme`). */
        qq: {
            /** The theoretical normal quantile. */
            x: number;
            /** The standardized residual. */
            y: number;
            /** The row of the fit. */
            index: number;
            /** Whether the point is one of the `idN` most extreme (by absolute standardized residual). */
            extreme: boolean;
        }[];
        /** The scale-location plot: points (`x`, `y`, `index`, `extreme`). */
        scaleLocation: {
            /** The fitted value. */
            x: number;
            /** The square root of the absolute standardized residual. */
            y: number;
            /** The row of the fit. */
            index: number;
            /** Whether the point is one of the `idN` most extreme (by absolute standardized residual). */
            extreme: boolean;
        }[];
        /** The lowess smooth of the scale-location plot (`x`, `y`). */
        scaleLocationSmooth: {
            /** The x value of the smooth. */
            x: number;
            /** The smoothed y value. */
            y: number;
        }[];
        /** Standardized residuals against leverage: points (`x`, `y`, `cooks`, `index`, `extreme`). */
        leverage: {
            /** The leverage (hat value). */
            x: number;
            /** The standardized residual. */
            y: number;
            /** Cook's distance. */
            cooks: number;
            /** The row of the fit. */
            index: number;
            /** Whether the point is one of the `idN` with the largest Cook's distance. */
            extreme: boolean;
        }[];
        /** The lowess smooth of the standardized residuals against leverage (`x`, `y`). */
        leverageSmooth: {
            /** The x value of the smooth. */
            x: number;
            /** The smoothed y value. */
            y: number;
        }[];
        /** The curves of constant Cook's distance, 100 points per level and side (`level`, `side`, `x`, `y`). */
        cookContours: {
            /** The Cook's distance level of the contour. */
            level: number;
            /** The side of the contour: `1` for the upper curve, `-1` for the lower. */
            side: number;
            /** The leverage. */
            x: number;
            /** The standardized residual at which Cook's distance equals `level`. */
            y: number;
        }[];
    };
    /** Titles and the rank of the fit. */
    meta: {
        /** The titles of the four panels, in the order of the layers. */
        titles: string[];
        /** The rank of the fit (its number of non-aliased coefficients). */
        rank: number;
    };
};
/**
 * Plot data for a coefficient plot of a linear model: each coefficient with its confidence interval ({@link confint}).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layer `coefficients`: `term`, `estimate`, `lower`, `upper`, `y` (from the top: the number of coefficients down to 1).
 *
 * @param fit The fitted linear model whose coefficients and confidence intervals are plotted.
 * @param options The confidence level and whether to include the intercept.
 * @example
 * ```ts
 * coefPlotData(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7])).layers.coefficients[1].term; // "x1"
 * ```
 *
 * @category Plot data
 */
export declare function coefPlotData(fit: LmResult & {
    coefNames?: readonly string[];
}, options?: {
    level?: number; /** Whether to include the intercept coefficient. Default `true`. */
    intercept?: boolean;
}): {
    /** The data layers to draw. */
    layers: {
        /** One row per coefficient. */
        coefficients: {
            /** The coefficient's name. */
            term: string;
            /** The estimated coefficient. */
            estimate: number;
            /** The lower confidence limit. */
            lower: number;
            /** The upper confidence limit. */
            upper: number;
            /** The vertical position, counted from the top: the number of coefficients down to 1. */
            y: number;
        }[];
    };
    /** Labels for the axes. */
    meta: {
        /** The x axis label. */
        xLabel: string;
    };
};
/**
 * Plot data for the fitted line of a linear model with its confidence band (for the mean) and prediction band (for a
 * new observation), from {@link predict}, over the given new predictor values.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layer `band`: `x` (the first predictor's value; the level of a factor), `fit`, `confLower`, `confUpper`, `predLower`, `predUpper`.
 *
 * @param fit The fitted linear model used to calculate the fitted line and its intervals.
 * @param newdata The new predictor values at which to calculate fitted values and intervals: numbers or rows, or columns by name for a formula fit.
 * @param options The confidence level for both the confidence and prediction intervals.
 * @example
 * ```ts
 * const fit = lm([1, 2, 3, 4, 5], [1.1, 1.9, 3.2, 3.9, 5.1]);
 * predictionBandData(fit, [1, 2, 3, 4, 5]).layers.band.length; // 5
 * ```
 *
 * @category Plot data
 */
export declare function predictionBandData(fit: LmResult, newdata: MatrixInput | Sample | DataFrame, options?: {
    level?: number;
}): {
    /** The data layers to draw. */
    layers: {
        /** One row per new predictor value. */
        band: {
            /** The value of the first predictor. */
            x: string | number;
            /** The fitted value. */
            fit: number;
            /** The lower limit of the confidence interval for the mean. */
            confLower: number;
            /** The upper limit of the confidence interval for the mean. */
            confUpper: number;
            /** The lower limit of the prediction interval for a new observation. */
            predLower: number;
            /** The upper limit of the prediction interval for a new observation. */
            predUpper: number;
        }[];
    };
    /** Settings of the bands. */
    meta: {
        /** The confidence level of both intervals. */
        level: number;
    };
};
/**
 * Plot data for an autocorrelation plot from {@link acf} (or {@link pacf}, {@link ccf}): the bars and the band
 * +- qnorm((1 + ci) / 2) / sqrt(n.used) of R's `plot.acf` (white noise).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `bars` (`lag`, `acf`); `band` (`lag`, `lower`, `upper`, over the lags). `meta.clim` is the band's half-width.
 *
 * @param a The autocorrelation result to convert to plot data.
 * @example
 * ```ts
 * acfPlotData(acf([1, 3, 2, 5, 4, 6, 5, 8, 7, 9])).meta.clim;
 * ```
 *
 * @category Plot data
 */
export declare function acfPlotData(a: AcfResult): {
    /** The data layers to draw. */
    layers: {
        /** One bar per lag. */
        bars: {
            /** The lag. */
            lag: number;
            /** The autocorrelation at the lag. */
            acf: number;
        }[];
        /** The band at each lag. */
        band: {
            /** The lag. */
            lag: number;
            /** The lower limit of the band, minus the half-width. */
            lower: number;
            /** The upper limit of the band, the half-width. */
            upper: number;
        }[];
    };
    /** Labels for the axes and the band's half-width. */
    meta: {
        /** The x axis label. */
        xLabel: string;
        /** The y axis label. */
        yLabel: string;
        /** The half-width of the band. */
        clim: number;
    };
};
/**
 * Options for {@link forecastPlotData}.
 *
 * @category Plot data
 */
export interface ForecastPlotDataOptions {
    /** The time of the first observation. Default `1`. */
    start?: number;
    /** Observations per unit of time (12 for monthly data with yearly time). Default `1`. */
    frequency?: number;
}
/**
 * Plot data for a forecast fan, as forecast's `plot.forecast`: the observed series, the point forecasts and their
 * prediction intervals (one band per level, widest first), from a forecast of rStats.js ({@link forecast},
 * {@link forecastArima}, {@link forecastEts}, ...).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `history` (`x` = time, `y`); `mean` (`x`, `y`); `intervals` (`x`, `level`, `lower`, `upper`).
 *
 * @param history The observed time series used to produce the forecast.
 * @param fc The forecast result, including point forecasts and prediction intervals.
 * @param options The time of the first observation and the number of observations per time unit.
 * @example
 * ```ts
 * const y = [1, 3, 2, 5, 4, 6, 5, 8, 7, 9];
 * const d = forecastPlotData(y, forecast(arima(y, { order: [1, 0, 0] }), { h: 3 }), { start: 2000 });
 * d.layers.mean.map((r) => r.x); // [2010, 2011, 2012]
 * ```
 *
 * @category Plot data
 */
export declare function forecastPlotData(history: Sample, fc: ForecastResult, options?: ForecastPlotDataOptions): {
    /** The data layers to draw. */
    layers: {
        /** The observed series, one row per observation. */
        history: {
            /** The time of the observation. */
            x: number;
            /** The observed value. */
            y: number;
        }[];
        /** The point forecasts, one row per step ahead. */
        mean: {
            /** The time of the forecast. */
            x: number;
            /** The point forecast. */
            y: number;
        }[];
        /** The prediction intervals: one row per level (widest first) and step ahead. */
        intervals: {
            /** The time of the forecast. */
            x: number;
            /** The confidence level of the interval. */
            level: number;
            /** The lower limit of the interval. */
            lower: number;
            /** The upper limit of the interval. */
            upper: number;
        }[];
    };
    /** The title and the interval levels. */
    meta: {
        /** The plot title. */
        title: string;
        /** The levels of the prediction intervals, as given by the forecast. */
        levels: number[];
    };
};
