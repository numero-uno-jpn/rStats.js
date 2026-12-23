# robustreg: review of the changes of 1.49.2

| id | where | fault | status | severity | kind |
|---|---|---|---|---|---|
| R1 | src/models/rqPolish.ts `independentRows` (`> 1e-12 * size`) | rq "br" (default) stops at a vertex that is not the minimum, no warning, for x of large values (epoch ms, 2.000e9..2.004e9) and for a quadratic in calendar years: the new check gives up silently | confirmed | high | incomplete |
| R2 | rq.ts `fitCore` (`tryFitFn` -> `fitBr`) with R1 | method "fn" on the same data: 1.49.1 stopped with an error, now a value that is not the minimum, no warning | confirmed | high | new |
| R3 | rq.ts `rqRankTiedEndpoint` / `rqRankOn` (intercept path) | rqSummary (rank, the default): "rank inversion: no feasible pivot" on tied data with x at +2000 (3.5 %) or +45000 (18 %); about 1 % of such data worked in 1.49.1 | confirmed | medium | incomplete, partly new |
| R4 | rq.ts `rqRankEndpoint` | rank limits of tied data change with the order of the rows (tau .25/.5/.75: about 7-12 % of data sets) and are then not those of the profile of the check loss, against the text on D0533 | confirmed | medium | incomplete |
| R5 | rq.ts `rqRankEndpoint` | about 0.1 % of tied data with tau n not an integer: a limit that is not that of the definition (one case right in 1.49.1) | confirmed | low | mostly older |
| R6 | rq.ts | years with x^2: errors "could not construct a full-rank initial quantile-regression basis", "invalid interior point" on full-rank data | confirmed | low | older |
| R7 | rq.ts `fitFn` | "fn" on a quadratic in years: loss 1.4e-5 (relative) above the minimum | confirmed | low | new (error before) |
| R8 | nls.ts `fitCore` "port" | with an active bound that a free parameter also meets, "number of iterations exceeded" (about 15 % of random bounded exponential fits); converges with maxiter 2000 | confirmed | low | older |
| R9 | nls.ts `searchEndpoint` | profile limit on a second branch: too narrow, no warning | confirmed | low | older |

All calls: N = lib/new.mjs, O = lib/old.mjs. Scripts in this folder (v.mjs prints most of the evidence).

## R1
The right value is the minimum of the check loss over ALL elemental subsets (lib.mjs `brute`, computed on the centred, scaled
columns: an exactly equivalent design), and also what rq itself gives for the same x in other units.

    x=[1568592000000,1471564800000,1445472000000,1482364800000,1558051200000,1570060800000,1498780800000,1542672000000,
       1540252800000,1497052800000,1575331200000,1469404800000]; y=[4,1,2,4,3,3,4,4,2,4,3,1]; z=[0,1,0,0,1,0,0,0,0,1,0,1]
    N.rq("y~x+z",{x,y,z},{tau:.75}).rho                       101.3823529   (z: -8.18, intercept 1071.9, for y in 1..4)
    N.rq("y~x+z",{x:x.map(v=>v/864e5),y,z},{tau:.75}).rho     3.25          = brute force
    O: 101.38 for both units

    x = 2000e6..2004e6 (5 values), y integer: 156 of 250 random sets not minimal, new and old the same (b.mjs). Example
    x=[2004,2000,2004,2002,2000,2000,2001,2004,2004,2004,2001,2000]*1e6, y=[4,2,5,5,2,3,3,5,4,4,1,3], z=[1,1,1,0,0,0,0,1,1,0,1,1], tau .9
    rho 1.85; x / 1e6: 1.20 = brute force

    Quadratic in years, x=2015..2024, y=[4.9,3.6,3.3,4.4,4.2,2.6,5.8,3.9,4.9,4.2]
    N.rq("y~x+I(x^2)",{x,y},{tau:.5}).rho                     4.2000
    N.rq("y~x+I(x^2)",{x:x.map(v=>v-2015),y},{tau:.5}).rho    3.2611        = brute force
    Not minimal: 24 of 200 data sets on 2015..2024, 117 of 200 on 2010..2015, 0 of 200 on 2000..2020 (c.mjs).

