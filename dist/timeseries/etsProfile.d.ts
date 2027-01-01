/** What is fitted: the model, the smoothing parameters held fixed, and the criterion. */
export interface ProfileModel {
    /** Multiplicative errors. */
    mult: boolean;
    trend: boolean;
    damped: boolean;
    /** The seasonal period; 1 without a season. */
    m: number;
    fixed: {
        alpha?: number;
        beta?: number;
        gamma?: number;
        phi?: number;
    };
    /** The likelihood, or the mean squared one-step error. */
    criterion: "lik" | "mse";
}
/** The estimates: the initial seasonal states are the m - 1 most recent, the newest first. */
export interface ProfileFit {
    alpha: number;
    beta: number;
    gamma: number;
    phi: number;
    l: number;
    b: number;
    s: number[];
}
/**
 * Whether the discount matrix is stable, the same decision as ets's `admissible`: with
 * Q(z) = (z - 1)(z - phi) + alpha (z - phi) + phi beta z (without a trend z - 1 + alpha) its polynomial is
 * (z^m - 1) Q(z) + gamma (z - 1)(z - phi), divided by z - 1 with a season. `p` and `q`: room for m + 3 values.
 */
export declare function stable(m: number, trend: boolean, al: number, be: number, ga: number, ph: number, p: Float64Array, q: Float64Array): boolean;
/** The best fit of the model, or null where no parameters give one (positive means with multiplicative errors). */
export declare function profileFit(y: Float64Array, model: ProfileModel): ProfileFit | null;
