import { type RmaMvResult } from "./rmaMv.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** Which component of an {@link rmaMv} fit: its kind and its 1-based number.
 * @category Meta-analysis
 */
export interface RmaMvComponent {
    /** The number of a sigma^2 component. */
    sigma2?: number;
    /** The number of a tau^2 component. */
    tau2?: number;
    /** The number of a rho component. */
    rho?: number;
    /** The number of a gamma^2 component. */
    gamma2?: number;
    /** The number of a phi component. */
    phi?: number;
}
type Group = keyof RmaMvComponent;
/** Options for {@link profileRmaMv}.
 * @category Meta-analysis
 */
export interface ProfileRmaMvOptions extends RmaMvComponent {
    /**
     * The range of the component. Default: R's, a variance from est / 4 to max(4 est, 0.1), a correlation est +- 0.5
     * within +-0.99999 (CAR's within [0, 0.99999]), a spatial range from est / 2 to 2 est. The 0.1 does not follow the
     * scale of the data: for effect sizes on a small scale (tau2 near 1e-6) give the range here, or the steps will miss
     * the peak.
     */
    xlim?: readonly [number, number];
    /** The number of values from xlim[0] to xlim[1] (default 20), or the values themselves. */
    steps?: number | readonly number[];
}
/** Result of {@link profileRmaMv}.
 * @category Meta-analysis
 */
export interface ProfileRmaMvResult extends DataUsageResult {
    /** The kind of component profiled. */
    component: Group;
    /** The 1-based number of the component. */
    index: number;
    /** The values of the component at which the likelihood was evaluated. */
    x: number[];
    /** The maximised (restricted) log-likelihood at each value of x (NaN where the refit failed, or where no
     * correlation matrix of the model has this value). */
    ll: number[];
    /** The estimate of the component in the fit. */
    estimate: number;
    /** The (restricted) log-likelihood of the fit, the maximum. */
    llMax: number;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit. metafor gives none
     * of its own here (experiments/check134-C2-rma.json).
     */
    warnings: string[];
}
/**
 * The profile of the (restricted) log-likelihood of an {@link rmaMv} fit over one variance or correlation component
 * (the other components and the coefficients maximised at each value). Equivalent to `metafor::profile.rma.mv()` in R.
 * One component at a time.
 *
 * With several other components the likelihood is maximised by a full search at every 7th value or so and followed from both sides at the
 * others: where the curve of a second maximum rises above the first one between two such values only, points there are too low
 * (in random comparisons 2 of about 1600 points). The fit of rmaMv with the component fixed is the full search.
 *
 * @param fit A fit of {@link rmaMv}.
 * @param options The component (`sigma2: 1`, `tau2: 2`, `rho: 1`, ...), the range and the steps.
 * @returns The values of the component and the maximised log-likelihoods.
 * @category Meta-analysis
 */
export declare function profileRmaMv(fit: RmaMvResult, options: ProfileRmaMvOptions): ProfileRmaMvResult;
/** Options for {@link confintRmaMv}.
 * @category Meta-analysis
 */
export interface ConfintRmaMvOptions extends RmaMvComponent {
    /** Confidence level in percent (default: the fit's); as metafor, a value in (0.5, 1) is a proportion and one in (0, 0.5] an alpha. */
    level?: number;
}
/** Result of {@link confintRmaMv}: one row per component.
 * @category Meta-analysis
 */
export interface ConfintRmaMvResult extends DataUsageResult {
    /** One row per component. */
    random: {
        /** The name of the component (the kind, with .n when the kind has several). */
        component: string;
        /** The estimate of the component. */
        estimate: number;
        /** The lower bound of the confidence interval. */
        "ci.lb": number;
        /** The upper bound of the confidence interval. */
        "ci.ub": number;
        /** The square roots of the estimate, the lower and the upper bound (variance components only). */
        sqrt?: [number, number, number];
    }[];
    /** The confidence level in percent. */
    level: number;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit. metafor gives none
     * of its own here (experiments/check134-C2-rma.json).
     */
    warnings: string[];
}
/**
 * Profile-likelihood confidence intervals of the variance and correlation components of an {@link rmaMv} fit: the
 * values where the profiled (restricted) log-likelihood is qchisq(level, 1) / 2 below its maximum, or the bound of the
 * parameter space (a variance or a spatial range: 0 and Inf; a correlation: -1 and 1, CAR's 0 and 1, narrower beside
 * fixed correlations with which not every value gives a correlation matrix). Equivalent to
 * `metafor::confint.rma.mv()` in R. R's interval of a spatial range ends at est / 10 and 10 est, where its search
 * stops. Of a spatial term, an upper limit is Inf where the profile is still above the cut at the largest value that rmaMv uses.
 *
 * @param fit A fit of {@link rmaMv}.
 * @param options One component (`sigma2: 1`, ...; default all estimated ones) and the level.
 * @returns The estimate and the interval of each component (and of the square roots of the variances).
 * @category Meta-analysis
 */
export declare function confintRmaMv(fit: RmaMvResult, options?: ConfintRmaMvOptions): ConfintRmaMvResult;
export {};
