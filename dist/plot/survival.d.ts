import type { SurvfitCoxphResult } from "../models/survfitCoxph.js";
import type { SurvfitResult } from "../models/survival.js";
import { type CoxphFormulaResult } from "../models/coxph.js";
import type { CumincResult } from "../models/competingRisks.js";
import type { RocResult } from "../htest/roc.js";
/**
 * Options for {@link survPlotData}.
 *
 * @category Plot data
 */
export interface SurvPlotDataOptions {
    /**
     * What to plot: `"surv"` (default) the survival S(t); `"event"` the cumulative incidence 1 - S(t); `"cumhaz"` the
     * fit's cumulative hazard (no band); `"cloglog"` log(-log S(t)) against log t (as R's `fun`).
     */
    fun?: "surv" | "event" | "cumhaz" | "cloglog";
    /** Times of the risk table. Default: R's `pretty()` of 0 and the last time. */
    riskTimes?: readonly number[];
}
/**
 * The rows of a survival curve: one per change point of the step function (draw them as steps after each point:
 * Observable Plot's `curve: "step-after"`, Plotly's `line.shape: "hv"`).
 *
 * @category Plot data
 */
export interface SurvStepRow {
    [key: string]: number | string;
    /** The time. */
    x: number;
    /** The curve's value from this time on. */
    y: number;
    /** The lower confidence limit (NaN where there is none). */
    ymin: number;
    /** The upper confidence limit (NaN where there is none). */
    ymax: number;
    /** The stratum's label. */
    group: string;
}
/**
 * Plot data for Kaplan-Meier (or other) survival curves from {@link survfit} or {@link survfitCoxph}: the steps with
 * their confidence band, the censoring marks and a risk table. Each stratum starts at time 0 (or its first time if
 * that is negative) with S = 1, as R's `plot.survfit`.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `steps` (`x`, `y`, `ymin`, `ymax`, `group`); `censor` (`x`, `y`, `group`, `n`: the number censored);
 * `riskTable` (`x`, `group`, `nRisk`). Of a `survfitCoxph` result: one curve per `newdata` row (and stratum), the
 * groups named "curve 2" or "stratum, 2" where there is more than one.
 *
 * @param fit The survival-curve fit to represent.
 * @param options The curve scale and the times to display in the risk table.
 * @example
 * ```ts
 * const fit = survfit([5, 8, 12, 12, 20], [1, 0, 1, 1, 0]);
 * const { layers } = survPlotData(fit);
 * layers.steps[0]; // { x: 0, y: 1, ymin: 1, ymax: 1, group: "all" }
 * ```
 *
 * @category Plot data
 */
export declare function survPlotData(fit: SurvfitResult | SurvfitCoxphResult, options?: SurvPlotDataOptions): {
    /** The data layers to draw. */
    layers: {
        /** The step-function rows ({@link SurvStepRow}), grouped by stratum. */
        steps: SurvStepRow[];
        /** The censoring marks: one row per time with censored cases (`x`, `y` on the curve, `group`, `n` censored). */
        censor: Record<string, string | number>[];
        /** The risk table: one row per stratum and risk time (`x`, `group`, `nRisk`). */
        riskTable: Record<string, string | number>[];
    };
    /** Labels for the axes and the stratum names. */
    meta: {
        /** The x axis label. */
        xLabel: string;
        /** The y axis label, which depends on `fun`. */
        yLabel: string;
        /** The stratum labels, in order of first appearance. */
        groups: string[];
    };
};
/**
 * Plot data for cumulative incidence curves of competing risks from {@link cuminc}: one step function per group and
 * cause (as `plot.cuminc` of cmprsk), with the pointwise standard error.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layer `steps`: `x` (time), `y` (the estimate), `se` (the square root of its variance), `group` (the curve's name),
 * `cause`, `stratum`.
 *
 * @param fit The competing-risks cumulative incidence result whose group- and cause-specific curves are plotted.
 * @example
 * ```ts
 * cumincPlotData(cuminc([1, 2, 3, 4], [1, 2, 1, 0])).layers.steps;
 * ```
 *
 * @category Plot data
 */
export declare function cumincPlotData(fit: CumincResult): {
    /** The data layers to draw. */
    layers: {
        /** One row per curve and time (`x`, `y`, `se`, `group`, `cause`, `stratum`). */
        steps: {
            /** The time. */
            x: number;
            /** The estimated cumulative incidence at this time. */
            y: number;
            /** The standard error: the square root of the estimate's variance. */
            se: number;
            /** The curve's name. */
            group: string;
            /** The cause (event type) of the curve. */
            cause: string;
            /** The group (stratum) of the curve. */
            stratum: string;
        }[];
    };
    /** Labels for the axes. */
    meta: {
        /** The x axis label. */
        xLabel: string;
        /** The y axis label. */
        yLabel: string;
    };
};
/**
 * Plot data for an ROC curve from {@link roc}: the curve with false positive rate (1 - specificity) and sensitivity,
 * ordered for drawing as a line from (0, 0) to (1, 1), the chance diagonal, and the point of the largest Youden index
 * (sensitivity + specificity - 1; the first such point).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `curve` (`x` = 1 - specificity, `y` = sensitivity, `specificity`, `threshold`); `diagonal`; `best`.
 * `meta.auc` is the area under the curve.
 *
 * @param fit The ROC analysis result containing the curve, diagonal, and best Youden-index point.
 * @example
 * ```ts
 * const r = roc([0, 0, 1, 1, 0, 1], [0.1, 0.4, 0.35, 0.8, 0.2, 0.9]);
 * rocPlotData(r).meta.auc; // r.auc
 * ```
 *
 * @category Plot data
 */
