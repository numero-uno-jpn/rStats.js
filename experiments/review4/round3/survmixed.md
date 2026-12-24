# survmixed: review of round 3 (part "mixed models and survival")

Run each script with `fnm exec --using=v24.19.0 -- node survmixed/<file>` from r20/.

| id | file:line | finding | status | severity | origin |
|---|---|---|---|---|---|
| S1 | lmer.ts minimiseCriterionScaled, the `others` branch of the catch (diff l.472-483) | `(0 + x \| g)` with x near 1000 (a year), criterion falls without bound: old stops with the right error, now a "fit" with sigma 7e-10 and standard errors of nothing, no message | confirmed | medium | new in 1.49.2 (mid wrong too) |
| S2 | mixedConfint.ts minimiseProfile / glmerCoordinates | confintGlmer, `(x \| g)` with a singular fit (correlation -1): upper limit 1.213, right 1.381, old 1.306; no warning. Fits with both variances 0: 9 of 150 limits too narrow, same in old | confirmed | high | first case worse than old (mid as new); second older |
| S3 | mixedConfint.ts confintLmer (starts of minimiseProfile) | the fit is now the global optimum, the profile is not: with two minima in theta at a fixed slope the limit is too narrow (-0.064, right -0.110), no warning | confirmed | medium | incomplete (old same) |
| S4 | mixedConfint.ts minimiseProfile (diff l.789-799) | confintLmer `(x \| g)`, n = 40: upper limit still NaN "NAs detected in profiling" (right 0.990), after 97 s (old 50 s) | confirmed | medium | incomplete |
| S5 | mixedGlobal.ts:1035-1036 (`best.t < last`), lmer.ts `below()` | "global optimum, checked over all theta" is not so where the criterion falls without bound: a local minimum is returned without a message, or the error comes, by the unit of x | confirmed | low | incomplete (old same) |
| S6 | mixedGlobal.ts lowerSubmodelStarts | several terms: the higher minimum still returned, 1 of 662 at n 20-50, 4 of about 750 at n 8-22; found with `start` | confirmed | low-medium | incomplete (old same) |
| S8 | lmer.ts (error branch after the minimisation; `first`/`below`) | false error "the criterion decreases without bound" on data with a proper maximum that old finds | confirmed | medium | new in 1.49.2 (mid wrong too) |
| S7 | lmer.ts, extra starts | time: slopes and crossed terms 4 to 5.5 times old | confirmed | low | new |

## Evidence

**S1** `f6.mjs`: y = [-1.04,2.56,0,0.14,0.70,-1.82,-0.89,-0.05], x = [995,1001,1002,1000,994,999,1003,1004],
g = 0,1,2,3,4,5,6,0; `lmer("y~x+(0+x|g)", d, {REML:false})`. new and mid: theta 1.84e6, logLik 7.827, sigma 6.8e-10,
SE of x 0.00047, no message. old: "the criterion decreases without bound"; new says the same for x - 990.
Why the error is right: only group 0 has two rows, so there is one within-group contrast, and x fits it exactly: as theta grows the residual
sum of squares goes to 0. My criterion (whitened within the groups, no cross-products): logLik -1.99, 2.61, 7.22 at theta
1e2, 1e4, 1e6: +2.3 per decade, no maximum. theta 1.84e6 is where rounding stops the search. Frequency (`u2.mjs`, 150 fits
each, one more row than groups): x near 0, 5 or 30: 0; near 100: 2 fits; near 1000: 48 (33 "without bound" and 15 "did not converge" in old).
Cause as I read it: the first minimisation throws, lowerScalarTheta gives a theta far out, the restart ends where rounding makes f(8 theta)
rise by more than PLATEAU_RISE, and is kept.

