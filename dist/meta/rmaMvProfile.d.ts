import { type RmaMvResult } from "./rmaMv.js";
/** Which component of an {@link rmaMv} fit: its kind and its 1-based number.
 * @category Meta-analysis
 */
export interface RmaMvComponent {
    sigma2?: number;
    tau2?: number;
    rho?: number;
    gamma2?: number;
    phi?: number;
}
type Group = keyof RmaMvComponent;
/** Options for {@link profileRmaMv}.
 * @category Meta-analysis
 */
export interface ProfileRmaMvOptions extends RmaMvComponent {
    /**
     * The range of the component. Default: R's, a variance from est / 4 to max(4 est, 0.1), a correlation est +- 0.5
     * within +-0.99999. The 0.1 does not follow the scale of the data: for effect sizes on a small scale (tau2 near
     * 1e-6) give the range here, or the steps will miss the peak.
     */
    xlim?: readonly [number, number];
    /** The number of values from xlim[0] to xlim[1] (default 20), or the values themselves. */
    steps?: number | readonly number[];
}
/** Result of {@link profileRmaMv}.
 * @category Meta-analysis
 */
export interface ProfileRmaMvResult {
    component: Group;
    index: number;
    x: number[];
    ll: number[];
    estimate: number;
    llMax: number;
}
/**
 * The profile of the (restricted) log-likelihood of an {@link rmaMv} fit over one variance or correlation component
 * (the other components and the coefficients maximised at each value). Equivalent to `metafor::profile.rma.mv()` in R.
 * One component at a time.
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
    /** Confidence level in percent (default: the fit's). */
    level?: number;
}
/** Result of {@link confintRmaMv}: one row per component.
 * @category Meta-analysis
 */
export interface ConfintRmaMvResult {
    random: {
        component: string;
        estimate: number;
        "ci.lb": number;
        "ci.ub": number;
        sqrt?: [number, number, number];
    }[];
    level: number;
}
/**
 * Profile-likelihood confidence intervals of the variance and correlation components of an {@link rmaMv} fit: the
 * values where the profiled (restricted) log-likelihood is qchisq(level, 1) / 2 below its maximum, or the bound of the
 * parameter space. Equivalent to `metafor::confint.rma.mv()` in R.
 *
 * @param fit A fit of {@link rmaMv}.
 * @param options One component (`sigma2: 1`, ...; default all estimated ones) and the level.
 * @returns The estimate and the interval of each component (and of the square roots of the variances).
 * @category Meta-analysis
 */
export declare function confintRmaMv(fit: RmaMvResult, options?: ConfintRmaMvOptions): ConfintRmaMvResult;
export {};