export declare function rocPlotData(fit: RocResult): {
    /** The data layers to draw. */
    layers: {
        /** The ROC curve points, ordered by `x` then `y`. */
        curve: {
            /** The false positive rate, 1 - specificity. */
            x: number;
            /** The sensitivity (true positive rate). */
            y: number;
            /** The specificity at this threshold. */
            specificity: number;
            /** The cut-off value of the predictor at this point. */
            threshold: number;
        }[];
        /** The chance diagonal: the two end points (0, 0) and (1, 1). */
        diagonal: {
            /** The false positive rate of the point. */
            x: number;
            /** The sensitivity of the point. */
            y: number;
        }[];
        /** The point of the largest Youden index (empty if there are no points). */
        best: {
            /** The false positive rate, 1 - specificity. */
            x: number;
            /** The sensitivity. */
            y: number;
            /** The specificity. */
            specificity: number;
            /** The cut-off value of the predictor at this point. */
            threshold: number;
            /** The Youden index, sensitivity + specificity - 1. */
            youden: number;
        }[];
    };
    /** Labels for the axes and summaries of the fit. */
    meta: {
        /** The x axis label. */
        xLabel: string;
        /** The y axis label. */
        yLabel: string;
        /** The area under the curve. */
        auc: number;
        /** The direction used by the fit (`"<"` or `">"`). */
        direction: import("../htest/roc.js").RocDirection;
    };
};
/**
 * Options for {@link survTableData}.
 *
 * @category Plot data
 */
export interface SurvTableDataOptions {
    /** The times of the table. Default: R's `pretty()` of 0 and the last time. */
    times?: readonly number[];
}
/**
 * The tables under a survival plot (survminer's risk table, cumulative events and cumulative censored, read off the
 * fit as R's `summary(fit, times, extend = TRUE)`): per stratum and time, the number at risk at the time, the events
 * and censored in the interval since the time before (`nEvent`, `nCensor`, as summary.survfit's) and their running
 * totals (`cumEvent`, `cumCensor`, survminer's cumulative tables), the share of the stratum's start at risk, and the
 * survival, its limits and the cumulative hazard at the time.
 * Not an R function. survminer draws these tables without returning them.
 *
 * Layer `rows`: `x` (time), `group`, `nRisk`, `pctRisk` (percent of the stratum's number at the start), `nEvent`,
 * `nCensor`, `cumEvent`, `cumCensor`, `surv`, `lower`, `upper`, `cumhaz`.
 *
 * @param fit The survival-curve fit from which to calculate the risk and event tables.
 * @param options The times at which to report the risk and event table.
 * @example
 * ```ts
 * const fit = survfit([5, 8, 12, 12, 20], [1, 0, 1, 1, 0]);
 * survTableData(fit, { times: [0, 10, 20] }).layers.rows.map((r) => r.nRisk); // [5, 3, 1]
 * ```
 *
 * @category Plot data
 */
export declare function survTableData(fit: SurvfitResult | SurvfitCoxphResult, options?: SurvTableDataOptions): {
    /** The data layers to draw. */
    layers: {
        /** One row per stratum and time. */
        rows: Record<string, string | number>[];
    };
    /** Labels and the table's settings. */
    meta: {
        /** The x axis label. */
        xLabel: string;
        /** The stratum labels, in order of first appearance. */
        groups: string[];
        /** The times of the table, sorted. */
        times: number[];
    };
};
/**
 * Plot data for a forest plot of the hazard ratios of a Cox model from a formula ({@link coxph}), as survminer's
 * `ggforest`: one row per coefficient with its hazard ratio, confidence limits and p-value, and for a factor a row for
 * its reference level (hazard ratio 1, no limits), with the number of rows of each level (of the rows used). A factor
 * with other contrasts than treatment contrasts has no reference level: one row per coefficient.
 * Not an R function. ggforest draws these values without returning them.
 *
 * Layer `rows`: `term`, `level` (`""` for a numeric covariate), `coef` (the coefficient's name, `""` for a reference),
 * `n`, `estimate` (the hazard ratio), `lower`, `upper`, `pValue`, `reference`.
 *
 * @param fit The formula-based Cox proportional hazards fit whose hazard ratios and confidence limits are plotted.
 * @example
 * ```ts
 * const d = { time: [5, 3, 8, 1, 9, 4, 7, 2], status: [1, 1, 0, 1, 0, 1, 1, 1], g: ["a", "b", "a", "b", "a", "b", "a", "b"] };
 * coxphForestData(coxph("Surv(time, status) ~ g", d)).layers.rows.map((r) => r.level); // ["a", "b"]
 * ```
 *
 * @category Plot data
 */
export declare function coxphForestData(fit: CoxphFormulaResult): {
    /** The data layers to draw. */
    layers: {
        /** One row per coefficient, plus one per reference level of a factor. */
        rows: Record<string, string | number | boolean>[];
    };
    /** Labels and counts of the fit. */
    meta: {
        /** The x axis label. */
        xLabel: string;
        /** Always `true`: the hazard ratio axis is meant to be drawn on a log scale. */
        log: boolean;
        /** The number of events in the fit. */
        nevent: number;
        /** The number of rows used in the fit. */
        n: number;
    };
};
