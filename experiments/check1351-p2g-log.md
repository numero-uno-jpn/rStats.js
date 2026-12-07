# 1.35.1 P2g: the rest of multivariate and of smoothing on random inputs

The log of the trials of 1.35.1 P2g (briefs/check-1.35.1.ja.md; the report briefs/check-1.35.1/p2g-done.ja.md), in the
order they were made. Branch dev/check-1.35.1 at 8e59db5a, not committed. R 4.6.2 x86_64 in
rstats-oracle-amd64:4.6.2 (`--network none --memory 1200m`), containers named p2g-*. Another agent (p2f) works on
the time series in the same tree.

## Multivariate (`/multivariate`)

1. `check1351-p2g-probe1`: R's answers to the option classes of ca, cacoord, mjca, sammon and isoMDS. ca: nd < 0 an
   error, nd in [0, 1) one dimension (1:nd), suprow/supcol <= 0 or in (0, 1) errors, 2.5 as 2. mjca: nd ignored by
   sv; supcol <= 0 or in (0, 1) errors ("argument of length 0"). sammon and isoMDS: k < 1 errors; niter, magic,
   maxit, tol and p taken at any value; isoMDS with p = 0 ran for more than 3 minutes (stopped; left out of the probe,
   and recorded as "not run" in the experiment). A duplicated row: "zero or negative distance"; 1e300 and 1e-300: R
   stops (distances overflow, or "invalid initial configuration" from cmdscale's zero eigenvalues).
2. `fuzz1351-multivariate-ca` (ca, summary.ca, cacoord, mjca) and `fuzz1351-multivariate-mds` (sammon, isoMDS), first
   runs: R stops on most rows: ca and summary.ca on tables of 1 or 2 rows ("incorrect number of dimensions",
   "subscript out of bounds"), mjca on a one-level variable and on one row ("dim(X) must have a positive length"),
   sammon and isoMDS at 1e+-300. Those axes moved out of the arrays (one case each), smallN 3 rows for ca, 5 for mjca.
3. caCoord against R (`check1351-p2g-cacoord1`, ?cacoord): R's default type is "standard" (match.arg), rStats.js had
   "symmetric"; symbiplot scales both sides by sqrt(sv) (rStats.js: standard); R returns both sides only for rows and
   cols both NA or both TRUE, the rows for rows = TRUE, the columns otherwise (rows = FALSE, cols = FALSE too). Fixed.
   cacoord with one dimension of a scaled map: R stops ("non-conformable arguments", NEW-mv-16); dim in the arrays now
   two dimensions, one case of one outside.
4. ca with nd in [0, 1): R keeps one dimension and stops with supplementary points (NEW-mv-15); nd < 1 made error levels.
   Tables on an offset of 1e8: departures from independence of 1e-8 of the counts; a known difference bounded by the
   perturbation of each dimension (10 eps sv1 / gap, eps 1e-8 on an offset, 1e-14 otherwise) also covers dimensions of
   equal or zero singular values. Supplementary points on an offset differ by up to 14 % although the singular values
   agree to 1e-6: not explained by the conditioning, not checked in higher precision (no mpmath here): UNRESOLVED-mv-4.
5. mjca: R keeps rows with a missing value (its indicator row of zeros), rStats.js drops them (design, NEW-mv-22); R
   keeps J - Q dimensions, numerically zero ones too (NEW-mv-24); R's internal errors on supplementary variables with a
   subset (NEW-mv-23); subsetcat's dimensions and inertias differ (UNRESOLVED-mv-2); the adjusted colcor above 1 and
   the supplementary categories' coordinates differ (UNRESOLVED-mv-3). Not explored further (two looks).
6. sammon and isoMDS: R's isoMDS returns a given y as it is for maxit 0 and keeps the configuration's position and
   orientation; rStats.js centred y and turned the columns at the end (and so differed from R by a sign even from
   cmdscale's start): both removed. sammon with niter 0 returns y uncentred: rStats.js centres only after iterations.
   sammon's stopping rule (`check1351-p2g-mdstrace1`, R's trace lines): tested every 10 iterations against the stress
   10 iterations before (it stops at 30 where the stress fell from 0.00269 at 10 to 0.00003 at 20, at 40 where it fell
   from 0.00379 to 0 between 20 and 30); rStats.js compared consecutive iterations from 20: fixed. Without y, R's
   columns turned to rStats.js's (D0690, cmdscale's signs). isoMDS where R stops away from a minimum: D0709; where
   rStats.js stops above R (case 106: 11 iterations, R more than 20) and on an offset: UNRESOLVED-mv-1.
