import type { Alternative } from "./types.js";
/**
 * Options for {@link wpRmanova}. Exactly one of `n`, `f` and `power` is left out (or `null`) and is solved for.
 *
 * @category Effect sizes and power
 */
export interface WpRmanovaOptions {
    /** The sample size (the total over the groups). */
    n?: number | null;
    /** The number of groups. */
    ng: number;
    /** The number of measurements. */
    nm: number;
    /** Cohen's effect size f. */
    f?: number | null;
    /** The nonsphericity correction coefficient, in [1/(nm − 1), 1]. Default 1 (sphericity). */
    nscor?: number;
    /** The significance level. Default 0.05. */
    alpha?: number;
    /** The power. */
    power?: number | null;
    /** The effect tested: 0 (default) the between effect, 1 the within effect, 2 the interaction. */
    type?: 0 | 1 | 2;
}
/**
 * Result of {@link wpRmanova}: R's fields.
 *
 * @category Effect sizes and power
 */
export interface WpRmanovaResult {
    /** The sample size. */
    n: number;
    /** The effect size f. */
    f: number;
    /** The number of groups. */
    ng: number;
    /** The number of measurements. */
    nm: number;
    /** The nonsphericity correction coefficient. */
    nscor: number;
    /** The significance level. */
    alpha: number;
    /** The power. */
    power: number;
    /** The effect tested: "Power analysis for between-effect test", "... within-effect test" or "... interaction-effect test". */
    note: string;
    /** "Repeated-measures ANOVA analysis". */
    method: string;
    /** WebPower's page on the method. */
    url: string;
}
/**
 * Power of the F tests of a repeated-measures analysis of variance (the between effect, the within effect, or their
 * interaction), or the sample size or effect size for a given power. Equivalent to `WebPower::wp.rmanova()` in R.
 *
 * The power is that of a noncentral F with noncentrality f² n nscor and the degrees of freedom of the effect:
 * ng − 1 and n − ng (between, type 0, the default), (nm − 1) nscor and (n − ng)(nm − 1) nscor (within, type 1),
 * (ng − 1)(nm − 1) nscor and (n − ng)(nm − 1) nscor (interaction, type 2). As in WebPower, the nonsphericity
 * correction nscor scales the noncentrality of the between effect too. The help's description calls the within effect
 * the default; its argument list and its outputs make it the between effect, which is followed here.
 *
 * Exactly one of `n`, `f` and `power` is left out and solved for, to the precision of the doubles (WebPower's solved
 * values carry uniroot's tolerance, about 1e-4). Scalars only (a power curve is a map over the values). Unlike R, a
 * degenerate design is an error naming the cause: one group for the between effect or the interaction (R's NaN with
 * a warning from qf), n ≤ ng, nm < 2, or nscor outside [1/(nm − 1), 1].
 *
 * @example
 * ```ts
 * wpRmanova({ n: 30, ng: 3, nm: 4, f: 0.36, nscor: 0.7 }).power; // 0.26741666 (R's noncentral pf: 0.2674166631)
 * wpRmanova({ ng: 3, nm: 4, f: 0.36, nscor: 0.7, power: 0.8 }).n; // 109.25
 * ```
 *
 * @param options See {@link WpRmanovaOptions}; specifies the repeated-measures ANOVA design, effect size, and target power or sample size.
 * @category Effect sizes and power
 */
export declare function wpRmanova(options: WpRmanovaOptions): WpRmanovaResult;
/**
 * Options for {@link wpCorrelation}. Exactly one of `n`, `r`, `power` and `alpha` is left out (`alpha` only as
 * `null`, having a default) and is solved for.
 *
 * @category Effect sizes and power
 */
export interface WpCorrelationOptions {
    /** The sample size. */
    n?: number | null;
    /** The correlation under the alternative. */
    r?: number | null;
    /** The power. */
    power?: number | null;
    /** The number of variables partialled out. Default 0. */
    p?: number;
    /** The correlation under the null hypothesis. Default 0. */
    rho0?: number;
    /** The significance level. Default 0.05; `null` to solve for it. */
    alpha?: number | null;
    /** `"two.sided"` (default), `"less"` or `"greater"`. */
    alternative?: Alternative | (string & {});
}
/**
 * Result of {@link wpCorrelation}: R's fields.
 *
 * @category Effect sizes and power
 */
export interface WpCorrelationResult {
    /** The sample size. */
    n: number;
    /** The correlation. */
    r: number;
    /** The significance level. */
    alpha: number;
    /** The power. */
    power: number;
    /** The alternative hypothesis. */
    alternative: Alternative;
    /** "Power for correlation". */
    method: string;
    /** WebPower's page on the method. */
    url: string;
}
/**
 * Power of the test of a (partial) correlation by Fisher's z transformation with finite-sample terms, or the sample
 * size, correlation or significance level for a given power. Equivalent to `WebPower::wp.correlation()` in R.
 *
 * With m = n − 1 − p and d = n − 3 − p (p variables partialled out), the statistic is normal with mean
 * μ = √d [atanh(r) + (r/(2m)) {1 + (5 + r²)/(4m) + (11 + 2r² + 3r⁴)/(8m²)} − atanh(ρ0) − ρ0/(2m)] and standard
 * deviation s = √((d/m) [1 + (4 − r²)/(2m) + (22 − 6r² − 3r⁴)/(6m²)]); the power is Φ((μ − z_{1−α})/s) for
 * `"greater"`, Φ((−μ − z_{1−α})/s) for `"less"`, and the sum of both with z_{1−α/2} for `"two.sided"`. With
 * `rho0` 0 the two-sided case takes (and returns) the absolute value of r; with another `rho0` the sign of r counts
 * (WebPower takes |r| there as well, so that r = −0.5 against rho0 = 0.3 gets the power of r = 0.5). As in WebPower, the power under the null (r = ρ0) is not exactly alpha.
 *
 * Exactly one of `n`, `r`, `power` and `alpha` is left out and solved for, to the precision of the doubles, on
 * WebPower's ranges: n in (4 + p, 1e7), r in (0, 1) two-sided and (−1, 1) one-sided (two-sided with `rho0` ≠ 0, where
 * (0, 1) has no single solution, the r beyond `rho0`, on the side away from 0; a second r on the other side of `rho0`
 * can have the same power, as 0.143 beside the 0.742 returned for n 50, rho0 0.5 and power 0.8, and is not returned), alpha in (0, 1) (WebPower's
 * solved values carry uniroot's tolerance, about 1e-4). Scalars only. n below 4 is an error as in R; |r| = 1 gives the
 * limit of the power (1, or 0 on the other side), as R; unlike R, |r| > 1, |rho0| ≥ 1 and n ≤ 3 + p are errors naming
 * the cause.
 *
 * @example
 * ```ts
 * wpCorrelation({ n: 50, r: 0.3 }).power; // 0.5728731098934509
 * wpCorrelation({ r: 0.3, power: 0.8 }).n; // 83.9493
 * ```
 *
 * @param options See {@link WpCorrelationOptions}; specifies the correlation effect, sample size, and target power or significance level.
 * @category Effect sizes and power
 */
export declare function wpCorrelation(options?: WpCorrelationOptions): WpCorrelationResult;
