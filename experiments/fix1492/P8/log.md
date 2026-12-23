# P8: Cox models and mixed models with covariates far from 0

Node 24. Times are of a busy machine. Scripts take the bundle of the source (`h.mjs`).

## C1, coxph

- Shown: (x + I(x^2)) * z at 2000 +-3 and 45000 +-3, 15, 60, x + I(x^2) and x * z at 2.46e6 +-3 had NaN coefficients.
- Fit in the orthogonal basis of the design (designBasis.ts), every consumer back in that basis: survfit, residuals, robust and cluster variances, coxZph, emmeans, emtrends, contrast, frailty, strata, tt(), start-stop, the three ties. The library has no predict, anova or step for coxph.
- First attempt, one constant per stratum taken out: tt() at 2.46e6 still lost the column. The constant is per block of rows that no risk set joins (`riskBlocks`).
- issue13.test.ts then failed: a column that nearly repeats another near 0 must stay NaN, as in R. The basis is used only where a covariate is far from 0 (`hasFarColumn`).
- That broke survfit of stratified fits (2.9e-1): it refits on shifted columns, which are not far any more. A fit with a basis now keeps its columns.
- cox-origins.mjs, 4 seeds x 3 half-ranges x 3 formulas x 9 kinds: 1e-5 at 2000 and 45000 (joint tests 4.6e-5); at 2.46e6 (x + I(x^2)) * z +-3 agrees to 1e-3 .. 4e-3 only (rounding of x^2 z itself), the others to 1e-9.
- The linear predictors of frailty and tt() fits differ by a constant and `partial` with it: their definition, not the fit.
- cox-bits.mjs, 3600 ordinary fits: same bits.
- Outcome: fixed.

## M1, coxme with 50 groups

- 01-coxme-sparse-origin.R (first run stopped: x + 1 took over 100 s in R): R's sparse fit depends on the origin, slope SD 0.2258 at x, 0.3812 at x + 3, 0.2038 at x + 6; without the approximation 0.2252 and 0.2251.
- Cause: the approximation sets the second derivatives between the intercepts of two levels to 0. Far from 0 an intercept is nearly minus x times the slope, and the approximate information is indefinite or far from the exact one, so that the Newton steps do not converge.
- Decision: `sparse` still means that the elements between two sparse levels are 0; the intercepts are those at the covariate's mean. The search for the variances uses the centred slope too.
- x + 0, 1, 3, 60, 2000, 45000: one result (b 0.216781, slope SD 0.22593; exact 0.22524), 1.2 to 1.7 s with 50 groups (49: 1.0 s); 100 groups 9.8 s; 200 groups 149 s (before, at the origin: 117 s), on a busy machine. On a free one 1.2, 4.0 and 44 s at x + 60.
- With x near 0 and a mean not exactly 0 the approximate fit moves in the 7th digit of the log likelihood (-611.26325, now -611.26311).
- Outcome: fixed.

## M2, a level found only in rows of weight 0

- The base of this block gives the other levels their means already (the null basis taken on the weighted rows, block P1). Test added, no change.

## M3, lmer (x | g)

- theta is minimised in the columns as given and in the orthogonal basis of each term with a slope; the lower minimum is kept, the given one where they are equal (same bits).
- lmer-origins.mjs, 160 small data sets x 9 origins and units: above the lowest value found 11 before, 3 now (sigma going to 0); the result at x as given unchanged in 159. Time 33-35 s before, 50-54 s now; 10 larger data sets 4.2 and 5.3 s.
- "The deviance decreases without bound" now comes at every origin of such data (67 of 1440 fits, 29 before: the others gave a fit with a tiny sigma).
- Outcome: fixed.

## M4, M5, glmer

- M4: starts on the orthogonal bases too. logLik -17.806309 in every unit (before -19.172934 at x, 2x, 4x, 30x, 1000x). Search: 107 data sets x units 1, 12, 365: no difference over 1e-4.
- M5: the bases are used from a relative distance of 0.02 (mean/sd about 50). 32 data sets x mean/sd 50 to 600: standard errors within 8.5e-6 (before up to 2 %).
- Outcome: fixed.

## M6, simulateLmer with newdata and weights

- 03-simulate-newdata-weights.R: lme4 needs no column, since it ignores the weights in every simulation (the same sd for weights 1, 4, 25, 100; D1568).
- rStats.js draws row i with sigma / sqrt(w_i), and the documentation says the weights of newdata are its column of that name, 1 only for weights not given as a name. Without the column the distribution of a new row is unknown; the old result silently took weight 1.
- Outcome: the error is kept. A caller who wants weight 1 adds the column.

## M7, type III

- 02-lmertest-type3-unit.R: lmerTest depends on the unit too: F of h 0.0994 for x / 1000, 0.0913 for x / 10, 0.00005 for x, 0.0061 for 8 x, 0.0064 for 1000 x.
- Cause: the projection of a term's rows runs over columns with entries of the size of x (x:fb = 1.5 fb) beside entries of 1. Its coefficients are now taken from the rows of the terms with the term's own covariates: lmerTest's result for a small unit, in every unit. Only where such rows occur.
- Outcome: fixed, a difference from R.

## confintLmer, profile

- With x far from 0 the nuisance parameters are a standard deviation of |m| s1 and a correlation of -1 + 1e-6: the minimisation did not end (x + 300, x + 2000).
- They are now the parameters of the centred slope. First version: only (s0 / v, r) for the standard deviation v of the intercept: NaN where v's lower limit is 0, since v < s0 has two solutions. The table's own parameters from a slope variance near 0 are tried as well.
- confint-origins.mjs, 9 data sets, x + 0, 15, 300, 2000: the limits of the slope, sigma and x are those at the origin to 8 digits, 5 to 33 s.
- One limit differs from the old code at x + 15: the correlation's lower limit -0.99807012, -0.99756293 before. confint-check.mjs (the likelihood written out, 16 starts) has 111.428894 at the new value, the cutoff, and 110.44 at the old: the old one had stopped at a local minimum. The centring therefore starts as soon as 0 is outside the range of x.
- Outcome: fixed.

## Ordinary results

- mixed-bits.mjs, 31 data sets x 11 results (lmer, type III, glmer, coxme, confintLmer): same bits.

## Left

- confintGlmer, profile, (x | g) with x + 300: 252 s for 80 rows, then NaN with "NAs detected in profiling" (9 s at the origin, 16 s at x + 15). The fixed intercept and slope are nuisance parameters there as well, so the centring of confintLmer is not enough. Not in the items, not changed.
- coxme with 200 groups (800 rows) and random slopes takes 44 s on a free machine (100 groups 4 s, 50 groups 1 s), at every origin.

## Tests

- 251 files that name the functions changed: 5372 passed, 1 failed (test/warningInventory.test.ts: the line hint of a warning of coxph.ts had moved by over 200 lines; the hint is updated). typecheck, spec:validate, na-normalize --check, option-keys --dry-run: no fault.
