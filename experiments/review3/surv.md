# surv - third review of 1.49.2

| id | file:line | finding | status | severity | new? |
|---|---|---|---|---|---|
| S1 | survreg.ts:567-585 (scaleDesign), 502-533 (cholFactor) | survreg/tobit: the unit of a covariate decides whether log(scale) or the covariate itself is dropped as "aliased"; scale, se, logLik (or the slope) wrong, warnings [] | confirmed | high | older (1.49.1 the same) |
| S2 | survival.ts:910-930 | survfit: seRmean stays the Greenwood one when the curve is robust (robust: true, or chosen for non-integer weights); it falls with 1/sqrt(k) when the weights are multiplied by k; half the true se with IPW weights | confirmed | high | older |
| S3 | survreg.ts:~1706 | survregPredict with newX/newdata gives NaN for a fit with an aliased column; the fit's own linearPredictors and survfitCoxph take 0 | confirmed | medium | older |
| S4 | survival.ts (ctype 2 event count) | survfit ctype 2: an event with weight 0 still counts in the number of tied steps, so cumhaz (and surv with stype 2) differ from the data without the row | confirmed | low | older |
| S5 | survreg.ts (vector input) | survreg(time, ..., {cluster}) with NaN in cluster keeps the row as a cluster of its own; the formula form and coxph leave the row out | confirmed | low | older |
| S6 | competingRisks.ts (crr) | crr that does not converge returns converged: false and an empty warnings | confirmed | low | older (t15.mjs) |
| S7 | coxph.ts:990, 1330 | right-censored coxph with `id`: the variance is clustered by id, but coxphResiduals(collapse: true) says the fit has no cluster or id | confirmed | low (wrong error) | older (t15.mjs) |
| S8 | survreg.ts:1846 | survregResiduals deviance with weighted: true multiplies by w, not sqrt(w) (sibling of the coxph change D1610) | confirmed behaviour; whether it is wanted is open | low | older (t15.mjs) |

## Evidence
S1 (t4, t5, t10, t12, t13.mjs). The columns are scaled only when max|x| is outside [1/65536, 65536], but the pivots are compared with 1e-10 x the LARGEST diagonal entry of the whole information, log(scale) included.
 a. n = 60, no censoring, y = 3 + 2e-5*inc + .1e, inc 15000..60000, dist gaussian:
    inc:       scale 0.26623, logLik 19.275, se of the scale row 0, z NaN, iter 1, warnings []
    inc/1000:  scale 0.108609, logLik 48.064, 5 iterations. sqrt(RSS/n) of lm = 0.108609 (the exact ML answer): the second is right; the slope's se is 2.66e-6 instead of 1.086e-6.
    Same for weibull and lognormal; from formulas; tobit(left 4): scale 0.2421 against 0.1062. With strata: scales .536/.226 against .504/.0915.
    First seen at: max x 60000 with sigma 0.2, max x 30000 with sigma 0.1; a calendar year (1990-2019) with sigma 0.011: scale 0.01334 against 0.01096.
 b. the other direction: x in .001-.003, y about 200 (sd 210), n = 80: coefficients [-259.19, NaN]; x*1000 gives 227.287; lm slope 227286.86. The logLik is that of the full model. tobit too ([854.4, NaN]). Also max x 0.005 with sd 100, max x 1e-4 with sd 10.
 D0654 in differences-from-r.md promises independence of a predictor's unit; D1303 describes the pivot rule and says R compares each column with its own sum of squares. Fix idea: compare each pivot with the same column's own diagonal entry, or always scale (and centre) the columns.
