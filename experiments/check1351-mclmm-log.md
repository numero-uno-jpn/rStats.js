# 1.35.1 P3: clmm, its summary, vcov and anova (fuzz1351-mixed-clmm) — recorded, sorted, four fixes (2026-12-06, session 58)

New experiment for four of the mixed area's functions not yet compared: clmm, clmmSummary, clmmVcov, clmmAnova. x86_64
R by standard input (about 45 minutes under emulation; arm64 R about 65 s for trials), black-box only.

## Experiment

- An ordered response r of 3 to 5 categories cut from a latent logistic variable; groups S, items I, a factor A, a
  covariate x, weights w. Forms r ~ x + (1 | S), r ~ A + x + (1 | S), r ~ A + (1 | S) + (1 | I). R's fits tightened
  (clmm.control(gradTol = 1e-10, rel.tol = 1e-15), as experiments/ordinal125-clmm*.R).
- clmm: link, threshold, weights (column or numbers), nAGQ, start (clm's coefficients and tau 0), contrasts (A as
  contr.sum), levels (the categories and A's reversed). summary, vcov and anova by form and link; anova against clmm
  without the first fixed term or clm of the fixed part.
- Seeds 1354201-1354203, each level alone from 1354211; largeN one case per function (n = 10000 in 50 groups). 338
  cases.

## Trial and error

1. ordinal's anova evaluates the names of its arguments again outside the calling function: "Unable to evaluate
   models." for fits held in local variables (probe 1; not the control argument, as first thought); the fits are the
   global GM0 and GM1 (also the table's row names, not compared: R's names are the arguments' expressions).
2. clm's aliased coefficients are NA: left out of start.
3. A clmm fit has no elements tau or stDev (the first x86_64 run recorded them empty): the standard deviations are
   VarCorr's attribute stddev; coef() is alpha and beta only. Run again.
4. R's warnings of its inner updates ("step factor reduced below minimum when updating the random effects at iteration
   N", "iteration limit reached ...", "Non finite negative log-likelihood at iteration N") are the trace of its search,
   left out of the comparison.

## Probes

- probe 1: the anova forms above; nAGQ: R rounds it (0.5 to 0, 1.7 to 2), 0 is the Laplace fit (the same logLik as
  1), -1 a fit whose sd stays at its start 1 (logLik -45.94 for -41.45).
- probe 2 (case 320, loglog): R's clmm reports -34.92 at sd 0.205, 1.5 above clm's maximum -36.41875; the cumulative
  model at R's coefficients is -55.095 by R's own computation of the link. Explained by probe 3.
- probe 3: **R's clmm with one scalar random term swaps the links loglog and cloglog** (its clm does not): at sd 1e-4
  R's clmm with "loglog" is the cloglog formula's value to 8 digits (-42.76023) and the other way round; logit and
  probit agree. Case 320's -34.92 is near clm's cloglog maximum -34.92166. With two terms R's links are right (case
  222: R's logLik at R's estimates is rStats.js's cloglog value to 1e-10, its loglog value is -87.08). The test
  therefore compares R's one-term clmm with one of the two links against rStats.js's with the other.
- probe 4 (case 323, probit, no axis): R's logLik -77.7842420715 at sd 0.0568; rStats.js's likelihood at R's estimates
  -77.7842420713; rStats.js had stopped at sd 1.2e-6 with clm's -77.7848855432.

## Fixes (src/models/clmm.ts)

- nAGQ rounded as R's round() (half to even); 0 is the Laplace approximation (it was an error, as were non-integers);
  -1 stays a RangeError (R's one-point rule leaves the variance at its start). TSDoc of the option.
- L-BFGS-B stopping at a point where the approximation is not defined ("L-BFGS-B needs finite values of 'fn'",
  thresholds out of order on nearly separated data; also with no fixed effects on plain data, case 320's smaller
  model): Nelder-Mead from the start, then the Newton steps. Clear RangeErrors where the likelihood cannot be evaluated
  at the start or the approximation is not defined at the estimates (a TypeError before, case 24).
- A variance stopped at (near) its bound 0: the search is started again from 0.05 and 0.25 and the better fit kept
  (case 323); and the boundary fit (every variance 0, clm's coefficients) is taken when it is better than where the
  search stopped.
- The inner Newton's stop: a decrement below the rounding of h (1e-16 n |h|, a sum over n rows) takes the full step and
  stops (it halved about 30 times a step at the optimum of 10000 rows: the largeN anova's model without fixed effects
  took 69 s, now 8 s, the same logLik to 1e-11).
- Regression tests test/check1351Fixes-mclmm.test.ts.

## Sorting: 85 kinds, all known (newBySet 0 / 0 / 0); the test is on, in seven files under 40 s alone

- D0853, D0861: rStats.js's logLik higher than R's or the same to 1e-8 (R's nlminb and its numerical Hessian at its
  stopping point; a variance at 0 left out with rStats.js's warning).
- D0854's kind: x in units far from 1, R stops. NEW-mclmm-2 (r-fails): nlminb's errors, non-finite likelihood at the
  start, "non-conformable arguments" on degenerate data. NEW-mclmm-3 (r-fails): a numeric start with two terms ("is.list
  (start) && length(start) == 2"). design: R requires more than two levels of a grouping factor. D0861's kind: R's
  vcov stops where a variance is 0. design: nAGQ -1; nAGQ 0 with two terms (R refuses quadrature).
- NEW-mclmm-1 (r-bug, probe 3): the link swap, compared through it (no known entry needed). A candidate for a report
  to ordinal's author (the owner's).

Proposed entries (P6): NEW-mclmm-1 to 3, nAGQ's rounding and 0 (CHANGELOG), the fixes (CHANGELOG: a fit that stopped at
a variance of 0 or failed now returns the better fit). P4: clmm's L-BFGS-B takes 886 evaluations (33 s) on case 60
(cauchit, two terms, a weight of 1e8).

## P4 (session 60, 2026-12-06): case 60's 33 s

- Counted (a temporary instrument): the fit's L-BFGS-B made 886 evaluations, about 57 ms each; 462 of the 1119 calls
  of the conditional modes' Newton (approximate) ran its 200 iterations with about 17 halvings each (1.86 million
  evaluations of h), every iteration on a gradient step: H not positive definite (the cauchit log-likelihood is not
  concave) at the search's large θ (326, 20). Their gradients were far from 0 (0.1 to 1 of the sum of the absolute
  terms), not at the rounding.
- Changed: where H is not positive definite, the Newton step on H + (1 + |min eigenvalue|) I (clm's newtonFit,
  ordinal's algorithm; the gradient step only if that fails too). Case 60: 53 s (on this machine at the time) to 0.95
  s, and the fit is better: log-likelihood -1762.47 where the search had ended at the boundary (every variance 0,
  -13876.5, with "a variance parameter is at its bound 0"). R fails there ("optimizer nlminb failed to converge"), so
  nothing to compare. Every other clmm comparison is unchanged (the arrays, largeN, check1351Fixes-mclmm, clmm.test).
- The part fit-slow (its own test file for case 60) is folded into fit: six files now.
- P6: CHANGELOG: clmm's conditional modes take a regularised Newton step where their Hessian is not positive definite
  (cauchit and other non-concave links): faster, and fits that ended at the boundary may now reach the inner optimum.
