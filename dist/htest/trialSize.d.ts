/**
 * Sample size of the test of equality of two proportions (Chow, Shao and Wang 2003, sec. 4.2):
 * n = (z_{1−α/2} + z_{1−β})² (p1 (1 − p1) + k p2 (1 − p2)) / (p1 − p2)², unrounded.
 *
 * Equivalent to `TrialSize::TwoSampleProportion.Equality()` in R.
 *
 * The value is the size of group 1 with k = n1/n2 (the factor k p2 q2), as in TrialSize; group 2 has n / k.
 *
 * @example
 * ```ts
 * twoSampleProportionEquality(0.05, 0.2, 0.65, 0.85, 1); // 69.65880764234817
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param p1 the response rate of the test drug
 * @param p2 the response rate of the reference drug
 * @param k the allocation ratio n1/n2
 * @returns the sample size (unrounded); Infinity when p1 = p2
 * @category Effect sizes and power
 */
export declare function twoSampleProportionEquality(alpha: number, beta: number, p1: number, p2: number, k: number): number;
/**
 * Sample size of the test of equivalence of two proportions (Chow, Shao and Wang 2003, sec. 4.2), H0: |p1 − p2| ≥
 * margin: n = (z_{1−α} + z_{1−β/2})² (p1 (1 − p1) + k p2 (1 − p2)) / (|δ| − m)², unrounded, with the true difference
 * δ = `delta` (not p1 − p2: the rates only enter the variance, as in TrialSize) and the margin m = `margin`.
 *
 * Equivalent to `TrialSize::TwoSampleProportion.Equivalence()` in R.
 *
 * When |delta| ≥ margin (a negative margin included) no sample size reaches the power: R's value is returned with the
 * warning "the true difference is on the null side: no sample size reaches the power". The value is the size of
 * group 1 with k = n1/n2, as in TrialSize.
 *
 * @example
 * ```ts
 * twoSampleProportionEquivalence(0.05, 0.2, 0.75, 0.8, 1, 0.01, 0.2); // 82.43592671349366
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param p1 the response rate of the test drug
 * @param p2 the response rate of the reference drug
 * @param k the allocation ratio n1/n2
 * @param delta the true difference p1 − p2
 * @param margin the equivalence margin
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export declare function twoSampleProportionEquivalence(alpha: number, beta: number, p1: number, p2: number, k: number, delta: number, margin: number): number;
/**
 * Sample size of the test of non-inferiority or superiority of two proportions (Chow, Shao and Wang 2003, sec. 4.2),
 * H0: p1 − p2 ≤ margin (margin < 0: non-inferiority, margin > 0: superiority):
 * n = (z_{1−α} + z_{1−β})² (p1 (1 − p1) + k p2 (1 − p2)) / (δ − m)², unrounded, with the true difference δ = `delta`
 * (not p1 − p2: the rates only enter the variance, as in TrialSize) and the margin m = `margin`.
 *
 * Equivalent to `TrialSize::TwoSampleProportion.NIS()` in R.
 *
 * When delta ≤ margin (the true difference on the null side) no sample size reaches the power: R's value (the same as
 * for the mirrored difference, the denominator being squared) is returned with the warning "the true difference is on
 * the null side: no sample size reaches the power". The value is the size of group 1 with k = n1/n2, as in TrialSize.
 *
 * @example
 * ```ts
 * twoSampleProportionNis(0.05, 0.2, 0.65, 0.85, 1, 0.2, 0.05); // 97.54701410520067
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param p1 the response rate of the test drug
 * @param p2 the response rate of the reference drug
 * @param k the allocation ratio n1/n2
 * @param delta the true difference p1 − p2
 * @param margin the non-inferiority (negative) or superiority (positive) margin
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export declare function twoSampleProportionNis(alpha: number, beta: number, p1: number, p2: number, k: number, delta: number, margin: number): number;
/**
 * Sample size of the test of equality of two means (Chow, Shao and Wang 2003, sec. 3.2):
 * n = (z_{1−α/2} + z_{1−β})² σ² (1 + k) / margin², unrounded, with `margin` the true difference μ2 − μ1.
 *
 * Equivalent to `TrialSize::TwoSampleMean.Equality()` in R.
 *
 * The value is the size of group 1 with k = n1/n2 (the factor 1 + k), as in TrialSize; group 2 has n / k.
 *
 * @example
 * ```ts
 * twoSampleMeanEquality(0.05, 0.2, 0.1, 1, 0.05); // 62.79103787479269
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param sigma the pooled standard deviation
 * @param k the allocation ratio n1/n2
 * @param margin the true difference of the means μ2 − μ1
 * @returns the sample size (unrounded); Infinity when margin = 0
 * @category Effect sizes and power
 */