7. Models again (`fuzz1351-multivariate-models`): the axes on which R always stops (na, single; summary.manova's single
   and scaleHuge) out of the arrays, the pairs that make R stop forbidden; lda.formula (lda's levels) and manova (its
   tol) added; seed 1351007. Values: lda 7 -> 28 rows, predict.lda 7 -> 24, kmeans 43 -> 133, summary.manova 2 -> 12.
   Found in rStats.js's lda: the eigenvalues of the raw within-groups matrix were compared with tol (a direction of
   variance ratio 1e-4 rejected, "variables are collinear" where R has none), the QR rank test used sqrt(tol), and the
   discriminant directions were cut at an eigenvalue ratio of tol: all three now as ?lda says (variance of unit-variance
   combinations below tol^2, so standard deviations below tol; the singular values against tol). ldaPredict's dimen
   above the number of dimensions: R uses them all, rStats.js stopped: fixed. lda with an empty declared level and a
   prior for every level (`check1351-p2g-ldaprior1`): R keeps the other priors unnormalised (0.3, 0.2) and one
   discriminant dimension too many (NEW-mv-29, r-bug). NEW-mv-13 (kmeans' permuted clusters) no longer reached in the
   new arrays (its known entry removed). Seed 1351008: one new kind (R's noise direction of svd 7e-9 above tol 1e-10 on
   an offset, NEW-mv-6), seed 1351009 run after it.
8. Basic: seed 1351004 (1165 cases): no new kind.
9. Coverage: fn-map gets lda.formula; ca's table labels renamed rnames and cnames in the record (rows and cols are
   caCoord's options, counted as such with array values); scripts/fuzz-coverage.mjs crashed on a factor value absent
   from a case whose factor has no default level (JSON.stringify(undefined).slice): now String(...) (a fix of the
   message only). Multivariate after this: functions, values 0 uncovered; keys 1 (cmdscale's xRet, not in this task).

## Smoothing (`/smoothing`)

10. `fuzz1351-smoothing-splines` (bs, ns, predict on their bases, splineDesign, interpSpline, periodicSpline, and
    polySpline, predict, backSpline, splineKnots, splineOrder on R's own spline objects of each kind). The object's
    fields kind, knots, coefficients, order and period are input names of the export: their levels edited (no default
    for kind, knots, coefficients; order and period by kind, the other pairs forbidden), and the record repeats kind,
    order and period in its options (scripts/fuzz-coverage.mjs counts values from the options). The first run ended R
    with a segfault in predict.spline: `check1351-p2g-splinederiv1`: predict of a pbSpline with deriv = -1 ends R with
    "segfault from C stack overflow" (the other kinds: "'deriv' must be between 0 and 3"; deriv 0.5 is taken as 0):
    deriv < 0 out of the arrays (one case per other kind after them; NEW-smooth-8, R's bug).
11. interpSpline(bSpline = TRUE): R's knots beyond the ends are the first three shifted down by x[4] - x[1] and the
    last three shifted up by x[n] - x[n-3] (read off R's output on 5 points); rStats.js reflected them about the ends
    (the same only for equal gaps): fixed in src/models/splines.ts (the B-spline form only; the npolySpline and the
    fitted function are unchanged). predict.basis' record has the warnings of the fit too (the test's call now joins
    them: R's "shoving 'interior' knots" came from the fit).
12. Known: data near 1e+-300 (R's bases overflow; rStats.js's basis is that of the unscaled data: checked in the
    test by dividing the data by the scale), a constant x (R's knots on the boundary with its warnings; D0997), ns's
    interior knots outside the boundary (rStats.js's documented error), a fractional deriv (D0401), a missing value
    (rStats.js stops), backSpline of 4 or 5 points on an offset (UNRESOLVED-smooth-3, not examined). Seed 1351004: no
    new kind.
13. `fuzz1351-smoothing-ppr` (ppr, predict.ppr): D0946 narrowed to the cases whose structure agrees (R's errors, yb,
    ys, the lengths of every field). Known besides: max.terms below nterms (rStats.js's error), predictors near
    1e+-300 and missing values in the new rows (R's Fortran stops), the spline smoothers on fewer than four distinct
    projections (rStats.js stops with smoothSpline's error, R returns NA). Only 19 of 178 ppr rows have R's values (the
    nterms left out, R's error, is a level of the arrays; the axes on which R stops meet in most rows). Seed 1351004:
    no new kind.
