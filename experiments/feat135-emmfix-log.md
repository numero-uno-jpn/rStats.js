# emmfix (1.35.0): the four unresolved emmeans items against the outside reader's answer

2026-12-03. Material: `experiments/emmixed135-chatgpt-answer.md` items 1-4 (the outside reader read emmeans' source and
wrote the rules in words and formulas; I read only the answer, R's outputs and the help pages, never a source).
Unresolved before: NEW-emmeans-2 (counterfactual SEs with prior weights), NEW-emmeans-3 (lmer (confounded) df2,
rStats.js 6.29, R 6.52), y ~ A:x in joint_tests (R: A, x, A:x with 2, 1, 2 df; rStats.js A:x with 3), NEW-emmixed-6
(weights = "proportional" with two values of x in `at`: R's means as "cells"). R 4.6.2 x86_64 (rstats-oracle-amd64),
emmeans 2.0.4. Candidates were computed outside R from R's outputs with small scripts on rStats.js's own code.

## Help pages (`feat135-emmfix-help.R` → `.txt`, `feat135-emmfix-help2.R` → `.txt`)

emmeans (Weights: "proportional": "Weight in proportion to the frequencies (in the original data) of the factor
combinations that are averaged over"; counterfactual grids always use "cells"), ref_grid, joint_tests (showconf,
cov.reduce = make.meanint(1); est.fcns "standardized to have length 1. No estimable functions are included for
confounded effects"), test.emmGrid (joint: "It is permissible for the rows of linfct to be linearly dependent").
estimability's nonest.basis: the current method for qr objects is "based on the singular-value decomposition of R";
the columns are orthonormal.

## Experiment 1 (`feat135-emmfix-1.R` → `.json`, 40 s)

1. **y ~ A:x** (the data of check135-fixemmixed probe 1): R tests A (2), x (1), A:x (2); A's F equals A:x's (both test
   the equality of the three slopes at x̄ ± 1). `cov.reduce = symmint(0)`: x and A:x only (A's contrasts are 0 at 0);
   three points: the same tests, R's note "d" on x and A:x; ± 2: the same F. y ~ B + A:x: B, A, x, A:x; y ~ A:B: A, B,
   A:B; y ~ x:z: x, z, x:z; y ~ A:x:B: A, x, B, A:x, A:B, x:B, A:x:B. The answer's item 3 (each variable of an
   interaction tested alone, the covariate at x̄ ± 1) holds here. (The case `ax_rg`, a summary of the grid, failed in
   my script: `I(NULL)` of an absent annotation.)
2. **Proportional weights** (case 25 of the fuzz run, y ~ A + B + A:x): R's messages include "NOTE: A nesting
   structure was detected in the fitted model: x %in% A" when x has two or three values in `at` (not with one value).
   From the linear functions of the means and of the grid (`@linfct`, solved for the weights of each mean): the mean of
   a1 weights B by a1's own frequencies (b2: 0.75 = 3/4), x equally; a2 and a3 0.5 each (their own 1 and 1). The mean
   of B (x %in% A, A averaged): A's marginal frequencies (0.5, 0.25, 0.25), x equally. y ~ A + B + B:x (x %in% B),
   means of A: B's marginal frequencies (0.375, 0.625). y ~ A + B + x (no nesting): marginal. "outer" with x %in% A
   gives the same as "cells" too. So the answer's item 4 ("the two values of x equal, the factors' levels in
   proportion to the data's frequencies") is right for x, but the frequencies are those within the nest: with x
   nested in A the combinations averaged over (B, x) are different combinations within each level of A.
3. **The nesting of covariates**: the terms' rule (an interaction's variables without a main effect nested in those
   with one) counts a covariate with two values or more in the grid as a factor. This explains NEW-emmixed-6 and the
   1.34.1 rule of BUG-emmixed-9 (y ~ A + B + A:x: A:x with 3 df is x within A).
4. **Counterfactuals with prior weights**: every case failed ("object 'f' not found": the counterfactual code looks
   for the fit by its name in the global environment; my function's argument was `f`). Rerun in experiment 2.
5. **lmer (confounded) df2** (the edge case of feat135-emmeans experiment 4, a boundary fit θ = 0, and a second fit,
   also θ = 0): joint_tests G 6.29, G:H 6.29, (confounded) 6.52. The joint tests of all the contrasts of the grid:
   pairs 6.12 (note "d e"), consec **6.52** ("e"), eff 6.73 ("d e"), the cell means 6.87. So R's (confounded) df2 is
   that of the joint test of the consecutive contrasts (the answer's "the df2 of the joint test of all the
   contrasts", made precise), and it depends on the basis. Candidates for the basis tried in rStats.js on the 4
   estimable consec rows (all failed): Gram-Schmidt in order 6.287 (rStats.js), eigenvectors of LVL' 5.19, right
   singular vectors 6.89, Gram-Schmidt reversed 6.118 (its last row 6.519), symmetric whitening 6.09, eigenvectors of
   the correlation 4.91; the KR multi-df ddf of the space (get_Lb_ddf) 6.87 for every set (not R's: R's differ by set).

## Experiment 2 (`feat135-emmfix-2.R` → `.json`)

First run: every case of the counterfactuals and of the lmer tests failed ("attempt to set an attribute on NULL":
`I()` of NULL annotations and column names); fixed to `I(as.character(...))` and rerun (the values below).

1. **est.fcns of R's joint tests** (log 1.5's fit): consec gives the rows (signs aside) (Gg2 − Gg3)/√2,
   (−Gg2 − Gg3 + 2 Hh2)/√6, ..., the Gram-Schmidt basis of the consec rows in the order c2, c3, c4, c1 (c5, the row
   with the empty cell, is not estimable). That order is the complement of M = L N (N the null basis, here e6: one
   non-estimable direction, M = (0, 0, 0, 0, 1)) in the complete Q of its Householder QR (LINPACK's reflection maps e5
   to e1 and e1 to e5, so Q's columns 2-5 are e2, e3, e4, e1). rStats.js used the projections of the unit vectors onto
   the complement (e1, e2, e3, e4: c1 first, df 6.29). **Implemented** (`householderComplement`): the est.fcns of
   consec, pairs (e3, e4, (e2 + e5)/√2, (−e2 + e5)/√2) and eff reproduced to the printed digits (signs aside), their
   df 6.5189, 6.1183, 6.7339 = R's 6.52, 6.12, 6.73; joint_tests' (confounded) 6.5189 (R 6.52), and for a second fit
   (y + 3 × a subject effect, θ = 0.27) 6.5576 (R 6.56); G and G:H 6.2865 and 6.2271 (R 6.29, 6.23); a fit without the
   empty cell G 8.174, H 3.9675 (R 8.17, 3.97). R rounds df2 to 2 decimals (not imitated).
2. **y ~ A:x + B**: R's order A, x, B, A:x (the grid's order of the variables; rStats.js's model terms are B, A:x).
   So the effects are the sets of the grid's variables within some term, by their number, then in the grid's order
   (combinations), not the model's terms in their order. y ~ A + A:x: A, A:x (3 df); y ~ x + A:x: x, x:A (2 df);
   y ~ B + A:B: B, B:A (4 df) — the nested variable is never tested alone.
3. **The nesting R detects** (`@model.info$nesting`, x at 1 and 3): y ~ x + A:x has A %in% x (the means of A are per
   A and x, 6 rows); y ~ A + A:x x %in% A (the means of x carry A); y ~ A:x none; y ~ A + A:x with x at one value
   none; y ~ A * B + A:x x %in% A. All six grids keep every combination. Pairs of the means of A for y ~ x + A:x: the 15
   pairs of the six (A, x) means (R's labels "a1 x1 - a2 x1", ...).
4. **Counterfactuals with prior weights**: the estimates are the unweighted means (as before, also for a binomial
   with weights and an lm). The answer's gradient (aᵢ = wᵢ (g⁻¹)'(ηᵢ) / (Σ_G w / |G|), L_G = Σ aᵢ Xᵢ / |G|, i.e. the
   prior-weighted mean of the gradients) gives R's SEs (to 10 digits) for the three rows of the first counterfactual
   level (G = g1) of the poisson and binomial fits, not for the six others; for the lm with weights it gives no row
   (R 0.29901, candidate 0.29572, unweighted 0.30182). Without the 1/|G| the SEs are |G| times larger (no row). With
   weights / 3 the same pattern (R's SEs scale like the poisson fit's). A fit to R's grid covariance of rows of the form
   (α, α[G = g2], α[G = g3], γ, δ) for the lm did not converge (residual 1e6): R's rows are not of that form. Weight
   transformations (w², √w, 1/w, all observations) for the lm: none. Two candidates beyond the session's earlier two:
   stopped. NEW-emmeans-2 stays unresolved; rStats.js keeps the delta-method SE of its estimate.

## Implementation 1 (after experiment 2)

- `detectNesting`: the covariates with two values or more in the terms' rule; the nest sets of the data are not used
  for a nest with a covariate (the grid's values).
- `averageStage`: "proportional" sums the frequencies within the levels of the kept grouping factors of the nested
  variables averaged over; "outer" takes the margins within them (R's "outer" of log 1.2 is the cells' too).
- `jointTests`: the effects are every set of the testable variables within a term, ordered by size and then
  lexicographically in the grid's order; the 1.34.1 identity rule (BUG-emmixed-9) removed (the nesting gives those
  tests). Checks: all of experiments 1 and 2 (14 joint tests, 8 × 5 weightings, 3 lmer fits) agree.
- Then emmeans124's test of the nesting failed: A, B, A:B:C, A:B against R's A, B, A:B, A:B:C (C %in% (A*B)): a nested
  variable's effect is placed by the size with its grouping factors (fixed: sort after the closure). The hierarchy
  test of emmeans124edge (rStats.js's own order country, country:state, country:state:city, trt, x; R's not recorded:
  the case failed in emmeans124's experiment) then differed: experiment 3.
- fix135's case 345 (y ~ A + B + A:x, by = "B") threw "by is not supported with nested factors": a `by` variable
  outside the nesting is now allowed (nestedTermTest per by group); a nested or grouping `by` variable still throws
  (R: rows of NA, log124 3.3).

## Experiment 3 (`feat135-emmfix-3.R` → `.json`)

1. **The hierarchy** (city in state in country, trt, x): R's order country, trt, x, country:state,
   country:state:city; written as yy ~ trt + x + country + state + city: trt, x, country, country:state,
   country:state:city. As the rule of implementation 1 (the test's old expectation was rStats.js's own; replaced).
2. y ~ A + B + A:x with by = "B": A, A, A:x, A:x per b1, b2 (2 and 3 df), as rStats.js.
3. **Three empty cells** (ubds, R's example, with a random intercept S, θ = 0.88): (confounded) 67.16 and A:B, A:C,
   B:C 67.80, 67.26, 67.39 agree with rStats.js (67.161, 67.796, 67.256, 67.390); A:B:C (5 df) R 67.02, rStats.js
   67.066. R's est.fcns rows of A:B:C evaluated in rStats.js: 67.196, 67.333, 68.057, 67.018, 67.233 (min = R's).

## Experiment 4 (`feat135-emmfix-4.R` → `.json`)

The null basis of experiment 3's grid (`@nbasis`), `estimability::nonest.basis` of the model matrix (the same), and
the interaction contrasts of A:B:C (equal to rStats.js's). With R's null basis, rStats.js's construction (M = L N,
Householder complement, Gram-Schmidt) gives R's rows' df exactly (67.196 ... 67.018 ...). rStats.js's null basis is
another orthonormal basis of the same 3-dimensional space (one vector e21, the others ± 0.354 and ± 0.289 entries;
R's, from an SVD, has 15 nonzero entries per vector). For several non-estimable directions the df2 therefore depends
on a basis R takes from LAPACK's SVD; not reproduced (Choice 35). Only terms whose estimable part depends on that
basis differ (here A:B:C by 0.05).

## Experiment 5 (`feat135-emmfix-5.R` → `.json`)

1. **Nested factors with "outer"** (C %in% A from the data, B crossed and unbalanced): rStats.js's margins within the
   nests (implementation 1) give R's means and SEs of A and of B for outer, proportional, cells and equal (1e−15).
   So the change of "outer" for nested factors is R's too.

## Results by item

| Item | The answer | Result |
|---|---|---|
| 1 NEW-emmeans-2 | aᵢ, L_G | R's SEs for one block of rows of glm fits only; not explained, not implemented |
| 2 NEW-emmeans-3 | df2 of the joint test of all the contrasts | right (the consec contrasts); the cause was the basis of the estimable part (Householder complement); implemented; several non-estimable directions: R's SVD null basis not reproduced |
| 3 y ~ A:x | variables of an interaction tested alone, x̄ ± 1 | right, completed by the nesting of covariates and R's order; implemented |
| 4 NEW-emmixed-6 | x equal, factors by the data's frequencies | x right; the frequencies are within the nest (x %in% A, R's nesting of covariates); implemented, outer too |
