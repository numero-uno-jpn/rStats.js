# Part "robust" (glm, gee, rq, rlm, nls, mle, splines ...), rStats.js 1.49.2

| id | file:line | one line | status | severity | since |
|---|---|---|---|---|---|
| R1 | nls.ts:1118,1187,1210 | nlsConfint (profile, the default) is wrong for a response of small units (mol/L: y about 1e-6): absolute tolerances | confirmed | high | older |
| R2 | rq.ts:1491 | rqAnova always leaves the first column out of the test, also without an intercept: result depends on the order of the terms | confirmed | medium-high | older |
| R3 | rq.ts:1182-1210, 1269 | rqSummary's default (rank) stops with "no feasible restricted basis" on most tied (Likert) data | confirmed | medium (wrong error) | older, 1.49.2's fix incomplete |
| R4 | glm.ts:1596-1615 | glmPredict(newdata) of a fit whose offset was an array takes offset 0, silently | confirmed | medium | older; siblings geePredict and glmnetPredict stop |
| R5 | rlm.ts effectiveResiduals | rlm wtMethod "inv" (default): rows of weight 0 count as residuals of 0, so scale and SE shrink | confirmed | medium | older; R probably the same (not checked) |
| R6 | gee.ts:1104 | geeAnova of a jack/j1s/fij fit: all rows but the last use the sandwich covariance | confirmed | low-medium | older |
| R7 | selfStart.ts:373, nls.ts:270 | getInitial of a falling SSweibull can return a local minimum without a warning (SSE 1.85, nls on the same data 0.625); nls itself often fails there | confirmed | low-medium | older |
| R8 | glm.ts:599 | no separation warning for cloglog when a group is all 1 | confirmed | low-medium | older |
| R9 | nls.ts:1188 | nlsConfint is NaN (with a warning) when a parameter is about 1e-10 (K in M) | confirmed | low | older |
| R10 | splines.ts:53 | predictSpline deriv >= ord of a periodicSpline of ord 2 or 3 gives the (ord-1)-th derivative, not 0 | confirmed | low | older |
| R11 | nls.ts:289, 317 | self-starting fits of negative curves (SSlogis, SSasympOff, SSbiexp with negative asymptote) stop with an error | confirmed | low (error) | older |
| R12 | rq.ts "fn" | "normal equations are not positive definite" still on rare small tied data | confirmed | low (error) | older, fix incomplete |

No input was found that 1.49.1 had right and 1.49.2 has wrong.

## Evidence
**R1.** t=[0,1,2,3,4,6,8,10,12,15], c=[4.9,4.1,3.2,2.75,2.2,1.4,1.05,.6,.45,.2]; `nlsConfint(nls("c~a*exp(-b*t)", {t, c: c*k}, {start:{a:5k,b:.2}}))`, limits of b:
k=1: 0.193669, 0.211978; k=1e-6: 0.189754, 0.215554 (width 41% too large); k=1e-7: a's limits are wrong too. No warnings. b does not depend on the unit of c, so the limits must be equal; refitting `a` with b fixed at the upper limit gives (RSS(b)-RSS)/s^2 = 5.317655 for k=1 (= qf(.95,1,8)), 10.03 for k=1e-6. Puromycin with rate x 1e-7: K 0.0373-0.0910 against 0.0469-0.0862; already off in the 3rd digit at 1e-6. Cause: `|f| <= 2e-11*max(1,target)`, `gradientNorm <= 1e-11*(sqrt(RSS)+1)`, and the verification `2e-8*max(1,target)` hides it; all three need target / sqrt(RSS) without the 1. 1.49.1 is the same. (t12.mjs, t16.mjs)

**R2.** n=80, tau [.25,.75]: `y~0+one+x` F=0.00196 p=0.965, `y~0+x+one` (the same model) F=13.08 p=0.00040; `y~0+x` RangeError "Wald anova has no slope restrictions"; `y~0+g` F=15.26 p=.00014 against `y~g` F=.0085 p=.93. The order of the columns cannot change the hypothesis "equal slopes". R's anova.rq may assume an intercept too (unknown). Not in differences-from-r.md. (t7.mjs)

**R3.** tau .5, n 20/50/100: Likert y ~ Likert x 68 of 75 fail; Likert y ~ continuous 37 of 75; y rounded to 0.1 ~ two groups 12 of 75. Example: tau .75, y=[4,5,4,1,1,1,2,6,3,2,0,2], x1=[0,3,1,3,2,2,4,1,2,0,2,0], x2=[0,1,1,0,0,1,1,1,0,0,0,0]. The rank-inversion interval exists for these data (T(b) is defined whatever the ties). (t4, t5.mjs)

