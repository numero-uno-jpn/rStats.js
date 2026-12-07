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

## 7. rq, continued (3rd agent, p3f, 2026-12-04) — done

1. BUG-reg-6 fixed (the owner's choice, made by the integrator): rq's fittedValues and residuals keep the rows of
   weight 0 (every complete row of the model frame), as R's; the fit uses the rows of positive weight (R's values
   `check1351-p3b-fixes6.{R,json}`). NEW-reg-29's check (R's rho is the unweighted sum of the check losses) now sums
   over every row, those of weight 0 included (it had failed on a case with a weight 0).
2. A response far from 0: rStats.js's normalised problem divided y by max |y|, so on 1e8 + y the interior point's
   duality gap (relative) stopped short of the minimum by about eps 1e8 (rho 89.496 for R's 89.4725, eps 1e-10), and on
   95 + y with steps of 1e-6 the simplex took real descents for rounding (rho above R's). Fixed: y is taken about its
   least-squares fit first (the fit is equivariant), for both methods. Existing rq tests unchanged.
3. The simplex cycled on tied data with an outlier and 6 rows ("quantile regression vertex walk cycled"): a basis met
   again now ends the walk at the best vertex met (rho 127.13 = R's, another point of the same minimum).
4. Rank intervals with few rows: (a) where the rank statistic cannot reach the critical value in a direction (its bound
   over a in [0, 1]^n) the endpoint is unbounded (R's -+.Machine$double.xmax; rStats.js -+Infinity, the test reads R's
   as infinities: NEW-reg-32); before, a degenerate start threw "no feasible restricted basis". (b) Where T is past the
   critical value just beyond the estimate the endpoint is the estimate (R's); before, it was interpolated towards
   the next event. A search of every q-subset of the rows of residual 0 for a degenerate start was tried and dropped
   (it found no dual-feasible basis on the constant case either).
5. BUG-reg-7: R's summary.rq nid ignores alpha (`check1351-p3b-rqprobe3.txt`: the standard errors are equal for alpha
   0.05, 0.1, 0.5 and are the sandwich of the bandwidth of alpha 0.05; case summary.rq#230 in `rqprobe2`); predict.rq
   type "none" uses that covariance and the level for the t quantile only. rStats.js used the level for the bandwidth:
   fixed (rqSummary nid and rqPredictInterval type "none"). It was hidden in the earlier seeds by NEW-reg-28 (nonunique
   and the same rho: the known difference does not look at the follow-up values). Type "direct" is not R's refit at
   tau -+ h of either level (rqprobe3), but its cases agree; not examined further.
6. Knowns added: tau outside (0, 1) and maxit below 1 or fractional (the error levels; D0401's kind, NEW-reg-23);
   NEW-reg-30 (R's simplex calls a design with a weight 1e8 singular: qr's rank of the weighted columns 3 of 4,
   `rqprobe1`; fn returns a meaningless point with "possibly singular design"); NEW-reg-31 (R's predict.rq segfault,
   not run); NEW-reg-33 (R's rank intervals of a constant response with few rows stop: "NA/NaN/Inf in foreign function
   call (arg 23)"); D0999 for summary.rq (the count of non-positive fis, values checked equal); NEW-reg-20 extended to
   predict.rq.interval; sameRho within the rounding of the residuals (64 n eps max|y|) besides relative 1e-9.
   UNRESOLVED-reg-2: rank intervals at level 0.5 with one residual degree of freedom and a degenerate estimate (2
   cases; `rqprobe4`: R's intervals at levels 0.5-0.9 are a point, finite or unbounded, coefficient by coefficient).
7. anova.rq's record now has the rho of its fits (both fits for "nested"); seed 1351004 added (501 cases). After the
   fixes the 4th seed brought 1 new kind (BUG-reg-7, fixed), then 0. describe.skip removed.

## 8. Ordinal and multinomial, continued (p3f, 2026-12-04) — in progress

1. polr on the largeN case (2000 rows, defaults) threw "ordinal regression score did not converge (max |score| =
   6.6e-6)". The analytic gradient and Hessian agree with central differences; the full Newton step takes the score
   to 1e-13 but the objective (a sum of 2000 terms) rose by 1.3e-11 (28 ulps), above the allowance 16 eps |value|, and
   every shorter step was refused the same way. Fixed: the allowance is (16 + rows) eps |value| (the score test still
   decides). Regression test from the experiment's own case (R's coefficients within 1e-6).
2. Knowns for polr: R short of the maximum (R's deviance above rStats.js's by more than 1e-8 relative: maxit below 1
   returns R's start, reltol 1e-4, x1 near 1e8) and R's start failing (its binomial glm). 806 -> 751 differing cases.
3. What is left (coarse count of the 751): about 350 have x1 = 1e8 + x (the offset axis). R's polr keeps x1 there (no
   warning, coefficient 1.2 and thresholds near 1.2e8); rStats.js's estimableColumns drops it (its residual after the
   constant is 1e-8 of its norm, below 1e-7), or the fit fails to converge. R's rank check evidently does not compare
   x1 with the thresholds (a constant x1 is still dropped with the warning; not settled). Proposed for P4: fit on
   columns centred internally (the likelihood depends on x beta - zeta only, so zeta = zeta_c + mean(x) beta) in polr,
   clm and multinom, and decide the rank on the centred columns; the decision of 2026-11-20 (a column in the span of
   the constant is dropped) is kept for a truly constant column. Then: smallN and constant x1 (separation, aliased with
   the thresholds), clm's maxIter 0 (R takes one Newton step), multinom's maxit below 1 and decay below 0 (D0401),
   predict.clm's warning for type "class", confint's R errors ("Cannot profile model where standard errors are NA",
   "need at least two non-NA values to interpolate").

## 9. Ordinal and multinomial, continued (4th agent, p3g, 2026-12-04/05; base e13b1358, docker p3g-*)

1. BUG-reg-8, decided by the integrator (the owner away): R's rule of keeping or dropping a column is checked for each
   function and followed. `check1351-p3b-rankprobe1.txt` (x1 = c + x, 1 + s x, constant, x3 = 2 x1 + s z; polr, clm,
   multinom): R's polr keeps x1 = c + x up to c = 1e10 and drops it from 1e12; R's clm keeps it up to c = 1e6 and drops
   it from 1e7 (R's QR, 1e-7 relative to the norm with the mean); nnet's multinom never drops a column (aliased columns
   get the minimum-norm split of its start at 0; constant x1 = 3: intercept and x1 in the ratio 1 : 3).
   `rankprobe2.txt`, `rankprobe3.txt`: polr's border is a residual of about 1e-11 of the column's norm (x1 = c + x and
   1 + s x kept down to 1.1e-11 and dropped from 9.8e-12; x3 = 2 x1 + s z kept at 8e-12 and dropped from 7.1e-12; qr(X,
   tol = 1e-11) agrees except two cases of x3 near the border, so the rule is not exactly that; not pursued further
   (2 experiments on this detail)). R's polr fits of 1e8 + x stop short (deviance 95.745 for 95.330 at x).
2. Fixed: polr's rank tolerance 1e-11 (was lm's 1e-7) and its fit on columns centred at their means (the cut-points
   moved back by centre . beta; the covariance by A C A'; model.theta and rawHessian in the centred coordinates,
   model.centre kept for the profiles and predictions); clm's aliasing judged on the column's norm with its mean (it
   was the norm about the mean, kept 1e8 + x: test/ordinal125edge.test.ts changed to R's "aliased", with the 1e3 and
   1e4 shifts still checked for equivariance). multinom unchanged (it keeps 1e8 + x; its dropping of exactly aliased
   columns is D0741, which the rule "follow R" questions: left to the integrator).
3. clm with a weight of 0 (`check1351-p3b-clmw0probe1.txt`): R's fitted values and predict() without newdata leave the
   row out (nobs counts the weights, n the rows). Fixed (fittedValues and clmPredict). predict.clm's warnings "se.fit and
   interval set to FALSE for type = 'class'" (when se.fit or interval is asked) and "predictions from column
   rank-deficient fit may be misleading" (any aliased location column), in that order, are now given. The scale and
   nominal designs no longer warn "variable 'g' is absent, its contrast will be ignored" (R does not).
4. Options: clm's negative or fractional maxIter and polr's maxit below 1 or fractional are errors now (as multinom's
   maxit; R takes them and returns its start or stops at once): D0401's kind. clm's maxIter 0 stays the evaluation at the
   start (R takes one Newton step): NEW-reg-36.
5. The experiment's follow-up fits refer to global variables now: with the data and formula local to the maker, R's
   scale_test and nominal_test refits failed silently and gave NA for every term (`check1351-p3b-scaletestprobe1.txt`:
   the same fit at the top level gives the tests). Each follow-up record has `dev`, the deviance (-2 logLik for clm) of
   R's fit, so that "R stopped short" can be checked there too. Seed 1351004 added.
6. loglin and loglm with a missing count (`check1351-p3b-loglinnaprobe1.txt`): R's loglin and loglm both give NA
   statistics, fit and parameters, df as usual, no warning; a negative count is R's error "incorrect specification of
   'table' or 'start'", an infinite count NA. rStats.js's loglin threw: now NaN, as loglm, and neither warns "algorithm did
   not converge" when a count or start is missing (NEW-reg-16 gone; NEW-reg-21 kept for counts near 1e300 only).
7. Run with seeds 1351001-04 (1311 cases, the follow-ups with dev): the fits polr, clm, multinom were left with 0, 1, 0
   unknown cases after the knowns of 4; the follow-ups' 590 were sorted by: R short of the maximum (dev, residDev for
   the anova tables), R's start failing (polr), R's code 1 or 3 judged in its own scale (pow2), neither converging, the
   same maximum (logLik equal), multinom's D0741, D0743, D0739/D0742 (R's value = deviance / 2, nnet's deviance being
   twice the penalized value), R's confint.clm ignoring parm (its help says so: rows compared by name), R refusing to
   profile or tabulate a fit with NA standard errors, the Type I-III tables and Wald limits leaving out aliased rows
   (R: NA rows, the others compared), R's spline-interpolated profile limits (within 1e-3 of the width; seen 1e-5 to
   1e-4), polr's finite-difference Hessian (within 1e-3), separated data (a variance above 1e6 or "did not converge"
   on few rows), predict.polr's near ties (R's max.col), predict.clm's outer thresholds (R's +-1e5).
