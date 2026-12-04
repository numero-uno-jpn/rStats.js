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

## 3. P4 of BUG-reg-1 (nls on a response near 1e8; base 9d7e5b20, the second agent of P3b, docker p3d-*)

1. Trace of the vcov.nls case (x 4.111 ... 9.555, y near 95.367 = 2^-20 (1e8 + y)): from the 9th step the iterates
   wander in the 8th digit of b (steps 2e-9 to 3e-8, relative to 1 + |b|) with the predicted decrease 1e-28, far below
   the objective's noise 1.8e-20, and the scaled gradient 3e-9 to 1e-7 above its tolerance 1e-10: the residuals,
   y - (a exp(-b x) + cc) with cc near 95, are rounded at eps 95 and the step carries that rounding. Neither test of
   the stopping rule had a floor for it.
2. First idea, a floor for the gradient test from the worst case sum |J| w eps (|y| + |f|): about 1e-5 here, it would
   have stopped at the 2nd step with b off by 1e-4 relative. Not used.
3. Used: the standard deviation of the Gauss-Newton step under the rounding of the residuals alone, sqrt(sum_i (h_ai
   eps (|y_i| + |f_i|))^2) with h the rows of (J'WJ)^-1 J'W, computed only where the predicted decrease is within the
   objective's noise. 9.4e-8 here (the observed wandering 2e-8 to 3e-8): stops at the 9th step, b within 2e-7 of the
   middle of the wandering. A guard: only while every parameter's floor is within sqrt(tol) (1 + |parameter|); the
   anova.nls case of a constant y (a = 0, b free) had a floor of 3 for b and would have "converged" where R and the
   old code report a singular gradient (it is again an error).
4. After the fix two cases of the experiment differ from R in a new way: vcov.nls #520 (var(b) 4.73e-4, R 2.94e-4)
   and getInitial #1035. `check1351-p3b-fixes3.{R,json}`: on #520's data R's forward-difference covariance is 2.94e-4
   at tol 1e-6, 7.49e-3 at tol 1e-5 (the coefficients the same to 4e-7), 4.75e-4 with central differences (nDcentral,
   ?nls.control: R differentiates numerically): R's covariance is the inaccurate one (NEW-reg-14). #1035: R's
   self-starting logistic on y near 95.367 has a residual sum of squares 3.5e-10, rStats.js's 3.2e-11 (NEW-reg-13,
   now checked in the test). The other case of BUG-reg-1 (x 4.111 ...): R stops on it with forward ("singular
   gradient") and central differences ("step factor reduced below minFactor"); the regression test compares it with
   rStats.js's fit of the response less a constant instead.

## 4. Log-linear models: loglin, loglm, residuals.loglm, anova.loglm (fuzz1351-regression-loglin)

1. Arrays: a 2 x 3 x 3 table of Poisson counts (smallN 2 x 2 x 2 of small counts), the axes on the counts, the model
   an extra factor (A*B + C, all pairs, independence, A*B + B*C), loglm's data a table or its data frame (levels only
   with the frame, start only with the table). rStats.js refuses iter below 1 (error levels).
2. First run (seeds 1351001-03, 201 cases): 27 kinds. Probe `check1351-p3b-loglmprobe1.{R,txt}` (and MASS's help in
   it): loglm deducts one degree of freedom per structural zero of start (help, Warning section; rStats.js deducted
   none with a table: BUG-reg-2, fixed); a data frame row with a missing frequency is left out and its cell becomes a
   structural zero (rStats.js summed NaN into the count: BUG-reg-3, fixed; also a missing factor value no longer
   becomes a level "null"); a missing count in a table gives NA everywhere in R (rStats.js's loglm NaN, its loglin an
   error) and residuals.loglm stops. The probe's first version called loglm without fitted = TRUE: its refit
   evaluated `t` in the global environment (the transpose function: "'margin' must contain names or numbers").
3. R's anova.loglm matrix has 0 in the first row's changes (printed blank): compared from the second row, as
   test/loglin.test.ts does.
4. Known: NEW-reg-15 (residuals.loglm stops on NA), NEW-reg-16 (loglin's NA count an error), NEW-reg-18 (a zero
   fitted value: every parameter NaN, R some -Inf, Inf, NaN), NEW-reg-19 (1 x 1 x 1 table: R lists the intercept
   only), NEW-reg-20 (counts near 1e+-300: R's statistics or fit overflow or underflow; near 1e300 rStats.js checked
   equivariant, but not anova.loglm's: the absolute eps 0.1 makes the iteration stop at other points at another
   scale), NEW-reg-21 (NA counts or counts near 1e300: rStats.js warns "algorithm did not converge", R does not).
