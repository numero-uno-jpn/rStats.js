import { type Warnings } from "../internal/warnings.js";
/**
 * Names of the families of R's stats.
 *
 * @category Generalized linear models
 */
export type GlmFamilyName = "gaussian" | "binomial" | "quasibinomial" | "poisson" | "quasipoisson" | "Gamma" | "inverse.gaussian" | "quasi" | "negative.binomial";
/**
 * Names of the links of R's stats (`make.link`).
 *
 * @category Generalized linear models
 */
export type GlmLinkName = "identity" | "log" | "inverse" | "logit" | "probit" | "cauchit" | "cloglog" | "sqrt" | "1/mu^2";
/**
 * A link: one of R's named links or a power link `mu^power` (R's `power(lambda)`; `power <= 0` is the log link).
 *
 * @category Generalized linear models
 */
export type GlmLink = GlmLinkName | {
    /** The exponent lambda of the power link (R's `power(lambda)`). */
    power: number;
};
/**
 * Variance functions of the `quasi` family.
 *
 * @category Generalized linear models
 */
export type QuasiVariance = "constant" | "mu(1-mu)" | "mu" | "mu^2" | "mu^3";
/**
 * A family with its link (and, for `quasi`, its variance function), as R's family objects such as `quasi(link = "log", variance = "mu^2")`.
 *
 * @category Generalized linear models
 */
export interface GlmFamilySpec {
    /** The family's name, such as `"binomial"`. */
    family: GlmFamilyName;
    /** The link: any named link (for `quasi`, one of its own list). Default: the family's default link. */
    link?: GlmLink;
    /** Variance function of `quasi`. Default `"constant"`. */
    variance?: QuasiVariance;
    /**
     * The shape of `"negative.binomial"` (MASS's `negative.binomial(theta)`): the variance is mu + mu^2 / theta.
     * Positive; `Infinity` is the Poisson limit.
     */
    theta?: number;
    /**
     * Set on the fits of `glmNb`: theta was estimated by maximum likelihood, and the dispersion is 1 (R's class
     * `negbin`). Without it the dispersion of a negative binomial `glm` is estimated, as R's `summary.glm` does.
     */
    thetaEstimated?: boolean;
}
/** A link resolved to its functions. */
export interface LinkFunctions {
    name: string;
    /** eta = g(mu) */
    link(mu: number): number;
    /** mu = g^-1(eta) */
    linkinv(eta: number): number;
    /** d mu / d eta */
    muEta(eta: number): number;
    /** Whether a linear predictor is in the domain of the inverse link */
    etaOk(eta: number): boolean;
    /**
     * d mu/d eta = c mu^a for mu > 0 (identity, log, inverse, sqrt, 1/mu^2 and the power links): the working weights
     * and residuals in that form where the direct one overflows or underflows (see irls in glm.ts)
     */
    muPower?: {
        c: number;
        a: number;
    };
    /**
     * 1 - g^-1(eta) without the cancellation of 1 - mu (the binomial links): the working residuals of rows fitted near 1
     * (see glm.ts, reportedWorkingResidual)
     */
    linkinvComplement?(eta: number): number;
}
/** A family resolved to its functions (the counterpart of R's family object). */
export interface Family extends LinkFunctions {
    family: GlmFamilyName;
    /** For quasi: the variance function's name */
    varianceName: QuasiVariance | undefined;
    variance(mu: number): number;
    muOk(mu: number): boolean;
    /** Deviance contribution of one observation with prior weight w */
    devContribution(y: number, mu: number, w: number): number;
    /** Whether the dispersion is fixed at 1 (binomial and poisson) */
    fixedDispersion: boolean;
    /** The variance function is mu^varPower (gaussian 0, poisson 1, Gamma 2, inverse.gaussian 3 and their quasi) */
    varPower?: number;
    /** negative.binomial: its shape theta */
    theta?: number;
}
/**
 * The log density of the negative binomial with mean mu and shape theta at y; for a y that is not an integer (R's
 * dnbinom gives 0 with a warning) the same formula with gamma functions, so that the likelihood stays finite
 */
export declare function negativeBinomialLogDensity(y: number, theta: number, mu: number): number;
/** Resolves a family name or specification (and a link given separately) to its functions */
export declare function makeFamily(family: GlmFamilyName | GlmFamilySpec, link?: GlmLink): Family;
/** The response after the family has read it, with the prior weights, the starting means and the binomial sizes */
export interface PreparedResponse {
    y: number[];
    weights: number[];
    mustart: number[];
    /** Binomial sizes (s + f for a two-column response, 1 otherwise); undefined for the other families */
    size: number[] | undefined;
}
/**
 * Checks the response and computes the starting means (R's family initialize). `y` is a vector or, for the binomial
 * families, rows (successes, failures). `hasStart`: starting values were given, so the gaussian check of the
 * starting means is skipped.
 */
export declare function prepareResponse(fam: Family, y: number[] | number[][], prior: number[], hasStart: boolean, warnings: Warnings): PreparedResponse;
/** The family's AIC before the 2 rank term (R's family$aic); NaN for the quasi families */
export declare function familyAic(fam: Family, y: number[], mu: number[], w: number[], size: number[] | undefined, dev: number, warnings: Warnings): number;