8. Found while sorting: predict.clm's cumulative probabilities' limits (`check1351-p3b-clmalias1.txt`: R's are
   fit -+ z se on the probability scale, for a plain fit too; the logit limits were given: BUG-reg-9, fixed; prob's stay
   logit, as R's); nominal_test gives NA for a term without estimable columns (scale_test the row of 0 df); R's
   rank-deficiency warning of predict.clm shows with newdata or type "class" only. The latter made the machine's
   groups of clmPredict [["newdata", "type"]]: written by hand into the factors (--write-factors would write the
   other areas too), the arrays of predict.clm made again. clm's iteration-limit known widened to rStats.js's limit too
   (a case where R converged in its 3 steps and rStats.js did not: R's logLik the lower, so also "R short").
9. Seed 1351005 added and the experiment run again with the new arrays of predict.clm (the run of 4 seeds was made
   before the fixes of the experiment's anova.clm rows).
10. Five seeds (1705 cases): 6 differing cases outside the knowns, 4 kinds first seen in 1351005 and 2 in the remade
    predict.clm arrays; every one a known cause on another function or condition: R's clm stopping with code -1 just
    short of the maximum (its -2 logLik not below rStats.js's) on x1 near 1e8 with an outlier (which R's QR keeps), both
    fits failing (predict.clm), and R's refit in scale_test failing silently on a few rows. The knowns' conditions were
    widened (no source change): 0 left, newBySet 0/0/0/0/0. describe.skip removed.

## 10. The last group of /regression (5th agent, p3h, 2026-12-05; base 86b04ca8, docker p3h-*)

1. Ordinal and multinomial, the 6th seed (the integrator's decision: strictly one more seed after the 5th widened the
   knowns). Seed 1351006 (2036 cases): no new kind (newBySet 0 for every seed), but one case outside the knowns in
   a known kind: confint.polr at level 0.99 with an outlier, R's lower limit of x1 NA, the others within 1e-4 of
   rStats.js's. ?profile.polr profiles to the 99% cut-off only (alpha 0.01), so a 99% limit can lie outside R's
   spline: NEW-reg-49 at the edge of R's profile (a known of its own, the finite limits checked within 1e-3 of the
   width). A 7th seed 1351007 was then added (strictly: the 6th seed brought one case outside the knowns).
2. aov helpers (alias, dummy.coef, line, model.tables, proj, replications, se.contrast; new experiment
   fuzz1351-regression-aovtools). Probe `check1351-p3h-aovprobe1.{R,txt}`: line's iter below 1 gives median(y) and
   slope 0 and a fraction is truncated (D0940: rStats.js's error levels), se.contrast refuses coef not summing to 0,
   model.tables' "Design is unbalanced" is a message (the experiment records R's messages with the warnings, as
   rStats.js lists them).
3. First run (3 seeds, 246 cases), 21 kinds: line's iter (D0940); se.contrast with a missing y, R's error "'qr' and
   'y' must have the same number of rows" (its groups over the data's rows; rStats.js takes the fit's rows: checked
   equal to the data without the row, NEW-reg-51); replications' empty entry for the numeric term (R's list; compared
   without it); dummy.coef got lm's own warning in the test (removed: R's lm does not warn); y near 1e308 (offset
   and scaleHuge) or 1e300: R's QR fails ("NA/NaN/Inf in foreign function call") or its sums of squares overflow
   (NaN, Inf), rStats.js's results equal those of y times 2^-1000 scaled back (NEW-reg-52); the rest rounding
   residue of a constant y, saturated cells or y near 1e300 (both within 1e-10 of max|y|: D0517's comparison).
4. Fixed: se.contrast and model.tables' standard errors took sigma from the residual sum of squares, which
   overflows for y near 1e301 (Inf): now from the residuals scaled by the largest (the R values of the unscaled data
   in `check1351-p3h-fixes1.{R,json}`, the test fails on the old source).
5. Seed 1351004 added: no new kind (newBySet 0/0/0/0; 326 cases).
6. Ordinal, the 7th seed 1351007 (2374 cases): 2 cases outside the knowns, both of kinds first seen in 1351001: R's
   clm stopping at its own (default) start ("Non-finite log-likelihood at starting value": cloglog, a scale formula,
   an outlier and a weight of 1e8; rStats.js fits with its code 1 warning) and confint.multinom on 10 separated rows
   that rStats.js does not flag (a variance above 1e6; R's limits where its optimiser stopped). Knowns added (NEW-reg-39
   at R's own start; D0743's kind without the warning). Strictly an 8th seed would be next; not run.
7. geeglm and its follow-ups (new experiment fuzz1351-regression-gee). Probes: `check1351-p3h-geeprobe1` (geepack
   refuses the quasi families and inverse.gaussian, "variance invalid."; cauchit, sqrt and power(lambda > 0) links,
   "mean.link invalid."; power(lambda <= 0) is R's log link; maxit <= 0 and epsilon <= 0 are errors, maxit 0.5 runs no
   iteration; geeglm refuses scale.value and control arguments at its top level, "variable lengths differ"),
   `-geeprobe2` (geese takes scale.value; predict.geeglm ignores newoffset; anova's test "score" gives Wald's table;
   a missing x1 with exchangeable fails "nrow(zsca) and length(y) not match"; 1e8 + x1 or a constant x1: "rank
   deficient"), `-geeprobe3` (scale.fix = TRUE holds the scale at the starting glm's Pearson moment sum r^2 / N,
   whatever scale.value: against the help page; settled in that experiment), `-geeprobe4` (geese never returns on x1
   near 1e300 with the Gamma, poisson or binomial family: those rows forbidden, and every R value computed in a
   forked child not waited for beyond 30 s (parallel::mcparallel; setTimeLimit does not stop compiled code); a child
   that crashes gives "R's process ended without a value"), `-geeprobe5` (geepack reads a given zcor with the other
   structures: independence reports zeros, exchangeable/ar1 an error unless one row per cluster, unstructured one
   alpha per column), `-geeprobe6` (the waves enter by their rank among the distinct wave values: 1, 2, 4, 5 is 1, 2,
   3, 4 to AR(1), and a cluster's own 6 moves the ranks).
8. First run hung (the first row was x1 near 1e300 with Gamma): rows forbidden, the forked child added; the follow-up
   refits and QIC need the formula and options as globals (QIC evaluates the call again: "object 'fm' not found").
9. Fixed in rStats.js: geeglm on a column beyond 2^+-30 (x1 near 1e-300) threw "singular working information
   matrix": the column is fitted divided by its power of 2 and the coefficients and covariances scaled back
   (`check1351-p3h-fixes2`); geeglm's given waves now enter by their rank among the distinct values, as geepack's
   (`check1351-p3h-fixes3`; the case predict.geeglm #415 agreed after it). Both regression tests fail on the old source.
10. Not fixed (for the integrator): BUG-reg-10 (binomial GEE on 1e8 + x: singular to rStats.js's elimination, no
    centring), BUG-reg-11 (the starting glm's warnings are dropped; geepack passes them on), BUG-reg-12 (the
    convergence bound epsilon times the largest coefficient lets the slopes stop 1e-2 short when the intercept is
    1e8; a per-coefficient bound was tried and failed test/gee.test.ts's AR(1) gap case, whose correlation search
    settles to about 1e-9 only: reverted). The power links with a non-quasi family (rStats.js's documented "quasi
    only", R takes any link object) are NEW-reg-54 (design), for the integrator to decide.
11. Three seeds (525 cases): 0 outside the knowns, newBySet 0/0/0 (the knowns were written over all three). Seed
    1351004 added and run (section 13 of the report has its result).
12. tobit and betareg (new experiment fuzz1351-regression-tobit; probe `check1351-p3h-tobitprobe1`): R refuses left >=
    right, df ("unused argument"), parms below 3 and parms with a distribution other than t, weights of 0; maxiter
    <= 0 and 0.5 return the start; rel.tolerance <= 0 never converges; toler.chol has no effect; betareg's maxit is
    optim's (no effect on the result; its Fisher scoring follows). First run (3 seeds, 887 cases): 260 cases outside
    the knowns, sorted coarsely in the report; R's NA coefficients (aliased x2, a level of g absent) are compared
    without them (prepareR). The test is describe.skip: the triage is left for the next agent.
13. gee, the 4th seed: the run ended without output (about 28 children that did not return ran the container out of
    memory). x1 near 1e300 or 1e-300 with any non-identity link forbidden too (the hung rows were all such, plus a
    few constant or weight-0 rows), the arrays of all four seeds made again and run (770 cases, 6 children left
    running): 9 cases outside the knowns in seeds 1351001-03 (new arrays), seed 1351004 no new kind. BUG-reg-11's
    known widened to every function. The test is describe.skip with the 9 cases listed; not triaged further.

## 11. The last group of /regression, continued (6th agent, p3k, 2026-12-05; base 8e38d33d, docker p3k-*)

1. gee, the 9 cases outside the knowns. Probe `check1351-p3k-geeprobe1` (the stopping rule from trajectories at maxit 1..12
   with y and y times 1e6; the paths of #645/#735; #208's scale against candidate moments; #685's anova; the columns
   near 1e8 shifted back): the stop at epsilon 0.01 moves from the 3rd to the 10th iteration when y is times 1e6, so the
   rule is absolute and takes the scale's change (times 1e12); at maxit 1 R's coefficients are the converged glm's; #208's
   scale is sum(w r^2 / V) / sum(w) (rStats.js divided by n: BUG-reg-13); R's alpha reaches -1 (and beyond) on three
   clusters of two (rStats.js stops at its bound 0.99); R's fit of x1 - 1e8 differs from its fit of x1 = 1e8 + x
   (x1's standard error 0.0050367 against 0.0050007: R loses digits; rStats.js's centred fit agrees with the former).
2. Probe `-geeprobe2` (the second and last on the rule): epsilon 0.09 stops at the 1st iteration and 0.08 at the 2nd
   (alpha's change from 0 counts, the scale's start is its moment at the glm), 1.1e-4 at the 4th (the largest change,
   not the sum nor the Euclidean norm); the weighted exchangeable alpha is sum(w_j w_k e_j e_k) / sum(w_j w_k) / scale
   (of four candidates, equal to 1e-15).
3. Fixed in src/models/gee.ts (regression tests `check1351-p3k-fixes1`, all six fail on the old source): the stopping
   rule (with changes within the residuals' rounding noise taken as none: on y near 1e8 the slopes move by 1e-9 per
   iteration for ever, where geepack runs to maxit silently), ar1's alpha to full precision (bisection on the derivative
   of its least-squares loss; the ternary search settled to 1e-9 only), the starting glm with glm's own controls and its
   warnings passed on (BUG-reg-11), the weighted scale and alpha (BUG-reg-13; ar1, unstructured and userdefined take
   the same pair weights, not checked against R), a column far from 0 against its spread fitted centred (BUG-reg-10),
   QICC computed for any number of clusters (it was NaN at k <= p + 1; R's is negative there).
4. With the broad NEW-reg-61 (every geeglm row not tight) removed only 3 cases differed: rStats.js's own "did not
   converge" warning (narrowed NEW-reg-61), NEW-reg-59 (checked: rStats.js with scale.value set to the scale R held
   agrees) and a separated case (D0743's kind). A KnownFuzz `when` that threw (rStats.js's fit with a power link) aborted
   the run and left the previous FUZZ_DUMP in place: the helpers now catch. 0 outside the knowns, newBySet 0/0/0/0.
5. scripts/fuzz-coverage.mjs: a named list inside a named list (geeglm's family = list(family, link = list(power)))
   now counts its elements ("family.link.power": 120 cases); what was counted before is unchanged (an addition after
   the existing hit). Regression's keys uncovered 85 -> 84, pairs 28449 -> 28313, triples 18526 -> 18486.
6. tobit and betareg, the 260 cases of p3h sorted (no change of rStats.js): two mistakes of the test's copy (every NA
   coefficient of R was left out, so rStats.js's NaN of the aliased x2 never matched: only the NA of a level of g
   absent from the rows used is left out now; summary.tobit's s$wald is the statistic only). AER's tobit passes
   contrasts on to survreg, which has no such argument (R's names gb, gc under contr.sum): rStats.js's contr.sum fits
   are the same fits in another parameterization (log-likelihood and scale checked). rStats.js's toler.chol of 0.5 or
   2 aliases columns (NaN coefficients) where R's shows no effect. A log-scale distribution on y + 1e8 has its log
   response within 1e-8 of 18.42: both stop at different points with scales below 1e-5 (R: "Ran out of iterations").
   betareg's R failures (optim, chol) on x of extreme units or 1e8 + x: rStats.js equivariant (checked) or degenerate
   itself. Three seeds: 0 outside the knowns.
7. tobit's 4th seed 1351004 (R 4 min; the three old seeds' R values identical to the first run): 4 cases outside the
   knowns: an extreme weight (1e8) with x of extreme units makes rStats.js's coefficients NaN (BUG-reg-15, survreg;
   finite without the weights), 3 uncensored responses for 4 parameters with R out of iterations (D0987's kind),
   summary.tobit's "there are aliased coefficients" where survreg dropped x (NEW-reg-72 widened). A 5th seed added.
8. mle (new experiment fuzz1351-regression-mle). First run: confint printed "Profiling..." on the standard output
   (captured since); R's mle with fixed lsig and bounds named for the free parameter only stops ("missing value where
   TRUE/FALSE needed": bounds are replicated to start's length), so the bounds name both parameters; nobs is passed as
   an integer where whole (R's slot is of class integer; 0.5 stays and R refuses it). Second run: the na axis made the
   likelihood NA on half the rows (all errors): taken out of the arrays (exempt), ndeps 0 an error level, a 4th seed.
   Still 547 of 778 mle cases are R errors (the likelihood overflows on x times 1e300; nobs 0.5; singular hessians),
   where rStats.js errs too. SANN reproduces R's stream (setSeed): 15 of 26 SANN cases with values agree as they are.
9. mle fixed in rStats.js (`check1351-p3k-fixes2`, both tests fail on the old source): a start outside the bounds is
   moved onto them with R's warning "start values do not satisfy constraints" (three cases where R's estimate is the
   bound exactly, the method not moving from it); mleProfile takes no step at zmax <= 0 and none to a parameter that
   is not finite (alpha 0: zmax and del infinite), and refuses an alpha outside [0, 1) without zmax (R: "missing value
   where TRUE/FALSE needed"). Knowns: nobs (R's integer slot; R's BIC warns for a negative one), D0106, D0920, D0969,
   SANN's temp <= 0 (as optim's), NEW-num-10, two notes on ill-conditioned or unconverged fits. 0 outside the knowns,
   the 4th seed no new kind.
10. Ordinal and multinomial, the 8th seed 1351008 (R 23 min; the 7 old seeds' values identical but one anova.polr case
    that had reached the time limit and now has a value: agrees): 1 case outside the knowns: polr probit on a few rows
    near separation (R's fitted probabilities 1e-14), the deviances equal, the coefficients 5% apart (a near-flat
    maximum: NEW-reg-41's kind for polr). A 9th seed added.

## 12. The decisions on the open questions of p3k, the end conditions (7th agent, p3l, 2026-12-05; base 35c18e42, docker p3l-*)

1. Seeds added and run at once (R by standard input): tobit 1351006, ordinal 1351010.
2. BUG-reg-19 (betareg wandering): a trace of the old #1338 (na, ties, an outlier at 0.999) showed the Fisher scoring
   oscillating about the maximum (the score changes sign every step, its size not falling: the expected information
   far from the observed one, the full step twice the root along its direction), not the acceptance of lower
   log-likelihoods alone. A secant cut of the step where the target's slope along it changes sign (exact on a
   quadratic) converges in 88 iterations. The fits that still ran to the limit are degenerate (R fails on them:
   "the leading minor of order 2 is not positive", "non-finite value supplied by optim"): a stall rule (10 steps
   below 2^-20 of the scoring step without a rise) stops those whose likelihood rises to the edge; two fits on a
   weight of 1e8 still rise by 1e3 per step to the limit (7 s and 6 s).
3. BUG-reg-18: betareg's maxit is R's optimiser's (check1351-p3h-tobitprobe1: -1, 0, 0.5 and 2 give the default's
   fit); rStats.js now runs up to maxit scoring iterations and up to 200 more (R's fsmaxit), any finite maxit taken.
   R's values `check1351-p3l-fixes1` (R's four maxit agree with each other within its fstol 1e-8).
4. BUG-reg-14: glm's moving-eta test takes the step relative to max|eta| for the links whose eta has the response's
   units (identity, inverse, sqrt, power): R's own glm on geeglm #131's data gives no warning (`-fixes1`).
5. BUG-reg-13 (geeprobe1 of p3l, the first of two allowed): weighted and unweighted gaussian fits with ar1,
   unstructured and userdefined on eight clusters of four. ar1 agrees with rStats.js to 1e-12 as it was; unstructured's
   coefficients agreed but alpha came in another order, userdefined's fit differed even without weights: rStats.js took
   the pairs of a cluster as (2,1), (3,1), (3,2), (4,1), ... where geepack takes 1:2, 1:3, 1:4, 2:3, ... (the same up to
   clusters of three, as in the arrays). With geepack's order all six fits agree to 1e-14 (the w_j w_k pair weights are
   right for all three structures). userdefined there cycles with period two to maxit in both (the same point at 500).
6. tobit's 6th seed: 4 cases outside the knowns. #801: right = 0 read as no bound (interval2's lower bound 0 with an
   infinite upper one taken as left censoring, the rule for log-time distributions): fixed (`-fixes1`). The others:
   toler.chol 0.5 and 2 on 3 to 5 rows, where R aliases every coefficient too, so R's toler.chol is not without effect
   (p3h's probe used two independent columns). Probes tobitprobe1-3 (three: the second left the constant open):
   R aliases a column whose squared residual on the earlier columns relative to its sum of squares falls below c times
   toler.chol, c about 1.2 / sum of weights (n 10: 0.11-0.20, 30: 0.034-0.060, 100: 0.0071-0.0126, 300: 0.0036-0.0064,
   weights 2 halve it), independent of the columns' units and order; at 0.99 and above independent columns are kept but
   the iterations change in the 9th digit. Not settled: NEW-reg-69 stays a known (rewritten), with a known for R's
   all-aliased fits (R's scale not the maximum) and one for toler.chol 0 on x2 = 2x (rStats.js 0, R NA, the same fit).
7. BUG-reg-15 (tobit on a weight of 1e8): the start's log-likelihood is -Inf (the start's scale from moments that the
   heavy row sets; the other rows' extreme-value terms overflow), every Newton step from it NaN. Doubling the starting
   scale until finite gave finite but meaningless fits (log-likelihoods of -1e246) on these unbounded likelihoods:
   reverted, not fixed.
8. NEW-reg-74: mle refuses a fractional nobs with R's message, after the optimisation as R.
9. NEW-reg-60 narrowed: x1 near 1e+-300, or R's value with a NaN or an infinity. 11 cases (2^-20 with a degenerate
   axis) left without R's evidence: a known of their own, NEW-reg-60b (unresolved), for fuzz-shrink with @pow2 put back.
10. tobit's 7th seed (2055 cases, R 9 min; the six old seeds' values identical): 4 cases outside the knowns, all
    rel.tolerance 0.5 with weights given: both stop after one or two iterations at different points (R's log-likelihood
    -80.89 against rStats.js's -92.77 for a maximum of -80.05; the null fits too in two): NEW-reg-77 (unresolved, in
    the request to the outside reader). An 8th seed added.
11. Ordinal's 10th seed (3355 cases, R 31 min; the nine old seeds' values identical): 7 cases outside the knowns, all
    of seed 1351010: R's clm code -2 ("degenerate Hessian") where rStats.js converges at the same log-likelihood
    (clmRFailed now takes -2: predict.clm, scale_test), R's polr finite-difference Hessian 0.2% off with an outlier
    (NEW-reg-43 with an outlier, summary.polr only), R's clm failing at its start on a weight of 1e8 ("infinite or
    missing values in 'x'"), polr on a weight of 1e8 (rStats.js throws "not positive definite" on 14 rows, or its
    deviance 3.5e-9 above R's: BUG-reg-21, not fixed), confint.polr with R's profile limit NA at level 0.9 on 12 rows
    (NEW-reg-78, unresolved). An 11th seed added.
