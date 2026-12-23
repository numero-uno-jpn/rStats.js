# Review of the ROC, diagnostic-test and time-dependent ROC part of lib/src/htest/

All scripts: /private/tmp/claude-501/s/026722924481/scratchpad/again/htest-3/ (a.mjs to h.mjs).

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F1 | rocTest.ts:386, roc.ts:449-455 | formula-form curves with missing predictors are paired across different subjects (or treated as unpaired) | confirmed | high |
| F2 | rocVar.ts:208-209 | Obuchowski partial-AUC variance/covariance integrates the mirrored FPR region | confirmed | high |
| F3 | rocVar.ts:335-337 | Obuchowski covariance changes sign when one marker has the opposite direction | confirmed | high |
| F4 | rocVar.ts:127-154 | binormalFit returns A/B and 1/B, not Obuchowski-McClish's A and B (the code says it copies pROC) | confirmed | medium |
| F5 | rocVar.ts:699-711 | powerRocTest of two curves: kappa does not enter the sample-size calculation | confirmed | medium |
| F6 | rocVar.ts:573-574, 680-712 | powerRocTest with curve(s) silently ignores ncases, ncontrols, auc | confirmed | medium |
| F7 | roc.ts:709 | auc(smoothRoc(r), {partialAuc}) throws a TypeError | confirmed | low |
| F8 | timeROC.ts:876 | timeROCConfint drops dataUsage without competing risks | confirmed | low |
| F9 | rocVar.ts:613 | powerRocTest with sigLevel null and no power computes power at 0.05 instead of an error | confirmed | low |

## F1
    y=[0,0,0,0,1,1,1,1]; a=[NaN,2,3,5,4,6,7,8]; b=[2,NaN,5,4,3,7,6,8]
    rocTest(roc("y ~ a",{y,a}), roc("y ~ b",{y,b})).estimate   // [0.9167, 0.8333]
    rocTest(roc(y,a), roc(y,b)).estimate                        // [0.875, 0.75]  (correct: common rows)
12-row case (a.mjs): formula curves give estimate 0.9333 and CI +-0.2035; the vector and response forms 0.9167 and +-0.2565; covRoc 0.00078 vs 0.00093.
With NaN in only one predictor, formula curves give an unpaired D test (p 0.914); vectors give the paired Z test (p 1).
Cause: the formula path drops missing rows before rocFromResponse, so `labels` and `kept` index the filtered rows. Equal filtered labels look like "same rows"; unequal ones look like different responses. covRoc and powerRocTest share pairedCurves. roc.ts maps the rows back for dataUsage but not in rocData.

## F2
    r = roc([0,0,0,0,0,0,1,1,1,1,1,1], [1,2,3,5,7,9,4,6,8,10,11,12])
    varRoc(r,{method:"obuchowski",partialAuc:[1,0.8]}).value  // 5.0e-5  (pAUC 0.106)
    varRoc(r,{method:"obuchowski",partialAuc:[0.2,0]}).value  // 3.1e-3  (pAUC 0.2)
Simulated binormal, 3000+3000, equal SDs, mean shift 1.5 (b.mjs):
    specificity [1,0.8]: obuchowski 5.0e-9, bootstrap 5.55e-6
    specificity [0.2,0]: obuchowski 8.8e-6, bootstrap 3.3e-8
Each Obuchowski value belongs to the other region. Specificity [1,0.8] is FPR [0,0.2], i.e. t1=1-hi, t2=1-lo in binormalFg. fgOf passes spec.lo and spec.hi (0.8, 1) as FPR limits. powerRocTest(parameters) uses FPR11/FPR12 as true FPRs, so the two forms disagree. The comment cites pROC behaviour ("experiment 11"); I found no entry in differences-from-r.md. Affects varRoc, covRoc and powerRocTest. Note that F4's swapped parametrisation also has to be fixed here; changing only the limits is not enough.