5. Seed 1351004 added: 0 new kinds outside the known (newBySet 0/0/0/0).

## 5. Quantile regression: rq, summary.rq, predict.rq, predict.rq (intervals), anova.rq (fuzz1351-regression-rq) — in progress

1. Help `check1351-p3b-rqhelp1.{R,txt}`: rq.fit.fnb has eps (no maxit); rStats.js's maxit is its own (R called
   without it). rStats.js refuses tau outside (0, 1) and maxit below 1 (error levels), iid false and type
   "percentile" (error levels).
2. First run: R crashed (segfault) in predict.rq with type "percentile" and no interval (seed 1351003, found by a copy
   that printed each row); that row is not run in R (recorded as an error "not run"). Then R crashed in toJSON, and
   with the sections run one by one none crashed; the one-row case (fewer rows than columns) was not run either
   (recorded "not run") but R still crashed at a later case of predict.rq; with gc() after every case (a copy
   printing each row) the whole experiment ran: the experiment now collects after each case. Not settled which case
   corrupts R's memory (quantreg's Fortran on degenerate data, probably).
3. scaleHuge and scaleTiny moved out of the arrays (one case each), as for nls: with other axes they gave R's NA,
   NaN or "singular matrix in 'backsolve'" on most rows.
4. Fixed: BUG-reg-4, rqPredict and rqPredictInterval coded newdata on its own levels (a level missing from newdata,
   or one the fit did not see, shifted the columns silently; R: "factor g has new levels a"): now the fit keeps its
   formula information (levels, contrasts, columns) and new data are coded with it (predictionMatrix). BUG-reg-5,
   rqSummary refused iid = TRUE ("unused argument (iid)") although its TSDoc says true is supported; iid false with
   the rank test (the default below 1001 rows) stays an error. R values `check1351-p3b-fixes5.{R,json}`.
5. Probes in the test (no R experiment): where R warns "Solution may be nonunique" rStats.js's rho equals R's
   (largeN: 1084.763621261778 both; a vertex and another point of the same minimum); with weights R's rho is the
   unweighted sum of the check losses at its solution (checked from rStats.js's coefficients: 1.0694e-4 = R's,
   rStats.js's weighted objective 4.12e-4); R's fitted values include the rows of weight 0 (rStats.js's leave them
   out: BUG-reg-6, not fixed); near 1e-300 R's rho is above rStats.js's (R short of the minimum).
6. After the known differences of 5 and the error ones (maxit, eps with br, singular design, singular covariance,
   backsolve): 21 of 50 kinds left (newBySet 15/5/1). Left: anova.rq has no rho recorded (so its nonunique cases
   cannot be checked yet: add rho to its record), the rank inversion "no feasible restricted basis" on 5 rows (5
   cases), rank intervals NaN vs R's (3), offset data (1e8 + y) with intervals 1e6 apart (1). The test is skipped
   (describe.skip) until the triage is finished.

## 6. Ordinal and multinomial: polr, clm, multinom and their 17 follow-up functions (fuzz1351-regression-ordinal) — in progress

1. Help `check1351-p3b-ordhelp1.{R,txt}`. R's optimisers are given maxit 10000 and reltol 1e-16 (multinom also
   abstol 1e-300) where the row leaves maxit at the default.
2. MASS's polr: its contrasts argument always fails in R 4.6.2 / MASS 7.3-66 ("invalid type (list) for variable
   '(contrasts)'", `check1351-p3b-polrcontrasts1.{R,txt}`: at the top level too, with a string or a function); the
   maker sets the contrasts on the factor instead (NEW-reg-22, r-fails, for the database). polr's weights must be
   literal (passed on through ... they are lost, as rlm's).
3. A start for a rank-deficient design (singular) has no agreed layout: forbidden with start given (polr, clm).
4. The scales moved out of the arrays (one case each): with them R failed on nearly every row ("infinite or missing
   values in 'x'").
5. Run 3 (seeds 1351001-03, 1001 cases): 261 kinds, none triaged. Seen at a glance (not yet examined): clm's maxIter
   0 makes R take one Newton step where rStats.js evaluates at the start (documented: ClmOptions.maxIter), and
   rStats.js does not validate a negative or fractional maxIter; multinom's maxit below 1 and decay below 0 and the
   confint functions' parm positions below 1 are errors (D0401); R's predict.clm warns "se.fit and interval set to
   FALSE for type = 'class'" (22 cases) where rStats.js is silent; most of the rest are smallN (separation),
   constant x1 (aliased with the thresholds) and offset (1e8 + x1) rows. The test is skipped (describe.skip).