Random search (c.mjs), "br": y~x*z at +2.46e6 29 % not minimal; y~x+I(x^2) at 2000 + (0..4 or normal) 65 %.
In no case was new worse than old.

Cause: `independentRows` compares the pivot left (after the largest entry was eliminated) with 1e-12 times the row's largest
entry. The pivot of the intercept's column is about (dx / x) of 1, the size is x: rejected as dependent as soon as
x^2 / dx > 1e12, whatever the data. rqMinimum returns undefined and rqImprove keeps the vertex. Checked: with the columns
divided by their largest entry before the test and the threshold lowered to 1e-20 (a trial in a copy of the bundle, since
removed) 2015..2024 is 200/200 right, 2010..2015 198/200, 2.000e9 0.3 % wrong. (1e-20 is only a diagnosis: it lets a few truly
dependent rows in, and made a few other cases worse; the test needs the rounding of the column, not of the row.)
rqImprove returning undefined for "cannot be certified" and for "is the minimum" alike is why nothing is said.

## R2
    x=2010..2015, y=[4.7,2.4,4.2,3,5.5,3.8], N.rq("y~x+I(x^2)",{x,y},{tau:.5,method:"fn"}).rho = 5.90; minimum 2.33 (brute force)
    x=2015..2024, y=[5.6,3.3,.8,2.6,4,4.3,4.4,4.9,3,5.1]: 5.4146; minimum 4.3317
    O.rq: error "normal equations are not positive definite" in both. (w.mjs)
Rate (c.mjs): 11 of 200 (2015..2024), 44 of 200 (2010..2015); y~x*z at +2.46e6 19 %. Repairing R1 repairs most of it.

## R3
    x=[45000,45002,45004,45003,45002,45003,45002,45002], y=[4,3,6,3,5,3,3,2], z=[1,0,0,0,1,0,0,1], tau .75
    N.rqSummary(N.rq("y~x+z",{x,y,z},{tau:.75}))   RangeError: rank inversion: no feasible pivot
    O: limits (-Inf,Inf), (-Inf,Inf), (-4.5012762,Inf); x - 45000 in new: the same slopes' limits.
    x=2000+[4,1,1,0,4,1,0,2,0,3,3,1], y=[7,2,1,1,7,5,2,5,1,6,4,3], z=[0,0,0,0,0,0,0,0,1,0,1,0], tau .25: the same error (old too).
Why right: a shift of x moves the intercept only; the slopes' limits are those of x - 45000, which new returns.
u.mjs, x = 45000 + 0..4 (Excel dates), n 8..32: new stops in 701 of 3999, old in 3422; 46 stopped in new and not in old.
The slopes are walked on the centred design, so it is presumably the intercept's path that throws and takes the whole
summary with it (not traced). new-changes.md says "no longer stop ... (except rarely at very far origins)".