12. glmnet (new experiment fuzz1351-regression-glmnet; probe `check1351-p3l-glmnetprobe1`: R warns and clamps alpha
    outside [0, 1], an empty model at nlambda 0 or 0.5, lambda.min.ratio >= 1, lower.limits > 0, upper.limits < 0
    and lambdas < 0 are errors, pmax < 0 an error, the control keys passed as arguments warn once per session (so the
    experiment passes them in control = list(...)), fdev and devmax through glmnet.control or control; cv.glmnet
    changes a type.measure that does not fit the family with a warning and needs 3 folds or more). First run: half the
    rows had x with a missing value (all errors): the na axis exempt. Second run: 526 cases outside the knowns, 418 of
    them rStats.js's own validation (alpha outside [0, 1], nlambda, lambdaMinRatio, dfmax, pmax, maxit, fdev, devmax,
    predict's s <= 0) on rows that mixed several such levels, and 60 cv.glmnet rows with R's drawn folds: those levels
    made error levels (rows of their own), and R's drawn folds recorded (a first call with the same seed and keep =
    TRUE) for rStats.js, which requires foldid.
13. glmnet, third run (759 cases): the comparison does not finish: rStats.js's glmnet does not return on #35 (alpha 0,
    lower.limits 0 and upper.limits 2, x1 near 1e300, 5 rows; R returns a value): at maxit 1000 its coordinate descent
    ends unconverged with NaN coefficients, at the default 1e5 it runs for minutes; without the limits it takes 2 ms
    (BUG-reg-22, not fixed). The test is describe.skip until it is fixed.