## F3
h.mjs: two markers a and b on 40 observations (25 controls), A=roc(y,a), B=roc(y,b), Am=roc(y,-a). Am is the same curve as A (direction ">").
    covRoc(B,A).value  = covRoc(B,Am).value  = 0.004555          (DeLong: correct)
    covRoc(B,A,{method:"obuchowski"}).value    //  0.004308
    covRoc(B,Am,{method:"obuchowski"}).value   // -0.003456
    powerRocTest(B,A | Am,{method:"obuchowski"}).power   // 0.656 | 0.239
Negating a marker whose direction flips with it cannot change the result. binormalFit is unchanged, but cor() is taken on the raw predictors, so rn and ra flip sign. They need negating when the two directions differ.

## F4
Under the binormal model sp(c)=Phi((c-mu0)/s0), se(c)=Phi((mu1-c)/s1), so qnorm(sp) = (mu1-mu0)/s0 - (s1/s0) qnorm(se). The fit therefore returns A=(mu1-mu0)/s0 and B=s1/s0. McClish's are A=(mu1-mu0)/s1 and B=s0/s1. The full area is invariant, but equation 4 (which omits the covariance term) is not.
    4000+4000, case SD 3, shift 3: varRoc obuchowski 3.53e-5; equation 4 with the true A,B 2.36e-5
    case SD 0.33, shift 1:         2.32e-5; 3.53e-5
    equal SDs:                     2.42e-5; 2.38e-5
A decision is needed: this reproduces pROC by intention, against the paper the doc comment cites.

## F5
    powerRocTest(r1,r2,{power:0.8,kappa:0.2 | 1.67 | 10}).ncases  // 18.628 every time; only ncontrols changes
More controls per case must lower the cases needed. The parameter form gives 198, 142 and 128 for kappa 0.2, 1 and 10. V0 and VA use the variances at the curves' own ratio.

## F6
    powerRocTest(r1,r2,{ncases:500,ncontrols:500}).power  // 0.667, the same as without them
    powerRocTest(r1,{ncases:500}).ncases                  // 15 (the curve's)
    powerRocTest(r1,{auc:0.6}).auc                        // 0.675 (the curve's)
Accepted options are ignored with no warning.

## F7
    auc(smoothRoc(r), {partialAuc:[1,0.8]})  // TypeError: Cannot read properties of undefined (reading 'length')
`curve.controls.length` is read even without `correct`. The argument is typed RocResult, so TypeScript rejects this call; JavaScript users get the crash. pROC allows it.

## F8
A single-event fit with one NaN marker: timeROCAucCurve(fit).dataUsage reports 59 of 60; timeROCConfint(fit).dataUsage is undefined. The competing-risks branch has it.

## F9
    powerRocTest({auc:0.75,ncases:30,ncontrols:40,sigLevel:null})  // sigLevel 0.05, power 0.967
The documentation says exactly one quantity is computed; here two are missing.

## Open (not counted)
- Venkatraman's test of a against -a (identical curves, opposite directions) gives E=990. The library warns, and the code documents pROC's ranks.
- Venkatraman ties are broken by row order (rank "first"), so E may depend on row order. Not tested.

## Coverage
Read completely: roc.ts, rocVar.ts, rocTest.ts, rocVenkatraman.ts, ciRoc.ts, ciCoords.ts, smoothRoc.ts, multiclassRoc.ts, diagnosticTests.ts, timeROC.ts.
Run: roc, auc, coords, varRoc, covRoc, powerRocTest, rocTest (delong, bootstrap, specificity, venkatraman), ciAuc, ciSe, ciSp, ciThresholds, ciCoords, smoothRoc (3 methods), multiclassRoc, diagnosticTests, timeROC (3 weightings), seSpPPVNPV, timeROCConfint, timeROCAucCurve, timeROCAucDiff, survivalROC.
timeROCCompare (with adjusted) was run for a smoke check only; its p-values were not recomputed independently. Cox and Aalen weights were checked by invariance only. fittedDensity, density and survfitCoxph were not opened.

Confirmed: high 3, medium 3, low 3.