**S2** `f4.mjs` (60 rows, 10 groups, binomial, `y~x+(x|g)`, theta [0.670,-0.064,0]): confintGlmer(parm "(Intercept)") upper: new and
mid 1.2128, old 1.3062, no warnings. The profile deviance at v is that of the library's own fit of `y~0+x+(x|g)` with
offset v (this IS the definition): 3.080 at 1.2128, 3.475 at 1.30, 3.8415 at 1.3808. So 1.3808 is the limit; 1.2128 has 92 % coverage.
Both variances 0 at the estimate (`t10.mjs 3 glmer`, `t10.mjs 4 glmer`): e.g. upper 1.5771 with profile deviance 2.78 for 3.84,
new = mid = old. 11 of 150 limits below 3.80 in seeds 2 to 4; one of them (seed 4, #28: 3.779) is NaN in old and mid, so an improvement.

**S3** `f3.mjs` (19 rows, 7 groups, `y~x+(1|g)`): lower limit of x new = old = -0.06406. With the slope fixed at b,
`lmer("z~1+(1|g)")`, z = y - b x, ML, deviance less that of the fit: 2.807 at -0.0641, 3.719 at -0.105, 3.838 at -0.110,
4.081 at -0.12. The limit (3.8415) is -0.110. The profile stays at theta = 0 (the ML estimate); the lower minimum is at theta 1.27.
Random search (`t5.mjs`, small data with outliers): 3 of about 830 limits (156 fits), errors 0.003 to 0.044.

**S4** `f5.mjs`, `f5r.mjs`, `f5o.mjs` (40 rows, 8 groups, theta [0.002,0.159,0]): parm "(Intercept)": new [0.35398, NaN], 97 s; old [0.35740, NaN], 50 s.
Bisection on the ML deviance of `y~0+x+(x|g)` with offset v, minimum over 4 starts: 0.35398 and 0.99011. (new's lower limit is right, old's was not.)

**S5** `f6.mjs`, `u1.mjs`: weights, 9 rows, 8 groups, `y~x+(1|g)`, ML: new gives theta 1.898, logLik -29.068, no message; the log
likelihood is -26.79 at theta 1e5 and -24.49 at 1e6 and rises for ever (exact fit of the one pair by x). y = [1,3,2,5,4,2.5,6], x = [2,3,5,7,8,9,4],
g = a,b,c,d,e,f,a, `(0+x|g)`: error "without bound" with x or 1e4 x, a fit with theta 0 (logLik -13.08) with 1e-4 x. The local minimum is a usable estimate; the claim and
the dependence on the unit are the fault. below() looks at theta 1e4 and 1e8 in the units of the data, and lowerScalarTheta says nothing of a lower value at its last point.

**S6** `f6.mjs` (30 rows, `y~x+(1|g)+(1|g:h)`, ML): logLik -84.1424, slope -0.652 (SE 0.106); with start [1.77,1.53] -84.0907, slope -0.458
(SE 0.087), a higher likelihood of the same model. new = mid = old. repairs.md claims proof only for one scalar effect. Others: `t3.mjs 1` #266, #486, #623, #822 (dense likelihood, Nelder-Mead from 14 starts).
`t3.mjs 1` #761 and #190 are above old only because old ran to theta of some hundreds on a plateau (the criterion still falls beyond): no fault.

**S8** `f8.mjs`: y = [46.98,0.582,1.279,-2.90,-3.60,-0.88,1.36], x0 = [34.66,1.436,0.170,1.036,-0.703,-0.202,-0.054], x1 = [-1.41,-1.235,0.0378,1.165,-1.188,0.988,2.04],
g = g0,g1,g2,g3,g4,g2,g4, weights [30,2,.1,1,1,.1,1], `lmer("y~x0+x1+(0+x0|g)", REML)`: new and mid the error; old theta 6.2475, sigma 0.466, logLik -15.00983. My criterion:
-16.05199 at theta 0, -15.00983 at 6.24, -15.07029 at 10, -15.31949 at 100 and level at -15.32495 from 1e4 to 1e6: a proper maximum, the residual variance does not go to 0 in it and nothing falls without bound.
Random small data (`w2.mjs` seeds 1 and 2, 16241 models, half weighted): 3 such false errors, all weighted, n 7 to 9 (old right each time); 14 more where old "fitted" a plateau or an unbounded criterion (new's error is defensible).
As I read it (not traced): the first minimisation now throws, and the test for the message compares the START (theta 1) with theta 1e4 and 1e8, which are lower than the start but higher than the minimum.

**S7** `time.mjs` (ms, old / mid / new; one machine that runs other things). lmer 300 fits of 30 rows: (1|g) 167/162/173; (0+x|g) 240/425/432; (x|g) 791/3772/3450;
(1|g)+(1|h) 474/1193/1185; (x+x2|g) 2511/12416/13757. n 1000: (1|g) 7/7/9; (x|g) 13/97/96; crossed 17/89/90; (x+x2|g) 95/450/445. n 10000, 200 groups:
(1|g) 87/82/81; (x|g) 665/3703/3603; crossed 319/1228/1277; (x+x2|g) 2288/8689/7563. glmer (`tg.mjs`) 100 x 30: 517-602 / 728 / 656-719; 1000 and 10000 the same.
survfitCoxph 300 x 30: 64-92/121/64-78; 1000 5-12/11/5; 10000 68-95/78/85-142.

## Tested without a fault
- mixedGlobal.ts, one scalar effect. The argument holds: A = sum log(1+t e) concave and increasing, B convex and decreasing (log of a sum of
  log-convex functions), so chord of A + tangents of B is a lower bound; rounding of the cross-products only costs time, since a new
  start is kept only if the full criterion is lower. `t1.mjs` seeds 1 and 2: 5430 random models (ML, REML, weights, offsets, x at 10 and 1000, units 1e-4 to 1e4, y + 1e6,
  confounded and nearly collinear covariates, 2 to 8 groups) against my criterion on 260 values of theta over 10 decades: no finite minimum missed (old misses 116, mid 42).
  When the search is given up (600 evaluations) nothing is reported to the user; I did not meet such a case.
- lmer on ordinary data (`t4.mjs`, 2849 models of 8 formulas, half REML, 30 % weighted): estimates, SE, Satterthwaite df and fitted equal old's to 1e-5, one better likelihood;
  the same after x + 10..1e6, x * 1e4, x * 1e-5, rows reversed, y * 1e5. Exception: x + I(x^2) at 45000 with sd 1: x^2 is dropped (tolerance 1e-7), with the message "rank deficient"; old the same.
- X on the orthogonal basis (`t6.mjs`): SE, logLik, df, Kenward-Roger, anova, predictions at x + 1e4 to 1e6 (weights too); emmeans' SE off by 1e-5 to 8e-5 at 1e6 (old 1.6e-2 or an error).
- ranova, lmerStep, bootMerLmer, simulateLmer refit to the global optimum (few two-minima data: 3).
- survfitCoxph, wide branch (`s1.mjs`, `s2.mjs`): 200,000 curves against my own sums in logs, range of the linear predictor 1 to 1600, strata, start, weights, efron and
  breslow, log, plain, log-log: no difference above 1e-7 where the information is not lost to rounding; continuous at 300. Ordinary data, exact too: old's values to rounding (4788 fits).
- coxph, coxZph (km, identity), survfit by formula, emmeans: origin 100 to 45000 and units (`t8.mjs cox`, 5586 models): only separated data (warned) differ.
- coxme (`t8b.mjs`, 6348 models): the same at every origin to 5e-4 of a linear predictor near 0; one separated data set differs.
- glmer (`t8b.mjs glmer`, 593 data sets): theta, z, anova F, predictions with SE, emmeans at + 100, 1000, 2000 as at 0. confintGlmer (`t9.mjs`, 63 fits): far = near for slopes and their sd; new right where old's limit was too narrow (#20 of seed 1: 2.214 for 1.967, the same at x + 300).
- Blank cells ("", null, NaN, undefined) in newdata: survfit, survregPredict, lmerPredict, predictCrr; Set.forEach for coxZph and survfit.

- Error of old and new alike: weights and x + 1e7 (sd 1): "did not converge" in 7 to 15 % of 150 fits (`w1.mjs`); at 3e6 none. At 1e7 x is at the tolerance of the rank test (dropped with a message in many fits).

## Not reached
frailty() terms of coxph; warning of coxph for separated data far from 0 (only the count of warnings); confintLmer far from 0 against a reference; bootstraps of glmer; slopes with crossed terms far from 0; lmer with 1000 groups against my criterion
(only its time, 3000 groups); wilcoxTest's Map.forEach; survPlotData, survTableData; coxZph's new error was read, not provoked; confintLmer and confintGlmer against the profile by refits only on some 40 and 80 fits.