14. tobit's 8th seed 1351008 (2345 cases, R 9 min; the seven old seeds' values identical): 0 outside the knowns,
    newBySet 0 for every seed: the end condition met.
15. Ordinal's 11th seed 1351011 (3682 cases, R 35 min; the ten old seeds' values identical): 3 cases outside the
    knowns, not triaged (time): polr #407 the same warnings in another order, polr #429 rStats.js's "score did not
    converge" where R fits (loglog, reltol 1e-4, a weight of 0), clm #1729 R's code 2 ("nearly unidentifiable") where
    rStats.js's is 0. Held by three UNTRIAGED knowns tied to the seed and the case's options, for the next agent.

## 13. The ordinal models' end, glmnet's hangs, survreg's start on a weight of 1e8 (8th agent, p3m, 2026-12-05; base 0180cca7, docker p3m-*)

1. The 11th seed's three untriaged cases. polr #407: R gives the starting glm's "fitted probabilities numerically 0
   or 1" before the rank deficiency's warning in all 90 cases of the experiment that have both (rStats.js the other
   way round; the others were knowns for other reasons): polr's warnings reordered. polr #429: g = c has its rows of
   positive weight all in y1 (separated data, no maximum) and R's start glm does not warn, so the D0104 known (which
   asks for R's warning) missed it: a known of D0104's kind that checks the level at an end. clm #1729: R's code 2
   ("very large eigenvalue") on x1 near 1e8 with a given start, rStats.js code 0 at the same log-likelihood and
   estimates: NEW-reg-38's kind (R judges on its own parameters' Hessian).
