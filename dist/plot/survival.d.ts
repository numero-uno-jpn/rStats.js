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
    /** The lower and upper confidence limits (NaN where there are none). */
    ymin: number;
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
 * `riskTable` (`x`, `group`, `nRisk`).
 *
 * @example
 * ```ts
 * const fit = survfit([5, 8, 12, 12, 20], [1, 0, 1, 1, 0]);
 * const { layers } = survPlotData(fit);
 * layers.steps[0]; // { x: 0, y: 1, ymin: 1, ymax: 1, group: "all" }
 * ```
 *
 * @category Plot data
 */
export declare function survPlotData(fit: SurvfitResult, options?: SurvPlotDataOptions): {
    layers: {
        steps: SurvStepRow[];
        censor: Record<string, string | number>[];
        riskTable: Record<string, string | number>[];
    };
    meta: {
        xLabel: string;
        yLabel: string;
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
 * @example
 * ```ts
 * cumincPlotData(cuminc([1, 2, 3, 4], [1, 2, 1, 0])).layers.steps;
 * ```
 *
 * @category Plot data
 */
export declare function cumincPlotData(fit: CumincResult): {
    layers: {
        steps: {
            x: number;
            y: number;
            se: number;
            group: string;
            cause: string;
            stratum: string;
        }[];
    };
    meta: {
        xLabel: string;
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
 * @example
 * ```ts
 * const r = roc([0, 0, 1, 1, 0, 1], [0.1, 0.4, 0.35, 0.8, 0.2, 0.9]);
 * rocPlotData(r).meta.auc; // r.auc
 * ```
 *
 * @category Plot data
 */
export declare function rocPlotData(fit: RocResult): {
    layers: {
        curve: {
            x: number;
            y: number;
            specificity: number;
            threshold: number;
        }[];
        diagonal: {
            x: number;
            y: number;
        }[];
        best: {
            x: number;
            y: number;
            specificity: number;
            threshold: number;
            youden: number;
        }[];
    };
    meta: {
        xLabel: string;
        yLabel: string;
        auc: number;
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
 * @example
 * ```ts
 * const fit = survfit([5, 8, 12, 12, 20], [1, 0, 1, 1, 0]);
 * survTableData(fit, { times: [0, 10, 20] }).layers.rows.map((r) => r.nRisk); // [5, 3, 1]
 * ```
 *
 * @category Plot data
 */
export declare function survTableData(fit: SurvfitResult, options?: SurvTableDataOptions): {
    layers: {
        rows: Record<string, string | number>[];
    };
    meta: {
        xLabel: string;
        groups: string[];
        times: number[];
    };
};
/**
 * Plot data for a forest plot of the hazard ratios of a Cox model from a formula ({@link coxph}), as survminer's
 * `ggforest`: one row per coefficient with its hazard ratio, confidence limits and p-value, and for a factor a row for
 * its reference level (hazard ratio 1, no limits), with the number of rows of each level (of the rows used).
 * Not an R function. ggforest draws these values without returning them.
 *
 * Layer `rows`: `term`, `level` (`""` for a numeric covariate), `coef` (the coefficient's name, `""` for a reference),
 * `n`, `estimate` (the hazard ratio), `lower`, `upper`, `pValue`, `reference`.
 *
 * @example
 * ```ts
 * const d = { time: [5, 3, 8, 1, 9, 4, 7, 2], status: [1, 1, 0, 1, 0, 1, 1, 1], g: ["a", "b", "a", "b", "a", "b", "a", "b"] };
 * coxphForestData(coxph("Surv(time, status) ~ g", d)).layers.rows.map((r) => r.level); // ["a", "b"]
 * ```
 *
 * @category Plot data
 */
export declare function coxphForestData(fit: CoxphFormulaResult): {
    layers: {
        rows: Record<string, string | number | boolean>[];
    };
    meta: {
        xLabel: string;
        log: boolean;
        nevent: number;
        n: number;
    };
};
