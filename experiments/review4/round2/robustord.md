# Review of part `robustord` (rq, nls port/profile, clm, clmm, polr, emmOrdinal)

| id | file:line | finding | status | severity | new / incomplete / older |
|---|---|---|---|---|---|
| R1 | rq.ts:1012, 1047, 1095, 1105, 1121 (rqInverse, rqBread, rqMeat, rqNidCovariance, rqKerCovariance), 1570, 1641 | With x + I(x^2), x far from 0, the fit is now right but the nid prediction intervals, `se: "ker"` and rqAnova computed from it are wrong (zero-width intervals, widths x7000, NaN, F < 0), no warning | confirmed | high | incomplete (1.49.1 wrong or an error; mid the same or an error) |
| O1 | clm.ts:1657 (`near`/`follow` only with centred scale or basis), 1607 profileFit ignores the Newton status; BASIS_SHARE 1e-3 | clmConfint (profile, the default) stops short with link cloglog / loglog when x is 60 to 2000 from 0 and the formula has x^2 or x:g: 188 of 188 data sets with years 1990..2020 wrong; the limit can equal the estimate; code 0, no warning | confirmed | high | incomplete (1.49.1 and mid the same) |
| O2 | clm.ts:1657 ff. | clmConfint throws ("f() values at end points not of opposite sign", "the likelihood is 0 at the starting values") or gives a wrong limit for a scale model with x 60..130, logit too; works at origin 0 and at 1990 | confirmed | medium | incomplete (1.49.1 the same) |
| O3 | emmOrdinal.ts:208 ff. (polr branch; only the clm branch got the fit's coordinates) | emmeans of a polr fit with x + I(x^2), x a date: SEs wrong by 1 to 270 %, 0 or NaN, no warning | confirmed | medium (high for dates) | incomplete (1.49.1 also wrong) |
| R2 | rq.ts:1257, 1307 (RankPathError), 1401 (rankLimitByDefinition) | rank limits of tied data jump: 0.32235 where 1.49.1 gives 0.29386 for all 200 row orders tried and where the same data with noise of 1e-6 give 0.29386 in 199 of 200 | confirmed (jump and change); which one quantreg gives: not known | medium | new (mid = old here) |
| R3 | rqPolish.ts:263 rankLimit, rq.ts:1401 | rank limits: error "the profile of the check loss could not be followed" for 12 integer rows with years and x^2; and for another 12 rows the limit depends on the row order (-1392.66 or -4526.00) | confirmed | low (about 1 in 2000 tied data sets) | incomplete (1.49.1 an error) |
| O4 | emmOrdinal.ts:110 (inFit) | emmeans of clm, x + I(x^2), scale ~x, x near 2000: SEs off by up to 0.4 % | confirmed | low | incomplete |
| O5 | clm.ts:440 independentColumns | clm and clmm drop I(x^2) of dates near 45000 (span 10 to 30 days) with NO warning, coefficient NaN; polr keeps it (other log-likelihood) | confirmed | medium | older; contradicts "does not depend on the origin" in repairs.md |
| N1 | nls.ts:1349 onLowestBranch | nlsConfint of a sinusoid: limit still too narrow where the lower branch lies far from the estimates (7 of about 510 limits of `a`) | confirmed | low | incomplete (1.49.1 the same) |
| N2 | nls.ts fitCore, port | "step factor reduced below minFactor" for y ~ a*exp(-b*x)+c with bounds (about 7 % of random bounded problems) although the bounded minimum exists and is the only one | confirmed | medium | older (1.49.1 the same); the repair covers "number of iterations exceeded" only; about 20 of 12600 fits that 1.49.1 returned (18 of them slightly off the minimum) now stop |
| N3 | nls.ts fitCore, port | port reports convergence at a corner that is not a minimum (SS 4.77 times the bounded minimum) | confirmed (1 of 12000) | low | older |

Runnable files, all in this folder: ev-rq.mjs, last.mjs, last2.mjs (R1 to R3), p1.mjs, p3.mjs, p4.mjs, ev-ord.mjs, misc.mjs (O1 to O5), nls2.mjs, last2.mjs (N1), ev-nls.mjs, port3.mjs (N2, N3).

## R1
Why the right value is known: x + c is an exact change of coefficients of `y ~ x + I(x^2)`, so the prediction, its variance, the test of the x^2 coefficient and the joint test of the slopes are those at c = 0 (at 0 all libs agree). The fit passes this (rho and predictions equal).
`ev-rq.mjs`: 60 rows, tau 0.5, intervals at the same three points:

    x = 0..15        2.979..3.714   5.514..6.254   4.615..5.922
    x = 2005..2020   2.703..3.990   5.88396..5.88396   4.035..6.502      (zero width, no warning)
    x = 45000..45015 2.931..3.762   5.044..6.724   4.489..6.048
    ker SE of x^2: 0.01068 / 0.01068 / NaN      rqAnova over tau .25 .5 .75: p 0.992 / 0.992 / 0.0107

`last.mjs` (60 data sets each, width at the middle against the width at origin 0): x in 1990..2000: zero width in 30 of 60, else up to 14.7 times; x in 45000..45030: zero width in 29, median 383 times, largest 7416 times; p of rqAnova off by more than 0.01 in 30 and 58 of 60. rq6.mjs seed 22 has a negative F (-134.7, p = 1). x in 1990..2020: widths 0.87 to 1.07 times.
Cause: rqBread, rqMeat and the inverse are formed with the raw (once centred) columns and the variance is row' V row; the coordinates of rqPolish.ts are not used there. For dates 1.49.1 and mid stopped with an error; now a wrong number is returned.

## O1
Check that needs no reference: the profile limit b must satisfy 2 (logLik(fit) - logLik(x^2 coefficient held at b)) = qchisq(.95, 1) = 3.8415; holding is exact with `y ~ x + offset(b x^2)`.
`ev-ord.mjs`, part A: link cloglog, 100 rows, x = 0..30 against x = 1990..2020 (same logLik -117.25773385, same estimate 0.000935388, code 0, no warnings):

    x = 0..30       [-0.0025116, 0.0046073]   statistic at the limits 3.8415, 3.8415
    x = 1990..2020  [ 0.0009354, 0.0013787]   statistic at the limits 0, 0.0595     (lower limit = the estimate)

`p3.mjs` (x^2 limits against those at origin 0): cloglog and loglog at 1990..2020: 188 of 188 wrong; at 60..70: 46 of 180 wrong and 4 errors; logit and probit: 0 of 736. `p2.mjs` (also x:g): wrong share 9 % at +60, 21 % at +100, 24 % at +200, 33 % at +500 and +1000 over logit, probit and cloglog; polrConfint, same data: 0 of 420 wrong. At 1990..2000 (basis in use) clm is right.
Cause (reading): without a basis and without centred scale the start at the new value leaves the other coefficients where they were (`follow` undefined), Newton stops on a step that does not improve, and profileFit does not look at its status. polr uses share 0.1, clm 1e-3.

## O2
`ev-ord.mjs`, part D, logit, 100 rows, all fits code 0: `y ~ g`, scale `~x*g`: x = 0..30 gives limits; x = 60..90 gives sca.x:gb [-0.064892, 0.046258] where [-0.064892, 0.047321] is right (that coefficient does not depend on the origin: exp(z zeta) changes by a factor for each group that the thresholds, gb and sca.gb take up); x = 100..130 throws "f() values at end points not of opposite sign". `y ~ x + I(x^2)`, scale `~x`, x = 60..90: the same error, for all coefficients. `p4.mjs` (4 data sets a cell): errors or wrong limits in most cells at 60 and 100, none for logit at 1990.
Also cloglog, `y ~ g`, scale `~x + I(x^2)`, x = 0..30: "the likelihood is 0 at the starting values" (older).

## O3
`ev-ord.mjs`, part B and polr1.mjs: latent means at the same two points, SE at origin 0: 0.25800, 0.37608; x + 20000: 0.25698, 0.37541; x + 45000: 0.27318, 0.37129. The clm fit of the same model at + 20000 gives 0.25800, 0.37608. polr1.mjs seed 17 (cauchit, + 45000): SE 1.075, 0.547 for 0.288, 0.223, and mode "prob" SEs null, 0, 0.25; seed 24: null. 77 polr fits with x^2 and x + 45000 or epoch seconds were off by more than 1e-4 (none with x^2 at + 60 or + 2000; with x^3 also at + 2000); the estimates and polr's own standard errors are right.

## R2
`last2.mjs`: 20 rows of integers, `y ~ x`, tau 0.5, level 0.9, 200 row orders:

    1.49.1, mid: lower 0.29386 in all orders; upper 1.35040 or 1.20079 (depends on the order)
    now:         lower 0.32235, upper 1.20079
    now, y + 1e-6 noise: lower 0.29386 in 199 of 200

The library's rule for data without ties interpolates between events (also those where T does not change); the new rule for ties interpolates between kinks of V only. The two differ also without ties (rq2.mjs: about half of the untied limits), so one tie switches the rule. rq3.mjs: of the limits of tied data for which 8 random perturbations agree, `y ~ x`/`y ~ g` with x of few values 25 to 32 % differ from that common value. The order dependence of the upper limit was a real fault; the lower limit had none and changed. I do not know quantreg's value for these rows.

## R3
`last.mjs`: x = 2015,2018,2011,2012,2017,2016,2017,2015,2018,2011,2013,2012, y = 1,3,2,4,6,-1,5,2,5,0,-1,3, tau 0.4: lower limit of x -1392.66 (162 row orders) or -4526.00 (38). x = 2017,2011,2010,2011,2013,2011,2016,2017,2012,2016,2011,2013, y = 4,3,-1,0,2,0,5,6,1,5,0,3, tau 0.5: error; with x - 2010 the limits of x^2, which do not depend on the origin, are [-0.20334, 0].

## O4
`misc.mjs`: emmeans mode "prob" against clmPredict on the same rows (they are the same function of the parameters): SE ratio off by up to 0.0039 at x + 2000 with scale ~x; below 1e-8 at 0, 100, 20000. The basis is not used there (share above 1e-3) and clmFarLocation asks for more than 1000 units of the column.

## O5
`ev-ord.mjs`, parts B, C: x = 45000..45030: clm beta {x: 0.1333, I(x^2): NaN}, `warnings: []`; clmm returns beta {x} only and warns of the variance alone. polr on the same rows keeps the coefficient (0.0026169, as at origin 0). The tolerance 1e-7 is a deliberate choice (R's); the silence is not documented where I looked.

## N1
`last2.mjs`: 6 rows, `y ~ a*sin(b*x)+c`, level .95: upper limit of a 7.27679, target SS 21.6563. With a held there b = 5.1775, c = 1.837 gives SS 18.473 < target, so the profile has not crossed; the first crossing is near 7.63 (nls2.mjs, seed 22).

## N2, N3
`ev-nls.mjs`: 6 rows, weights, a <= 3.6, 0.05 <= b <= 0.45, c <= 0.6: error from three starts. The minimum over the box (scan of b, bounded least squares for a and c) is 3.309590 at b = 0.0764, one local minimum only; the search stands at 3.310838 when it gives up. Within the first 5 steps, before the Newton steps (after 20) can begin.
`port3.mjs`: a >= 60000, c <= 3000, start at both bounds: returned a = 60000, b = 0.448, c = 3000 with SS 4.735e8, converged; the minimum is 9.936e7 at b = 0.108.

## Tested without a fault
- rq coefficients, br and fn: 295000 fits against all elemental subsets (origins 0, 2010, 2000 in 0.01, 45000, epoch ms, units 1e-6 and 1e3; ties, weights, factors, no intercept, n = p + 1, several tau): the minimum always. One needless "could not be verified" warning.
- rq: `type: "direct"` intervals, rank limits without ties under row order; nid SE of `y ~ x`, `y ~ x*g`.
- nls port: no fit outside its bounds; "number of iterations exceeded" 5 against 313 before. nlsConfint: the limits found lie on the exact profile apart from N1; new NaN limits (with a warning) replace limits that were wrong.
- clm against my own likelihood: 4100 fits (4 thresholds, 5 links, scale, nominal, weights, offsets with constants up to 1000, `start`): stationary, SEs equal the numerical Hessian's.
- clm invariance (+100, +2000, +20000, +45000, x 1000): 1840 fits: logLik, codes, predictions with SEs, anova, coefficients; clmSlice; emmeans mode "scale". 2 fits with n = 40 and a scale model ended in another local maximum. Scale model with an offset is not invariant by its definition.
- polr: 512 fits invariant, equal to clm in logLik and SE; profile limits (1 of 512 off by more than 1e-3, not looked into), anova not.
- clmm: about 480 fits invariant (logLik, SE, code, modes, predictions, emmeans), cloglog and random slopes not tried.

## Not reached
polrAnova, clmmAnova, `se: "boot"` of rq, rank limits with weights against the definition, clmNominalTest / clmScaleTest in the far coordinates (few cases), clmConvergence digits, clmm with random slopes, nAGQ or start, the priorWeights hunk of emmGrid.ts and the level "" hunks (read only), designCoordinates in designBasis.ts (used outside this part), about 20 to 30 clm fits of 4000 with code 1 on ordinary data (not looked into).