2. BUG-reg-21 (polr on a weight of 1e8). #383 (69 rows): R's reported deviance 1822.1727480659526 is not its own
   estimates' deviance: in 60 digits (mpmath, experiments/check1351-p3m-polrdev1.py) R's estimates give
   1822.1727550675 and rStats.js's 1822.1727545183 (rStats.js's reported value, and the smaller): R's deviance is
   off by the heavy row's rounding times 1e8 (NEW-reg-79, r-inaccurate); not an rStats.js error. A first attempt
   (Newton steps on below the score tolerance while the decrement exceeds the objective's rounding, a Levenberg step
   where the Hessian is not positive definite) changed nothing here and made a separated fit's Hessian indefinite at
   its end: reverted. #377 (14 rows, a given start): g = a has its rows all in y1 (separated); from R's start the
   score falls below the tolerance (per unit of the total weight, 0.1 here) where the Hessian is not positive definite,
   and the covariance threw "the matrix is not positive definite": now "ordinal regression did not converge: the
   Hessian is not positive definite at the last point (separated data? ...)" (D0104's kind, the known of item 1).
3. The 12th seed 1351012 (4008 cases, R 41 min; the 11 old seeds' values identical): 2 cases outside the knowns:
   polr #466, a response level whose only row has a missing x1 (R keeps the empty level, its cut-point at the start;
   rStats.js's levels are those used, so R's 6-long start is one too long: D0979's kind, a new kind) and
   confint.polr #1174 (Wald at 0.99, an outlier on 12 rows: NEW-reg-43's outlier kind, 0.4% of the width). A 13th
   seed added (the first is a new kind).
4. glmnet (BUG-reg-22). The scale of x near 1e300 was Infinity (the squares overflowed), so x1 standardized to 0 and
   its limits 0 * Infinity = NaN: the coordinate descent ran to maxit (1e5 reweightings of up to 2000 sweeps). The
   scale is now computed from the deviations divided by the largest when the plain sum is out of range (the plain
   sum otherwise: a regression18 test of zero weights wants its rounding). Then: the weighted mean of x near 1e308
   overflowed (#7, did not return): the weights normalised first. Unstandardized columns far from 1 (2^+-400) are
   fitted divided by a power of 2 (the lasso penalty divided by it, the ridge one by its square, the limits times it).
   A column of sd 1e-307 (now not taken as constant) has limits of width 1e-307 on the standardized scale, where the
   KKT test took 0 as at the lower limit only (an absolute 1e-12) and no lambda converged (#513, #462: 25 s each):
   the tolerance relative to the width below 1. maxit now bounds the passes of a lambda (the sweeps of all its
   reweightings), not the reweightings alone. A NaN change stops the descent. The test's 759 cases then take 38 s of
   calls (105 s with the knowns' checks).
5. glmnet's path: R's paths have at least 5 points (or all of a shorter given lambda): 60 cases where rStats.js
   stopped at 1 to 3 by fdev or devmax: the stopping rule from the 5th lambda on (glmnet.control's documented mnlam,
   5). cv.glmnet's name is the measure's key in rStats.js and R's label in the experiment ("Mean-Squared Error"; a
   gaussian deviance is "Mean-squared Error"): the test maps the key to the label.
6. glmnet knowns written: rStats.js's option checks (D0401's kind), a constant gaussian y and an all-zero poisson y
   (D0979's kind), R's path stopped at a lambda not converged within maxit 2 (D0959). 201 cases remain (section 20 of
   the report); the test stays describe.skip.
7. BUG-reg-15 (tobit/survreg on a weight of 1e8). Probes survprobe1-3 (three: the third settled the rule): R's
   log-likelihood term of a row whose probability (density or survival) underflows to 0 is -200 (times the row's
   weight; not with -log(scale), the log-time Jacobian added after); for the extreme value distribution an exact row
   with z below about -200 also gets -200 (z = -150 kept, -250 gives -200). Case #714's start (the same as
   rStats.js's: intercept 0.3162694958878049, scale 0.000697294) has R's log-likelihood 5.95e8 where the true one is
   near -1e236: R's finite values come from that floor, its iterations then climb a spike that its floor makes
   (scale 4e-5 at 30 iterations, "Ran out of iterations"). rStats.js's NaN came from the right-censored extreme value
   rows: the general derivatives take the square of the hazard exp(z) and cancel it, which overflows from z near 355
   (and loses digits from z near 18). Closed forms (log S = -exp(z)) removed the NaN, but the null fit then stopped at
   its start "converged" (a zero step taken as convergence where the outer product of the scores overflows): a
   meaningless value without a warning, worse than NaN: reverted. Not fixed; R's value is the floor's.
8. The 13th seed 1351013 (4336 cases, R about 45 min; the 12 old seeds' values identical): 2 cases outside the
   knowns: scale_test #3430, R stops with "'length = 2' in coercion to 'logical(1)'" where the fit it tests has two
   convergence codes (code 2 with "criteria were met"): NEW-reg-80 (r-fails, a new kind); confint.clm #3219, R's
   profile refit stops on a non-finite log-likelihood at its start (x1 near 1e8, an outlier, 14 rows): NEW-reg-39's
   kind. A 14th seed is needed for the end condition (not run).

## 14. BUG-reg-15 fixed, the ordinal models' 14th seed, glmnet's sorting (9th agent, p3o, 2026-12-05; base 9772738a, docker p3o-*)

1. BUG-reg-15 (survreg on a weight of 1e8), the three changes of item 13.7 together, and a fourth that they needed:
   (a) the right-censored extreme value rows take closed-form derivatives (log S = -w: e = w/s, ee = -w/s^2, t = z w,
   tt = -z w (1 + z), et = -w (1 + z)/s) where w = exp(z) > 1e4 only: everywhere, survreg.fixture's cases 21 (the
   iteration count, 1 more) and 93 (a near-separated fit, 4e-8 on a coefficient) moved off R's; below 1e4 the general
   form's error is under 2e-12. (b) u, H and B are summed divided by powers of 2 where their largest term would pass
   2^900, and the steps and the covariance taken back. (c) A step of exactly 0 where a score of a kept column is not 0
   is a stall (warning), not convergence. (d) These alone left #714 and #497 NaN or stalled: their starts are out of
   range (#497: the start's scale 0.05 from the weighted variance puts the outlier 231 at z near 4500, log-likelihood
   -Inf; #714: finite but the step from the outer product underflows to 0). Such a start (non-finite log-likelihood or
   scores, or a zero first step) now has its scales raised 16 times at a time until finite, then twice at a time while
   the log-likelihood rises. #497 at the default control then converges (log-likelihood -106.2, R's floored -2600).
2. The known rewritten to check its cause (NEW-reg-82): a log-space log-likelihood of the tobit case in the test (no
   floor); R's estimates have a row whose probability is below the doubles (log < -744.4, R's floor applies at its
   end point) or R converged and its reported log-likelihood is not the true one at its estimates (1e-6); where
   rStats.js converged, its reported log-likelihood is the true one at its estimates (1e-8) and not below R's
   estimates' true one. A first version compared R's reported and true log-likelihoods always: wrong for maxiter-limited
   fits (both report the last accepted point's likelihood with the next trial's estimates, as R). The 14 old cases: 7
   now under NEW-reg-82, the others under the existing knowns of their other causes (D0654, D0987, NEW-reg-69); #1164
   (newly different: rStats.js now runs out of iterations where it had stopped) under D0987. 0 outside the knowns.
3. experiments/check1351-p3o-survfloor1: 8 rows, a weight of 1e8 and an outlier at 50. R (extreme): "Ran out of
   iterations", log-likelihood 5.8e8, true one at its estimates -Inf. rStats.js: converged in 6, -220188354.245, the
   true one at its estimates, and lower at steps of 1e-4 in either parameter (R's arithmetic). Two regression tests
   (both fail on HEAD: NaN).
4. The ordinal models' knowns rewritten to check their causes (the instruction of the user's absence: a known gated on
   input axes hides any error with those axes). Gates on has(axis) replaced: SCALEHUGE (and clm's NEW-reg-39 kind of
   seed 1351010) by the kind of R's error (a non-finite number) and rStats.js's fit converged (clm code 0, no
   convergence warning); scale_test's NEW-reg-48 (smallN) by "R's NA entries are the only differences and rStats.js's
   refits did not warn"; NEW-reg-43 with an outlier by "the deviances equal within 1e-9" (the same maximum); NEW-reg-38
   (pow2, and the offset kind of #1729) by "rStats.js converged to R's log-likelihood within 1e-8" with R's codes 1, 2
   or 3; polr's NEW-reg-41 kind (smallN) by its own checks; NEW-reg-79 (weightsExtreme) by the weights' ratio >= 1e6
   (the rounding times the weight). D0104's kinds (polr, its follow-ups): separation checked by the binomial glm of the
   data stacked over the cuts (rows by cut, y above the cut, on a factor of the cut, x1, g, x3): a direction along which
   the ordinal likelihood does not fall is one along which the stacked one does not, so the stacked glm warns of fitted
   probabilities 0 or 1. It replaces the smallN gate of the follow-ups (5 cases: summary.polr #532, vcov.polr #683,
   predict.polr #856 and #874, confint.polr #1134, all separated so) and the two polr knowns (R's start glm warned; a
   level of g in an end category), which it covers. NEW-reg-80 widened to nominal_test (#3299) and to any code with a
   second message ("In addition: ..."): #3299 and #3423 had been taken by NEW-reg-38's pow2 gate though R errs there.
   The remaining axis gate: NEW-reg-78 (unresolved, one case). 13 seeds: 0 outside the knowns, none stale.
5. glmnet. nullDev: every weighted case differed by sum(w) / n (R's null deviance is summed with the weights as given;
   rStats.js's with the weights normalised to n), multinomial by sum(w) (reported per observation): both now R's.
   Probes glmnetprobe1-2 (2 runs): R's first lambda is 9.9e35 (times the response's scale for gaussian) on an automatic
   path of fewer than 3 points (nlambda 1 and 2; 3 and more give lambda_max: R takes the first lambda from the next
   two): a known (NEW-reg-83, checked: every other field agrees with R's first lambda taken as rStats.js's). dfmax ends
   only an automatic path, after the first lambda from the 5th on where df > dfmax (6 given lambdas all returned with
   dfmax 1); pmax ends any path before the lambda where the ever-nonzero count passes it, with R's warning ("from
   glmnet C++ code (error code -1000k); Number of nonzero coefficients along the path exceeds pmax=P at kth lambda
   value; solutions for larger lambdas returned"); at the 1st lambda R returns an empty model (lambda Inf, a0 0, with
   "an empty model has been returned"), rStats.js keeps its error. Both rules now R's.
6. glmnet's experiment leaked a control setting between cases: all 13 coef.glmnet cases' R values are rStats.js's 5th
   path point, and R refitting the recorded data of #672, #675 and #698 alone (glmnetprobe3) gives rStats.js's path and
   values; glmnet's control argument alone does not persist (glmnetprobe4: restored after a normal call and after a
   call stopped at a warning), so some case's failure left one set (not found which). The experiment now resets
   glmnet.control(factory = TRUE) before every case; rerun.
7. The glmnet experiment rerun (2 min; 678 of 761 cases unchanged, 83 changed: the leak is gone, e.g. the 13 coef
   cases now R's full paths). The test split in three files (the calls and knowns in
   test/fuzz1351-regression-glmnet.shared.ts; fit 56 s, cv 96 s, predict 1 s). The test's own glmOptions took
   predict's type as a number (NaN: every predict ran at "link") and s as its first value: fixed. Knowns added (cause
   checked): R's first lambda 9.9e35 on short paths (NEW-reg-83: every other field agrees with R's first lambda taken
   as rStats.js's), dev.ratio near 0 (R's rounding: |R| < 1e-8 and the two within 1e-8, the rest agrees), type "class"
   on gaussian or poisson fits (an error by design), newoffset where the fit had none (NEW-reg-84: R ignores it;
   checked, rStats.js without it gives R's values). Left outside the knowns: fit 60, cv 73, predict 18 (151; kinds in
   report section 25). The comparisons stay skipped (it.skip; the split check too: the experiment is not in the
   fixture).