export declare function twoSampleMeanEquality(alpha: number, beta: number, sigma: number, k: number, margin: number): number;
/**
 * Sample size of the test of equivalence of two means (Chow, Shao and Wang 2003, sec. 3.2), H0: |margin| ≥ delta:
 * n = (z_{1−α} + z_{1−β/2})² σ² (1 + k) / (δ − |ε|)², unrounded, with ε = `margin` the true difference μ2 − μ1 and
 * δ = `delta` the equivalence limit (TrialSize's names).
 *
 * Equivalent to `TrialSize::TwoSampleMean.Equivalence()` in R.
 *
 * When |margin| ≥ delta no sample size reaches the power: R's value is returned with the warning "the true difference
 * is on the null side: no sample size reaches the power". The value is the size of group 1 with k = n1/n2, as in
 * TrialSize.
 *
 * @example
 * ```ts
 * twoSampleMeanEquivalence(0.1, 0.1, 0.1, 1, 0.05, 0.01); // 107.0480918833497
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param sigma the pooled standard deviation
 * @param k the allocation ratio n1/n2
 * @param delta the equivalence limit
 * @param margin the true difference of the means μ2 − μ1
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export declare function twoSampleMeanEquivalence(alpha: number, beta: number, sigma: number, k: number, delta: number, margin: number): number;
/**
 * Sample size of the test of non-inferiority or superiority of two means (Chow, Shao and Wang 2003, sec. 3.2),
 * H0: margin ≤ delta (delta < 0: non-inferiority, delta > 0: superiority):
 * n = (z_{1−α} + z_{1−β})² σ² (1 + k) / (ε − δ)², unrounded, with ε = `margin` the true difference μ2 − μ1 and
 * δ = `delta` the non-inferiority or superiority margin (TrialSize's names).
 *
 * Equivalent to `TrialSize::TwoSampleMean.NIS()` in R.
 *
 * When margin ≤ delta (the true difference on the null side) no sample size reaches the power: R's value (the same as
 * for the mirrored difference) is returned with the warning "the true difference is on the null side: no sample size
 * reaches the power". The value is the size of group 1 with k = n1/n2, as in TrialSize.
 *
 * @example
 * ```ts
 * twoSampleMeanNis(0.05, 0.2, 0.1, 1, -0.05, 0); // 49.46045785615811
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param sigma the pooled standard deviation
 * @param k the allocation ratio n1/n2
 * @param delta the non-inferiority (negative) or superiority (positive) margin
 * @param margin the true difference of the means μ2 − μ1
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export declare function twoSampleMeanNis(alpha: number, beta: number, sigma: number, k: number, delta: number, margin: number): number;
/**
 * Sample size of the test of equality of two hazard rates under exponential survival with an accrual period (Chow,
 * Shao and Wang 2003, sec. 7.2): n = (z_{1−α/2} + z_{1−β})² (σ²(λ1)/k + σ²(λ2)) / (λ2 − λ1)², unrounded, with
 * σ²(λ) = λ² [1 + γ e^(−λT) (1 − e^((λ−γ)T0)) / ((1 − e^(−γT0)) (λ − γ))]^(−1), T = ttotal, T0 = taccrual.
 *
 * Equivalent to `TrialSize::TwoSampleSurvival.Equality()` in R.
 *
 * The value is the size of group 2 with k = n1/n2 (the factor σ²(λ1)/k), as in TrialSize: unlike the functions for
 * means and proportions, which give group 1. Unlike R, gamma = 0 (uniform entry, as R's help says) and gamma = lam1
 * or lam2 take the limits of σ² (R gives NaN); R also prints the two variances, which are not printed here.
 *
 * @example
 * ```ts
 * twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 1, 0.00001); // 40.229258953885555
 * twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 1, 0); // 40.229260007474906 (uniform entry; R NaN)
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param lam1 the hazard rate of the control group
 * @param lam2 the hazard rate of the test group
 * @param k the allocation ratio n1/n2
 * @param ttotal the total length of the trial
 * @param taccrual the length of the accrual period
 * @param gamma the parameter of the exponential entry distribution (0: uniform entry)
 * @returns the sample size (unrounded); Infinity when lam1 = lam2
 * @category Effect sizes and power
 */