**R4.** poisson, `offset: log(t)`; `glmPredict(fit,{newdata:{x},type:"response"}).fit` = 1.9996, 2.2241, 1.0943, fittedValues of the same rows 9.998, 4.448, 3.283. The option's comment says "Default 0". R evaluates the call's offset.

**R5.** x=1..10, y=[2.1,3.9,6.3,7.8,10.4,11.9,14.6,15.7,18.2,25], w=1: slope 2.0593, s 0.4118, SE 0.0541. With 6 more rows of weight 0 (x 3,5,7,8,2,4; y 50,0,1,2,3,4): slope 2.0463, s 0.2114, SE 0.0340. An infinite variance carries no information, so nothing may change; wtMethod "case" gives the first result exactly, as lm and glm do. (t16.mjs)

**R6.** `y~x+z` std.err "jack": row x X2=3.695 p=.0546 = the san.se value of `y~x`; its jackknife value is 4.252 p=.0392; row z 3.724 is the jackknife's. What geepack does is unknown. (t9.mjs)

**R7.** data in gi.txt (30 rows, Asym 9.4, Drop -8.5, lrc -2.44, pwr 1.88, noise .15): getInitial {17.08, 8.34, 1.944, -1.963} SSE 1.852; nls {9.39, -8.42, -2.411, 1.850} SSE 0.6253. getInitial is documented as the least-squares estimates. 19 of 25 falling data sets: nls "step factor reduced below minFactor". (t13.mjs)

**R8.** y=[1x8,0,1,0,1,1,0,1,0], g=b x8, a x8, binomial cloglog: coefficient 3.356, SE 233, warnings []; logit, probit, cauchit, and cloglog with a group all 0, warn. D0104 promises it.

**R9.** Puromycin with conc x 1e-9: limits NaN, "profile confidence limit could not be found"; conc x 1e-6 is right. (t12.mjs)

**R10.** x=[0,1,2.5,3,4.2], y=[1,3,2,5,4], period 6, ord 3, deriv 3 at .5, 2: -11.667, 4.222 (= deriv 2); a quadratic's third derivative is 0, and predictSpline(polySpline(p)) gives 0. bsplineAll loops from k=2 whatever deriv - ord. (t16.mjs)

**R11.** SSlogis(x,-10,5,1.2)+noise .1: "step factor reduced below minFactor"; with start {-10,5,1} it converges to -10.013, 5.007, 1.197. (t18.mjs)

**R12.** x=[0,1,2,0,0,2,1,0,2], z=[1,1,2,2,2,1,1,1,1], y=[1,2,1,2,0,0,0,1,0], tau .25, method "fn": RangeError; "br" gives 2, -0.5, -1. 1 of 3000 data sets. (t17, t18.mjs)

## Read and tested without a fault
All 15 files read completely, and all hunks of the diff.
- glm: 15 family/link pairs (score, information, weights = duplicates, offset, missing rows, predict with SE, anova Chisq/Rao/F/Cp, residuals, hat); glmConfint (own refits; Gamma uses the chi-square cut-off with the estimated dispersion); glmNb (likelihood maximum, theta, duplicates, offset).
- gee: an independent implementation agrees to 1e-11 (3 families, 3 structures, waves, weights, offset); permutation, QIC, anova, formulas, ar1, fixed, userdefined.
- rq: br and fn against the brute-force minimum (900 sets), equivariance, nid/ker/boot, coverage, rank limits on continuous data.
- svyglm (coefficients, sandwich); simulateGlm (moments: gaussian with weights, poisson, binomial); rlm (score, covariance, units, case weights = duplicates, 3 psi, MAD and proposal 2; MM and LTS starts equal 1.49.1).
- nls (9 self-starting models, covariance, weights, missing and weight-0 rows, port with an active bound, plinear, profile limits at ordinary units); SSfol by the fit only.
- mle (normal closed form, profile limits, parscale, fixed).
- splines (natural = splinefun, both forms, periodic, polySpline, backSpline, bs/ns, predictBasis).

## Not reached
nlsAnova, simulateLm and negative binomial/inverse gaussian simulation, thetaMd/thetaMm/thetaMl, glmNbAnova, mle "spline" limits and bounds, rlm MM/S against an independent reference, svyglm with aliased columns: read only, not run against a reference. geeglm "fij" with unstructured stops with "singular working information matrix" on one 25-cluster example (not investigated).