S2 (t2, t9, t10.mjs). time 1..8, status 1,0,1,1,0,1,1,0, weights 1.5,.7,2.2,1.1,.9,1.3,2.5,.8 (times k), robust: true:
    k = 1/10/100: stdErr[3] 0.2036 each time, rmean 4.9356, seRmean 0.713 / 0.226 / 0.0713. A robust se cannot depend on k.
    IPW simulation (n = 120, 1500 samples, weights 1/p, rmean 2.9, default options): sd of rmean 0.1672, mean seRmean 0.0860.
    Against the numerical infinitesimal jackknife (which stdErr and stdChaz equal to 1e-10): up to 40 % low with weights 1..3. Without weights near each other. Whether R does the same: not known to me; no entry in differences-from-r.md.
S3 (t10, t14.mjs). survreg("Surv(t,s)~a+b") with b = 2a: coefficients [1.890, -0.167, NaN], linearPredictors[0] 1.9369; survregPredict(newdata = row 0) NaN. Right is 1.9369, the same row. survfit of the coxph fit gives a curve there.
S4 (t13.mjs). times 1,1,1,2,3, status 1,1,1,1,0, weights 1,1,0,1,1, ctype 2: cumhaz .6167, 1.1167; without the weight-0 row .5833 (= 1/4 + 1/3), 1.0833. It is the limit of w -> 0 of the Fleming-Harrington formula, so a choice; a weight of 0 elsewhere (ctype 1) equals leaving the row out.
S5 (t14.mjs). NaN in cluster[4]: n 30, coef -0.16735; cluster 99 there: identical; row removed or the formula form: n 29, -0.17761. null in the same place is an error.
S6 (t13.mjs). one-sided covariate: coefficient 11.43, converged false, warnings []; also with maxiter 0.
S7 (t6.mjs). coxph("Surv(t,s)~age", d, {id: "id"}), then coxphResiduals(type dfbeta, collapse true): "'collapse' is true but the fit has no cluster or id"; with cluster(id) it works.
S8 (t9.mjs). ratio weighted/unweighted is w; the squares then sum to sum(w^2 d^2), not to the weighted deviance.

## Tested without a fault
- coxph (120 random fits; Efron/Breslow; start, strata, weights, units): logLik, score 0, information against a brute-force likelihood; robust var and dfbeta against numerical weight derivatives; residual sums; constant columns with fractional weights; exact = logrank score; split data = unsplit; tt() = data split at every event time, weighted, robust, clustered; tmerge = tt().
- coxZph: global and term chi-square = score test of x*t through tt(), factors, weights, strata, split data.
- survfit: S, H, Greenwood, all 5 confidence intervals, rmean; the new robust se against numerical derivatives for ctype x stype x (right/start-stop/id/id with varying weights): 1e-10. Weights 2 = duplicated rows.
- survfitCoxph: H, se, nRisk against brute force (Efron/Breslow, start, strata, weights), formula form, a missing row.
- survreg (200 fits, 10 distributions, right/left/interval/interval2, weights, offset, strata): logLik, gradient, var, robust and cluster var, predictions and their se, units of y; deviance residuals; lower bound 0.
- clogit against enumeration; survdiff (rho too); concordance with weights, strata, ties (and its se); crr = coxph robust without censoring or without competing events, cov2/tf, predictCrr, cengroup; cuminc against KM and jackknife; Gray's test size; frailty at theta 0, split data, weights = duplicates; rmst2 against survfit and lm.
- Row order, level names, status coding 0/1, 1/2, text, missing value per argument (vector and formula forms).

## Not reached
- crr variance with censoring only against a jackknife (0.082 against 0.096, n = 60, no conclusion drawn); clogit approximate methods; coxph with ties "exact" plus weights or start; survreg dfbeta-type matrix residuals one by one; rmst2 covariate-adjusted fit with censoring; tmerge options other than event/tdc/cumtdc/cumevent; survfit on Cox fits with exact ties; frailty variance (var2, df) against an independent computation; print/format of the results.
- newdata for a fit with `age*strata(sex)` is an error ("object 'strata(sex)' not found"): no curve can be asked at a chosen age; D0834 lists newdata naming the strata variable as unsupported.
