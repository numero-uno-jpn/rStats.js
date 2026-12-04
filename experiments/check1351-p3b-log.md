# 1.35.1 P3b: /regression on covering arrays (the log, in time order)

Base 7c19c97b (branch dev/check-1.35.1, nothing committed). briefs/check-1.35.1.ja.md section 5 (P3) and 6. The
docker containers are named p3b-*. Summaries are read, not the fixtures.

## 1. Robust regression: rlm, summary.rlm, vcov.rlm, psi.huber, psi.hampel, psi.bisquare (fuzz1351-regression-robust)

1. Probe `check1351-p3b-rlmprobe1.{R,txt}`: what MASS refuses. k < 0 and Hampel's a < 0 stop ("missing or negative
   weights not allowed"), k = 0, a = 0 and the bisquare's c = 0 give NA coefficients, k2 = 0 with the Huber scale
   stops, maxit 0.5 stops (a %d format), maxit <= 0 and acc <= 0 fit (the start; never converged), a tuning constant
   of another psi is passed to its `...` and warned about ("some of ... do not match"), MM ignores psi, k, init and
   takes case weights, MM's c below 1.548 is ignored with a warning; the psi functions return weights of no meaning for
   bad constants and NA for NA. These became the error levels and the forbidden pairs of factors/regression.json.
2. The string "ls" (init's default) is refused by the clean-room check everywhere (`ls` is a forbidden name); the
   level is left out of the arrays and exempt (R's default is "ls").
3. First run: 247 rlm cases of which 110 R errors. `weights = w` passed on through `...` is lost by rlm's model frame
   ("..3 used in an incorrect context"); the maker calls rlm with `weights = w` literally (rlm_psi). `1e8 + x1` is
   singular to R's rank test: the offset axis acts on y instead. single moved out of the arrays (one case each).
4. R is given maxit 1000 and acc 1e-10 where the row leaves them at the default (R's default stops before the
   solution, rStats.js iterates to it).
5. Triage (seeds 1351001-03 together; then 1351004 added: no new kind):
   - fixed (rStats.js): the psi functions gave 0 / false at a missing residual (R NA); rlm's covariance came from
     X'WX by Cholesky and failed ("not positive definite") on columns near 1e-300 (now from the columns scaled by
     powers of 2, and sd applied before the scales); the proposal 2 scale was bisected on [0, max(1, median)] (no
     resolution for residuals near 1e-300: now bracketed relative to the residuals); the stopping rule had no floor for
     the rounding of the residuals (y near 1e8 never reached acc 1e-10: "failed to converge in 1000 steps" at the
     solution); MM with c below 1.548 used that c (MASS ignores it with a warning: now the same).
   - MASS's w is the psi weights times the case weights with wt.method "case" (the psi weights only with "inv").
   - known: D0401 (constants out of range), D0531 (MM's options; a constant response, scale 0), NEW-reg-1 (another
     psi's constant ignored without warning), NEW-reg-2 (acc >= 1 and R not converging: different stopping points),
     NEW-reg-3 (data near 1e+-300: R inaccurate or stops; rStats.js checked equivariant, e.g. MASS's slope 0.593 for
     its unscaled 0.656, `check1351-p3b-fixes1`), NEW-reg-4 (init "lts" on a few rows: R's lqs stops), NEW-reg-5
     (redescending psi, half steps: another root, R's checked to solve rStats.js's equations).
   - shrink (scripts/fuzz-shrink.mjs) of four cases of 4-5 rows with case weights (208, 201, 111, 46): no single factor
     removes the difference (any one alone is enough); the scale collapses toward 0 in rStats.js (a heavy row or a few
     rows fitted almost exactly) where MASS's stays positive. Two experiments (shrink, the scale by hand): not settled,
     UNRESOLVED-reg-1 (smallN with wt.method "case").
   - the given start was first the generating coefficients unscaled, so far from data near 1e-300 that both fits ran
     away; it is now carried through the row's axes.
6. Last seed 1351004: 0 new kinds (newBySet 0/0/0/0). Cases agreeing outright: rlm 127/328, summary 6/34, vcov 11/34,
   psi.huber 54/62, psi.hampel 28/87 (59 are Hampel's corners out of order, D0401), psi.bisquare 57/65.

## 2. Nonlinear regression: nls, summary/vcov/predict/confint/anova.nls, the self-starting models, getInitial (fuzz1351-regression-nls)

1. First run: the parameter named c clashed with base's c ("non-numeric argument to binary operator" in every row
   without a start): renamed cc. A row without a start now fits the self-starting y ~ SSasymp(x, Asym, R0, lrc) (R
   would set the parameters to 1 with a warning, rStats.js refuses: D0532). R's self-starting models give their
   gradient only for parameters passed as names: the maker binds them to names.
2. The follow-up functions failed in R on nearly every row: the arrays put four or five axes in a row, and R's nls
   fails on a constant y (singular gradient) and on y near 1e+-300 (squares out of range), and the outlier of +50
   wrecked the exponential fit. constant, scaleHuge and scaleTiny moved out of the arrays of the fits (one case each),
   the outlier made +5.
3. R with tol 1e-8 (D1037's probe value) stopped on "step factor reduced below minFactor" at the solution of most of
   these small noisy samples; tol 1e-6 used for the rows at the default (D1037 then covers the 1e-6-sized gaps).
4. rStats.js's Wald interval is t-based (oracle/nls-behaviour.md) and R's confint.default z-based: the maker forms the
   t-based interval from R's coef, vcov and df.residual (NEW-reg-12, design, for the database).
5. Fixed: SSgompertz's third gradient column was 0 * Infinity = NaN for inputs near 1e308 (Asym b2 input overflowed
   before the 0 factor); SSweibull's last gradient column was 0 at a missing input (R NA); nls's self-starting values
   came from all rows, so one missing response made every start NaN ("could not obtain finite starting values"), now
   from the complete rows.
6. Triage of seeds 1351001-03: the KNOWNs D0532 (too few rows; port's own stopping), D1037 (R's relative-offset stop:
   rStats.js's deviance the smaller; the follow-up functions within 1e-4), D0401, NEW-reg-6/7/9/11/12/13; fixed
   "port" taking scaleOffset (R's help: it does not apply to port; it made the gradient test stop short on data of
   small units). Not fixed: BUG-reg-1 (y near 1e8: rStats.js's steps stay above its 1e-9 step tolerance at the
   rounding level, "number of iterations exceeded" at the solution; seen in vcov.nls and getInitial).
7. getInitial: R's SSlogis start works on the means of y at each distinct x (ties, and the largeN case whose x has
   three decimals): NEW-reg-13. R's own self-start stopped ("step factor reduced below minFactor") on two of the three
   samples tried for the fix record (check1351-p3b-fixes2: seed 1351304 used).
8. Seed 1351004 added: one new kind (a Wald interval 1e-5 off, D1037's follow-up condition extended to it), then 0.
