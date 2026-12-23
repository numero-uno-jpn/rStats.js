# htest-5 (mcreg blandAltman blandAltmanMore iccPsych agreement effectSize grubbs fitDensity)

| id | file:line (lib/src/htest/) | summary | status | severity |
|---|---|---|---|---|
| F1 | iccPsych.ts, remlCrossed (start [1,1] + Newton polish) | ICC() with missing ratings returns a non-optimal REML fit (rater variance stuck at 0) | confirmed | high |
| F2 | blandAltmanMore.ts, blandAltmanRepeated (`groups.set` by label) | a missing subject label (NaN/null/undefined) is a subject of its own | confirmed | medium |
| F3 | fitDensity.ts, fit() and the logistic/cauchy/weibull cases | smoothRoc fitdistr depends on units/offset (optimiser does not converge, no warning) | confirmed | medium |
| F4 | blandAltmanMore.ts, the method "zou" branch of "varying" | negative between-subject variance: no warning, components do not add to sd^2, "agrees with anova when balanced" is false | confirmed | low |
| F5 | blandAltmanMore.ts, blandAltmanRegression (`means.every(v === means[0])`) | means equal except for rounding give slope 7e15, no error | confirmed | low |
| F6 | mcreg.ts, jackknife() | a leave-one-out fit that is undefined gives se and CI NaN with no warning | confirmed | low |
| S1 | mcreg.ts, cusumOf | points exactly on the line are counted above/below by rounding residue; maxCusum changes with units | suspected | low |

## F1 (high)
    ICC([[11,12,13],[21,22,23],[31,32,33],[41,NaN,43],[51,52,53],[61,62,64]])
Returned variances: subject 352.94, rater 0, residual 1.333; ICC2 = ICC3 = 0.99624; no warning.
Expected: REML optimum subject ~353.27, rater ~1.168, residual ~0.0611 (dense-matrix restricted likelihood written independently: -2logL 61.29 against 85.89 at the returned point). The raters obviously differ by 1 and 2.
Also (i2.mjs) 10x3, subject means 10..100, noise 0.1, one missing: rater 0, residual 1.083; criterion 155.2, while even the fit of the complete rows gives 84.3. Frequency (i3.mjs, 10x3, one missing, rater offsets 0,1,2): rater = 0 in 100/300 for subject sd 10, error 1; 2/300 for sd 2; 0/300 for sd 1 and 3 (error .5). So the higher the reliability, the likelier.
Cause: once nlminb puts theta_r (or theta_s) on 0, the polish cannot free it: the criterion depends on theta^2, so the gradient at 0 is ~0, and `fm = NaN` at t=0 makes H[d][d] NaN, which `Number.isFinite(H[d][d])` excludes from `free`. One start, scale [1,1] while optimal theta_s is 10-1000. The docstring claims 1e-9 relative. With exactly additive data and one missing cell the result is also wrong (rater 123.8 instead of 1).

## F2 (medium)
    x=[5.2,5.6,5.1,7.9,8.4,6.1]; y=[5,5.9,5.4,7.2,7.8,6.3]
    blandAltmanRepeated(x,y,[1,1,2,2,NaN,NaN])   // also null, undefined
-> subjects 3, n 6, sd 0.5612, dataUsage dropped [].
Expected: the two pairs without a subject are dropped (subjects 2, sd 0.5590, listed in dataUsage) or an error; documented: "Values with a missing measurement are dropped", and R's aov drops rows with a missing factor. Cause: only x and y are tested for NaN; the label goes into a Map as a level (trueValue "constant" too).

## F3 (medium)
60 values near 10-12 (f1.mjs-f3.mjs), smoothRoc(roc(lab, v*k), {method:"fitdistr", density}).auc
- logistic: k=1: 0.754177; 1e-6: 0.794678; 1e-3: 0.754851; 1e3: 0.754776; 1e6: 0.786765
- cauchy: k=1: 0.800383; 1e-6: 0.802292; 1e-3: 0.794054; 1e6: 0.803461
- weibull, v+offset: offset 1000: 0.74463 (own MLE 0.73284); offset 1e4: 0.72003 (0.73268)
Expected: AUC invariant to units (scale family); own MLEs agree with the library at k=1 (0.754177, 0.800383, 0.748521). Cause: BFGS on the raw location (and weibull log shape/log scale, badly conditioned for large shape) with unit parscale; optim's convergence code is ignored.

## F4 (low)
    s=[1,1,2,2,3,3,4,4]; x=[5,9,9,5,6,8,8,6]; y=[5,5,5.2,5,5,5.1,5,5]
    blandAltmanRepeated(x,y,s,{method})
anova: sd 2.1809, warning "between-subject variance ... negative". zou: sd 1.5429, components {between 0, within 4.756} (sum 4.756, sd^2 = 2.38), no warning.
Docstring: the two agree when every subject has the same number of pairs; here it is balanced. Cause: `Math.max(0, varD - (1-f)*msw)` in components only; sd = sqrt(varD + f*msw) unclipped.

## F5 (low)
    blandAltmanRegression([0.1,0.2,0.3,0.4],[0.7,0.6,0.5,0.4])
means [0.39999999999999997,0.4,0.4,0.4] -> bias slope 7205759403792793, no warning. Expected: the documented error "means that are all equal". Cause: exact equality test (u/2+v/2 differs by an ulp).

## F6 (low)
    mcreg([1,2,3,4,10],[1,1,1,1,2],{methodReg:"Deming",methodCi:"jackknife"})
-> slope se NaN, confInt [NaN,NaN], warnings []. Leaving out point 5 gives constant y; no word of it (LinReg with x,y swapped likewise).

## S1 (suspected, low)
x=[5.6,2,7.7,5.9,1,1.7,4.3,3.1,10.3], y=[5.7,3.1,8.5,7,1.1,2.8,4.4,4.9,11.4]: line y = 1.1 + 0.9999999999999999 x, four points on it (residuals 0..2e-15). cusum {4,4,max 1}; data*3: {3,4,2.598}. Docs say "0 on it". D0504 describes this rounding for slopes of exactly 1 against mcr, so it may be judged known.

## Coverage
Read in full: all eight files (mcreg.ts apart from nothing; agreement.ts, effectSize.ts, grubbs.ts with doc comments stripped), and smoothRoc.ts (caller of fitDensity).
Run: mcreg (8 methods, unit changes; Deming and PaBa by hand), blandAltman, blandAltmanRegression, blandAltmanRepeated, ICC, kappa2, kappamFleiss, icc, cronbachAlpha, partialR, cohensD, hedgesG, etaSquared, omegaSquared, epsilonSquared (weighted lm), grubbsTest, pgrubbs, qgrubbs, smoothRoc.
No fault found: agreement.ts, grubbs.ts, effectSize.ts, blandAltman.ts.
Not covered: effect sizes for aovEz / error strata and Anova type III (read only); mcreg bootstrap/nested/BCa/tBoot values (read only); blandAltmanRepeated MOVER intervals against the paper.

Confirmed: high 1, medium 2, low 3.