## R4
    x=[4,4,1,3,3,1,3,1], y=[4,6,1,7,4,3,6,2], z=[1,0,1,1,1,0,0,0], tau .75, level .9: upper limit of x 2.9794662
    rows in the order [2,7,5,0,4,1,6,3]: 2.9692992 (the same coefficients 1.5, 1.5, -2)
    definition (rank.mjs: T(b) = -V'(b)/scale, V by brute force over all restricted subsets, interpolation between kinks): 2.9692992
t.mjs: 178 of 2356 data sets with the same coefficients. For data without ties and tau n an integer the limits also differ from
this definition, in new and old alike (path-dependent, presumably R's rule): not counted here.

## R5
    x=[3,0,0,1,1,2,0,3,0], y=[6,2,1,3,1,3,2,4,0], z=[0,1,0,2,1,1,1,3,1], tau .5123, level .8
    intercept's upper limit: new 2.2832832, old 1.9696058, definition 1.9696058 (in new for every order of the rows)
    (for the slopes of this example new is right and old wrong: 1.6052 and -0.5646.)
d2.mjs: 0 wrong of 66 000 limits without ties; 259 of 198 000 with ties (93+16 where old stopped, 149 as old, 1 new).

## R6, R7
    rq("y~x+I(x^2)",{x:2015..2024,y:[3.7,4.5,3.4,2.4,5,1.7,4,3.6,5.1,4.5]},{tau:.5,method:"fn"})   "invalid interior point ..."
    c.mjs: "could not construct a full-rank initial quantile-regression basis" in 14 % of y~x+I(x^2) at 2000 + (0..4 or normal)
    x=1990..2020, y=[3.8,4.2,4.9,3.5,4.3,4,3.8,3.7,3.4,4.7,4.6,4,4.2,4.7,3.2,4.8,4.8,5.1,4.5,4,3.2,2.9,2.3,1.4,1.9,2.1,1.8,1.7,-.7,.7,-1.6],
    tau .5: "fn" 8.8002796, "br" 8.8001563 (= brute force)

## R8
    x=.2,.8,...,6.8, y=[6.46,5.95,4.64,3.56,3.86,2.23,2.27,2.32,3.25,2.19,2.26,1.88]
    nls("y~a+b*exp(-k*x)",..,{algorithm:"port",start:{a:3,b:.59,k:.45},lower:{a:2.2,b:0,k:0},upper:{a:Infinity,b:.59,k:.5}})
    "number of iterations exceeded"; control maxiter 2000: deviance 21.48163, below a grid search's 21.5626.
    p2.mjs: 227 of 1499 stop in new, 165 in old (most of the others were silently wrong in old: 516, now 11, and the one of
    these 11 that I followed is a true local minimum).

## R9
    x=.3+11*i/9 (i=0..8), y=[8.96642183,7.08160638,4.83702567,3.13725350,3.22271810,2.90347134,2.26135526,1.22204618,2.602898]
    nls y~a+b*exp(-k*x), nlsConfint level .99: b upper 10.876. With b fixed at 10.876 the refit has S = 5.716 (k 0.13), below the
    target 6.579; the profile reaches it only near b = 12 (b 11.5: 6.278, b 12: 6.631). The search follows the other branch
    (k 0.40). Old the same. 1 of about 1200 limits.

## Tested without a fault
- rq near the origin and at +2000/+45000 with y~x, y~x+z in ordinary units, ties, weights, factor columns: the loss equals brute
  force (rq1.mjs, c.mjs; two exceptions in 2500 at +2000). Large tied data: new reaches the "fn" loss where old did not. Time up to 1.6 times old's.
- rank limits of data without ties under shift, unit, sign, order: unchanged (946 sets).
- nlsConfint: 8 models, units of x and y 1e-6 to 1e6, weights, levels .9 to .99: about 1190 limits, each refitted with the parameter
  fixed by an independent Levenberg-Marquardt, meet the F target (old: about 230 did not), but R9. NaN limits come with a warning,
  most where the profile stays below the target.
- self-starting models (9), falling, negative, with an offset, in units: never worse than the fit from the true values; no new error.
- nls default algorithm from bad starts: the same outcome in every unit.
- geeglm: score equation, sandwich, alpha by wave pairs, scale recomputed for 4 structures and 3 families, weights, incomplete clusters;
  order of rows and clusters, offset forms, missing and weight-0 rows, unused level, prediction, geeAnova against single fits (also jack, j1s, fij), geeQIC of quasi families.
- vcovHC (HC0-HC4), vcovCL (one- and two-way), svyglm against direct formulas: lm, binomial, poisson, gamma; weights, weight 0,
  x at 0 to 2.46e6, interaction; missing row, aliased column.
- rlm: order, units, origin, weight-0 row against removed, case weights against duplicates, MM and LTS, exact majority (as old).
- glmnet null deviance (weights, offset, unpenalised column), first lambda; cvGlmnet auc, class, deviance, mse, weights, a fold of weight 0, both lambdas.
- mleConfint with parscale and ndeps: the limits of an independent profile (old: 995.3 to 1022.6 for 977.1 to 1041.2).

## Not reached
mle "found a higher likelihood" warning; glmnet limits with penaltyFactor and cvGlmnet multinomial; nlsAnova, rqAnova (read only; also its
refusal without an intercept); rqPredictInterval; nls "plinear" profiles; the numerical derivative at a limit; coefficients of one
name (rlm, rq); getInitial and predictions with missing cells; geeglm with a two-level response given by `levels`, zcor, and fits run to alpha 0.99.
