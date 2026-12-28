import { type LevelsOption } from "../internal/levels.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link rmst2}.
 *
 * @category Survival analysis
 */
export interface Rmst2Options {
    /** Restriction time. Defaults to the largest follow-up time allowed by both arms. */
    tau?: number;
    /** Numeric covariates, one row per observation. A vector is treated as one column; rows with missing values are omitted. */
    covariates?: readonly number[] | readonly (readonly number[])[];
    /** Optional names of matrix columns; a vector is named "covariates", an unnamed matrix has empty names. */
    covariateNames?: readonly string[];
    /** Confidence level. Default 0.95. */
    confLevel?: number;
    /**
     * The values of the inputs in order, as R's `factor(x, levels = ...)` (values matched by their text, so `1` and `"1"`
     * are one value; the empty string is missing): `status: [<censored value>, <event value>]` and `arm: [<arm 0
     * value>, <arm 1 value>]` (survRM2 with the data recoded to 0/1). Any value not listed and not missing is then an
     * error. Without it, the codings described for `status` and `arm` apply.
     */
    levels?: LevelsOption;
}
/** An estimate, its standard error and a two-sided confidence interval. */
/**
 * An RMST or RMTL estimate with its standard error and confidence interval.
 *
 * @category Survival analysis
 */
export interface RmstEstimate {
    /** Restricted mean or restricted mean time lost. */
    estimate: number;
    /** Greenwood or sandwich standard error. */
    se: number;
    /** Two-sided confidence interval. */
    confInt: [number, number];
}
/** A between-arm difference or ratio with its confidence interval and two-sided p-value. */
/**
 * A between-arm contrast with its confidence interval and p-value.
 *
 * @category Survival analysis
 */
export interface RmstContrast {
    /** Difference (arm 1 minus arm 0) or ratio (arm 1 divided by arm 0). */
    estimate: number;
    /** Two-sided confidence interval. */
    confInt: [number, number];
    /** Two-sided normal-tail p-value. */
    pValue: number;
}
/** Coefficient estimates and robust Wald inference for an adjusted model. */
/**
 * Coefficient estimates and robust Wald inference for an adjusted RMST model.
 *
 * @category Survival analysis
 */
export interface RmstCoefficientTable {
    /** Intercept, treatment indicator and covariate names. */
    names: string[];
    /** Model coefficients (log-scale coefficients for ratio models). */
    estimate: number[];
    /** Robust standard errors of the coefficients. */
    se: number[];
    /** Wald statistics, estimate / se. */
    z: number[];
    /** Two-sided normal-tail p-values of `z`. */
    pValue: number[];
    /** Confidence limits: coefficient scale for the difference model, exponentiated scale for ratio models. */
    confInt: [number[], number[]];
}
/**
 * Result of {@link rmst2}.
 *
 * @category Survival analysis
 */
export interface Rmst2Result extends DataUsageResult {
    /** Restriction time used in the analysis. */
    tau: number;
    /** Whether tau was selected from the follow-up times. */
    tauDefault: boolean;
    /** Confidence level. */
    confLevel: number;
    /** Warnings, each distinct message once. */
    warnings: string[];
    /** Unadjusted per-arm estimates; omitted when covariate adjustment is requested. */
    arm1?: {
        /** Restricted mean survival time of arm 1. */
        rmst: RmstEstimate;
        /** Restricted mean time lost of arm 1 (tau less the restricted mean survival time). */
        rmtl: RmstEstimate;
    };
    /** Unadjusted per-arm estimates for arm 0; omitted when covariate adjustment is requested. */
    arm0?: {
        /** Restricted mean survival time of arm 0. */
        rmst: RmstEstimate;
        /** Restricted mean time lost of arm 0 (tau less the restricted mean survival time). */
        rmtl: RmstEstimate;
    };
    /** Unadjusted difference of the restricted mean survival times (arm 1 minus arm 0). */
    difference: RmstContrast;
    /** Unadjusted ratio of the restricted mean survival times (arm 1 over arm 0). */
    ratio: RmstContrast;
    /** Unadjusted ratio of the restricted mean times lost (arm 1 over arm 0). */
    rmtlRatio: RmstContrast;
    /** Covariate-adjusted between-arm contrasts, present when covariates are supplied. */
    adjusted?: {
        /** Adjusted difference of the restricted mean survival times. */
        difference: RmstContrast;
        /** Adjusted ratio of the restricted mean survival times. */
        ratio: RmstContrast;
        /** Adjusted ratio of the restricted mean times lost. */
        rmtlRatio: RmstContrast;
    };
    /** Coefficient estimates, robust standard errors and Wald tests for the three adjusted models. */
    coefficients?: {
        /** The model for the difference of the restricted mean survival times. */
        difference: RmstCoefficientTable;
        /** The model for the ratio of the restricted mean survival times. */
        ratio: RmstCoefficientTable;
        /** The model for the ratio of the restricted mean times lost. */
        rmtlRatio: RmstCoefficientTable;
    };
}
/**
 * Restricted mean survival time (RMST), restricted mean time lost (RMTL), and their between-arm contrasts.
 * Implements the unadjusted Kaplan-Meier estimators and Tian, Zhao & Wei's adjusted estimating equations.
 * Equivalent to `survRM2::rmst2()` in R.
 *
 * @param time Follow-up times.
 * @param status The event indicator, coded as R's `Surv()` reads it within each arm: 0/1 (1 an event), 1/2 (2 an event;
 *   the coding when the arm's largest value is 2) or true/false (true an event). Values no coding defines are omitted
 *   with a warning (as survRM2). The default tau reads the events with the same coding (survRM2 counts a 1 as an event
 *   there, also in a 1/2-coded arm). With `levels.status`, any two values.
 * @param arm Treatment indicator (0 or 1; booleans are also accepted; with `levels.arm`, any two values).
 * @param options Restriction time, covariates, optional matrix column names and confidence level.
 * @returns Per-arm RMST/RMTL estimates and between-arm contrasts; adjusted contrasts and coefficient tables are added
 * when covariates are supplied.
 *
 * Rows with missing time, status, arm, or covariates are omitted. Negative follow-up times, non-positive tau, tau below
 * the first retained observation, and tau above its default upper bound are errors.
 * @example
 * ```ts
 * const r = rmst2([1,2,3,4,5,6,1.5,2.5,3.5,4.5,7,8],
 *   [1,0,1,1,0,1,1,1,0,1,1,0], [1,1,1,1,1,1,0,0,0,0,0,0]);
 * r.tau; // 8
 * r.arm1?.rmst.estimate; // 4.125
 * r.arm0?.rmst.estimate; // 5
 * r.difference.estimate; // -0.875
 * ```
 * @category Survival analysis
 */
export declare function rmst2(time: readonly number[], status: readonly (number | string | boolean | null)[], arm: readonly (number | string | boolean | null)[], options?: Rmst2Options): Rmst2Result;