export declare function twoSampleSurvivalEquality(alpha: number, beta: number, lam1: number, lam2: number, k: number, ttotal: number, taccrual: number, gamma: number): number;
/**
 * Sample size of the test of equivalence of two hazard rates under exponential survival with an accrual period
 * (Chow, Shao and Wang 2003, sec. 7.2), H0: |λ1 − λ2| ≥ margin:
 * n = (z_{1−α} + z_{1−β/2})² (σ²(λ1)/k + σ²(λ2)) / (m − |λ1 − λ2|)², unrounded, m = `margin`, σ² as in
 * {@link twoSampleSurvivalEquality}.
 *
 * Equivalent to `TrialSize::TwoSampleSurvival.Equivalence()` in R.
 *
 * When |lam1 − lam2| ≥ margin no sample size reaches the power: R's value is returned with the warning "the true
 * difference is on the null side: no sample size reaches the power". The value is the size of group 2 with
 * k = n1/n2, as in TrialSize. gamma = 0 and gamma = lam1 or lam2 take the limits of σ² (R gives NaN).
 *
 * @example
 * ```ts
 * twoSampleSurvivalEquivalence(0.05, 0.2, 1, 1, 1, 3, 1, 0.00001, 0.5); // 74.92005009471055
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param lam1 the hazard rate of the control group
 * @param lam2 the hazard rate of the test group
 * @param k the allocation ratio n1/n2
 * @param ttotal the total length of the trial
 * @param taccrual the length of the accrual period
 * @param gamma the parameter of the exponential entry distribution (0: uniform entry)
 * @param margin the equivalence limit of the difference of the hazard rates
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export declare function twoSampleSurvivalEquivalence(alpha: number, beta: number, lam1: number, lam2: number, k: number, ttotal: number, taccrual: number, gamma: number, margin: number): number;
/**
 * Sample size of the test of non-inferiority or superiority of two hazard rates under exponential survival with an
 * accrual period (Chow, Shao and Wang 2003, sec. 7.2), H0: λ2 − λ1 ≤ margin:
 * n = (z_{1−α} + z_{1−β})² (σ²(λ1)/k + σ²(λ2)) / (λ2 − λ1 − m)², unrounded, m = `margin`, σ² as in
 * {@link twoSampleSurvivalEquality}.
 *
 * Equivalent to `TrialSize::TwoSampleSurvival.NIS()` in R.
 *
 * The difference is λ2 − λ1 as in R's value (the help's text names it λ1 − λ2; the value is the same for either sign
 * of the difference, the denominator being squared). When lam2 − lam1 ≤ margin no sample size reaches the power: R's
 * value is returned with the warning "the true difference is on the null side: no sample size reaches the power".
 * The value is the size of group 2 with k = n1/n2, as in TrialSize. gamma = 0 and gamma = lam1 or lam2 take the limits
 * of σ² (R gives NaN).
 *
 * @example
 * ```ts
 * twoSampleSurvivalNis(0.05, 0.2, 1, 2, 1, 3, 1, 0.00001, 0.2); // 49.51337489836048
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param lam1 the hazard rate of the control group
 * @param lam2 the hazard rate of the test group
 * @param k the allocation ratio n1/n2
 * @param ttotal the total length of the trial
 * @param taccrual the length of the accrual period
 * @param gamma the parameter of the exponential entry distribution (0: uniform entry)
 * @param margin the non-inferiority or superiority margin of λ2 − λ1
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export declare function twoSampleSurvivalNis(alpha: number, beta: number, lam1: number, lam2: number, k: number, ttotal: number, taccrual: number, gamma: number, margin: number): number;
/**
 * Sample size of the test of equality in a Cox proportional-hazards model (Chow, Shao and Wang 2003, sec. 7.3),
 * H0: b = 0: n = (z_{1−α/2} + z_{1−β})² / (b² p1 (1 − p1) d), unrounded (the total over both groups), b the log hazard
 * ratio, p1 the proportion of patients in group 1, d the probability of observing an event.
 *
 * Equivalent to `TrialSize::Cox.Equality()` in R.
 *
 * @example
 * ```ts
 * coxEquality(0.05, 0.2, Math.log(2), 0.5, 0.8); // 81.68207407358861
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param loghr the log hazard ratio b = log(λ2/λ1)
 * @param p1 the proportion of patients in group 1
 * @param d the probability of observing an event
 * @returns the sample size (unrounded); Infinity when loghr = 0
 * @category Effect sizes and power
 */