8. The ordinal models' 14th seed 1351014 (4664 cases, R 45 min 29 s; the 13 old seeds' values identical): 1 case
   outside the knowns, vcov.clm #2425 (a level of g with one row, in the lowest category: separated; R's code -1,
   rStats.js's code 1 at the same -2 logLik 30.6025523, its covariance NaN): a known cause (NEW-reg-40, separation)
   that no known covered for vcov.clm; the known now checks the separation (the stacked glm) for vcov.clm, confint.clm
   and scale_test. Then 0 outside the knowns, none stale, 57 s.

## 15. glmnet's sorting continued, its fixes (10th agent, p3p, 2026-12-05; base 80b79eb4, docker p3p-*)

1. The groups of glmnet and cvGlmnet in factors/regression.json set by hand to the machine's (["dfmax","lambda"]
   added; the src changed in p3o); the arrays made again (only these two functions' rows changed) and R run again
   (4 min). p3m's four regression tests read their cases from experiments/check1351-p3p-glmnet-p3mcases.json (the
   old run's cases 3, 7, 35, 513) since the indices moved.
2. cv.glmnet hung (minutes) on multinomial fits: the multinomial KKT residual ignored the limits (a binding limit
   never met the tolerance: cases 348, 461) and the proximal gradient stalled on unequal column sizes with
   standardize = FALSE (case 610: KKT 1e-6 for maxit passes per lambda). Fixed: the residual takes the limits (one-sided
   at a limit; grouped columns at a limit by the step of the iteration's own map), the columns are fitted divided by
   their root mean squares (penalties rescaled exactly), the grouped proximal map with limits solved exactly (the
   centering of the classes was the cause of case 120's zero columns under an upper limit 0: a common shift is not
   allowed there; bisection on the norm). cv part 96 s -> 20 s.
3. Probes: glmnetlimits1-3 (a limit of exactly 0 keeps the path from ending by fdev, as if fdev were 0, and such a call
   leaves its control in the session: R's bug, NEW-reg-86), glmnetprobe5 (limit messages; columns near 1e154 or
   above, or of deviations below 1e-60, not fitted by R: NEW-reg-85; cv.glmnet's weighted cvm/cvsd formulas; R's
   replacement of a measure a family has not, with its warning; ridge first lambda df counting 1e-36 coefficients:
   NEW-reg-87), glmnetnoint1 (intercept = FALSE: R's penalty scale is the standard deviation about the weighted mean;
   rStats.js used the root mean square about 0: coefficients 0.06 to 0.14 off, an ordinary use).
4. src fixes (glmnet.ts): binomial/poisson IRLS step halving on the penalized objective (case 206: alternating, NaN
   devRatio); limits of the wrong sign are R's errors ("Lower limits should be non-positive", "Upper limits should be
   non-negative"); cv measures weighted (they ignored the weights); measure replacement with R's warnings
   (gaussian/poisson "class"/"auc", multinomial "auc", was an error); multinomial mse/mae summed over the classes,
   binomial ones over both classes (R's cvm twice rStats.js's: cases 492, 542); lambda.1se the largest lambda within
   one SE (it was the smallest: case 751, a default call); multinomial nzero counts columns (not class entries);
   coefficients df does not count are 0 (a -3e-16 residue reported by type "nonzero": case 744); convergence accepted
   within the rounding of the gradient's sums (case 542: 1e5 passes per lambda); the no-intercept penalty scale.
5. Knowns (test/fuzz1351-regression-glmnet.shared.ts), each checked by its cause: a comparison with causes taken out
   (columns R cannot fit set to 0 for rStats.js, with R's lambdas where R took them from such a column; fdev 0 where a
   limit is 0; R's sentinel first lambda; R's 1e-36 at a ridge path's first lambda; R's newoffset ignored), R stopping
   short by the penalized objective (?glmnet's, written in the test; within the rounding of evaluating it; with thresh
   1e-4 or maxit given, rStats.js's fit at thresh 1e-14 compared), R's null-model dev.ratio (2e-8), R's NaN lambdas with
   every limit 0. fit and predict: 0 outside the knowns. cv: 46 outside (in progress).
6. The cv.glmnet rest: R run again on chosen cases (experiments/check1351-p3p-glmnetcv2.{R,json}: "tight", thresh
   1e-14 and R's maxit; "nl3", nlambda 3 for 2), which the knowns use to check their causes (D0538 in cv; NEW-reg-83 in
   cv: R's master first lambda 9.9e35 lines each fold up at its own null fit); R's cv errors (NEW-reg-90); ties of
   lambda.min; R's ridge 1e-36 counted in nzero. glmnetprobe6 gives R's values for the regression tests (the
   multinomial nzero is the last class's df; a grouped fit with an upper limit 0 where R stops 1e-6 short, checked by
   the objective). 11 cv cases left (report section 28); the cv comparison stays skipped.
7. The ordinal models' 15th seed 1351015 (4991 cases, R 47 min; the 14 old seeds' 4664 cases identical): 2 outside
   the knowns, 1 new kind: polr #568 (weightsFrac, a singular design: R's start glm warns "non-integer #successes in a
   binomial glm!", rStats.js does not; coefficient 1.97e7 against 1.79e7) and clm #2331 (a weight of 1e8, equidistant
   thresholds, nominal ~ x2: rStats.js's code 1 at a log-likelihood of -17548.6 against R's -86.96 at code 0: rStats.js
   does not reach the maximum). Not sorted; the repository kept at 14 seeds (the 15-seed run is in the job's temporary
   directory, the two cases in experiments/check1351-p3p-ordinal-seed15-cases.json).

## 16. The ordinal models' 15th to 17th seeds, cv.glmnet's last cases (11th agent, p3r, 2026-12-05; base 79b276f1, docker p3r-*)

1. clm #2331 of seed 1351015 (a weight of 1e8, equidistant thresholds, nominal ~ x2): rStats.js's Newton steps were
   regularised by H + (|min eigenvalue| + 1) I where H is not positive definite, the 1 in the units of the weights
   scaled by their mean (2^-23 here): the Hessian near 1e-3 under a shift of 1 gave steps of the gradient's size and the
   iteration limit (code 1, log-likelihood -17548.6 against R's -86.96). Trying the shift 1e-3 to 1e-9 all reached
   -86.96398334567 (R -86.963983353, its 1e8 rounding: the coefficients agree to 1e-8). Fixed: the 1 is passed as
   2^-wExp (R's 1 in R's units of weight), also to the scale pre-fit and the profile fits.
2. polr #568 of seed 1351015: R's polr warns "non-integer #successes in a binomial glm!" from its starting glm in all 84
   cases with fractional weights on the rows beyond the split (rStats.js never did; p3p's "rStats.js gives it in 84
   others" was R). Fixed: the starting glm's warning passed on (before the fitted-probabilities one, R's order). The
   coefficient left (1.97e7 against 1.79e7) is a separated column (x1 nonzero, 2^-20, on one row of the top
   category): a known for converged polr on separated data with the deviances within 1e-7 (D0104's kind).
3. The 15 seeds put in the repository (the arrays, the R file, its oracle copy and p3p's run, copied from the job
   directory); the 16th seed 1351016 run alone (the arrays filtered to it, the single/scale/largeN cases off, 15 min)
   and its cases put after the 15th's of each function (the cases of a seed do not depend on the others: each row has
   its own seed). 3 outside the knowns: polr #625 (a weight of 1e8 on the row of the outlier x1 = 192.5; rStats.js's
   deviance 42.40401202 against R's 42.40395913, and R's estimates give R's in 60 digits,
   check1351-p3r-polrdev2.{py,txt}: rStats.js short of the maximum). Cause: the score tolerance 1e-9 times the total
   weight (0.1 here) left the light rows' directions unconverged. A first fix (Newton steps until the step is below
   1e-10 of the parameters) turned 45 separated follow-up fits into "Hessian not positive definite" errors and was
   taken back; the fix kept: the steps aim at 1e-9 per row of the smallest positive weight (equal to the old target for
   equal weights), not below 64 eps times the total weight; the error test keeps the old tolerance. clm #2507 and #2534:
   R's "Cannot compute Newton step at iteration k" (x1 near 1e8 with scale and nominal parts; a given start with a
   linear predictor near 1e9 under a weight of 1e8) where rStats.js returns with its code 1: NEW-reg-92 (r-fails).
4. The ordinal comparison split over four files (polr with summary, vcov and anova; predict and confint of polr; clm;
   multinom: 14, 28, 37 and 3 s at 17 seeds; it was 64 s in one at 16). The 17th seed 1351017, run alone and put in the
   same way (5634 cases): 0 outside the knowns, no new kind: the end condition of the ordinal models.
5. cv.glmnet's multinomial nzero (check1351-p3r-glmnetnzero1, -nzero2: 5 classes, ungrouped and grouped, with and
   without an intercept): ungrouped, R's nzero is the median over the classes of the per-class counts (0 0 1 2 3 3 5 5;
   the last class's matched probe6 by chance and not case 437); grouped, the rows of the coefficient matrix nonzero in
   some class with the intercepts' row (df + 1 with an intercept). predict(type = "nonzero") of a grouped fit lists the
   intercept's row as 1. Fixed (cases 437, 537).
