/**
 * Options for {@link selectionDesign}.
 *
 * @category Effect sizes and power
 */
export interface SelectionDesignOptions {
    /** The response rate of the k − 1 inferior arms. */
    p: number;
    /** The difference D of the best arm's response rate, p + D. */
    D: number;
    /** The number of arms (at least 2). */
    k: number;
    /** The number of patients per arm: given, the probability of a correct selection is computed. */
    n?: number;
    /**
     * The target probability of a correct selection when `n` is left out: the smallest n reaching it is found. Default
     * 0.90.
     */
    probability?: number;
    /** The largest n tried when solving for n. Default 10000. */
    nMax?: number;
}
/**
 * Result of {@link selectionDesign}.
 *
 * @category Effect sizes and power
 */
export interface SelectionDesignResult {
    /** The number of patients per arm. */
    n: number;
    /** The probability of selecting the best arm with n patients per arm. */
    probability: number;
    /** The target probability when n was solved for, else `null`. */
    target: number | null;
    /** The response rate of the inferior arms. */
    p: number;
    /** The difference of the best arm's response rate. */
    D: number;
    /** The number of arms. */
    k: number;
    /** Description of the calculation. */
    method: string;
}
/**
 * The randomized phase II selection design (Simon, Wittes and Ellenberg 1985): k arms of n patients each, k − 1 with
 * response rate p and the best with p + D; the arm with the most responses is selected, ties broken at random. Gives
 * the probability of selecting the best arm for a given n, or the smallest n ≥ 1 whose probability reaches the target
 * (default 0.90).
 *
 * Not an R function. EZR's selection design counts the tie in which no arm has a response as a failure; here it is
 * broken at random like every other tie, as in the paper.
 *
 * The probability is Σ_x P(X* = x) Σ_j C(k−1, j) P(X = x)^j P(X < x)^(k−1−j) / (j + 1), a sum over the best arm's
 * number of responses (exact, not by simulation). It need not increase with n at every step, so n is the first
 * that reaches the target, found by trying n = 1, 2, ... up to `nMax`.
 *
 * @example
 * ```ts
 * selectionDesign({ p: 0.2, D: 0.15, k: 3 }).n; // 44
 * selectionDesign({ p: 0.2, D: 0.15, k: 3, n: 20 }).probability; // 0.7695876916937201
 * ```
 *
 * @param options See {@link SelectionDesignOptions}; specifies the selection rule, effect sizes, sample sizes, and target operating characteristics.
 * @category Effect sizes and power
 */
export declare function selectionDesign(options: SelectionDesignOptions): SelectionDesignResult;