export declare function coxEquality(alpha: number, beta: number, loghr: number, p1: number, d: number): number;
/**
 * Sample size of the test of equivalence in a Cox proportional-hazards model (Chow, Shao and Wang 2003, sec. 7.3),
 * H0: |b| ≥ delta: n = (z_{1−α} + z_{1−β/2})² / ((δ − |b|)² p1 (1 − p1) d), unrounded (the total over both groups), δ = `delta`.
 *
 * Equivalent to `TrialSize::Cox.Equivalence()` in R.
 *
 * When |loghr| ≥ delta no sample size reaches the power (as in R's help example, log 2 against 0.5): R's value is
 * returned with the warning "the true difference is on the null side: no sample size reaches the power".
 *
 * @example
 * ```ts
 * coxEquivalence(0.05, 0.2, 0.1, 0.5, 0.8, 0.5); // 267.6202297083741
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param loghr the log hazard ratio b = log(λ2/λ1)
 * @param p1 the proportion of patients in group 1
 * @param d the probability of observing an event
 * @param delta the equivalence limit of the log hazard ratio
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export declare function coxEquivalence(alpha: number, beta: number, loghr: number, p1: number, d: number, delta: number): number;
/**
 * Sample size of the test of non-inferiority or superiority in a Cox proportional-hazards model (Chow, Shao and Wang
 * 2003, sec. 7.3), H0: b ≤ delta: n = (z_{1−α} + z_{1−β})² / ((b − δ)² p1 (1 − p1) d), δ = `delta`, unrounded (the total over
 * both groups).
 *
 * Equivalent to `TrialSize::Cox.NIS()` in R.
 *
 * When loghr ≤ delta (the true log hazard ratio on the null side) no sample size reaches the power: R's value is
 * returned with the warning "the true difference is on the null side: no sample size reaches the power".
 *
 * @example
 * ```ts
 * coxNis(0.05, 0.2, Math.log(2), 0.5, 0.8, 0.5); // 828.6314331390628
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param loghr the log hazard ratio b = log(λ2/λ1)
 * @param p1 the proportion of patients in group 1
 * @param d the probability of observing an event
 * @param delta the non-inferiority or superiority margin of the log hazard ratio
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export declare function coxNis(alpha: number, beta: number, loghr: number, p1: number, d: number, delta: number): number;
/**
 * Sample size (number of pairs) of McNemar's test by Connor's (1987) approximation (Chow, Shao and Wang 2003, sec.
 * 6.4): n = [z_{1−α/2} (ψ + 1) + z_{1−β} √((ψ + 1)² − (ψ − 1)² π)]² / ((ψ − 1)² π), unrounded, with ψ = p01/p10 (`psai`)
 * and π = p01 + p10 (`paid`) the discordant proportions.
 *
 * Equivalent to `TrialSize::McNemar.Test()` in R.
 *
 * The name says what it computes: `mcnemarTest` is the test itself (R's `mcnemar.test`), and `mcNemarTest` would
 * differ from it by case only.
 *
 * @example
 * ```ts
 * mcnemarSampleSize(0.05, 0.2, 0.2 / 0.5, 0.7); // 58.63223791061182
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param psai the ratio of the discordant proportions p01/p10
 * @param paid the sum of the discordant proportions p01 + p10
 * @returns the number of pairs (unrounded); Infinity when psai = 1
 * @category Effect sizes and power
 */
export declare function mcnemarSampleSize(alpha: number, beta: number, psai: number, paid: number): number;