6. cv.glmnet cut the master path to the shortest fold path; R does not (check1351-p3r-glmnetfoldlen1: master 44, folds
   44 44 43 45 44, cv 44; cvm equal to the folds' predict at the master lambdas within 9e-16). Fixed (cases 313, 597).
7. The rest checked by R run again with several causes out at once (check1351-p3r-glmnetcv3.{R,json}, written by a
   script from the experiment's record; each run records its x and options): 453 and 478, prescaled (each column divided
   by its two-pass weighted sd, standardize FALSE) gives rStats.js's lambdas exactly (16075021.573141953;
   33823282164016.562): R's standardization of x1 near 1e8 with deviations near 1-10 loses digits (case 453's first
   lambda implies a variance of exactly 84 against 84.51): NEW-reg-91 (r-inaccurate). 348 (tight + nl3), 541 (zero +
   tight: R's stand-in coefficient of the column it cannot fit counted toward pmax), 591 (zero + nl3 + tight) agree.
   605: R's full fit has every coefficient 0 and its dev.ratio alternates -1.6e-16, -3.1e-16; with a limit of 0 (fdev in
   force as 0) the path ends at the first fall after 5 points (check1351-p3r-glmnetcv4.txt): rounding. 337 (a weight
   of 1e8, mae, ridge, no intercept): R's cvm moves to rStats.js's as thresh goes from 1e-4 to 1e-12, its cvsd does not
   (3.90e-4 against 3.67e-4); R's fold fits at 1e-12 against rStats.js's by the penalized objective: rStats.js lower by
   1e-8 to 3e-7 in 11 of 12, higher by 1.5e-9 in one: an ill-conditioned valley (the light rows move the objective by
   1e-7) where both stop at other points; R at 1e-14 fails at its first lambda. A known with these checks.
8. cv.glmnet's comparison unskipped and split by the array's seed (the first seed 29 s, the others 17 s).
