# htest-3: ROC, diagnostic tests, timeROC

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| F1 | htest/roc.ts:382-393 (formulaData), htest/rocTest.ts:379-396 (pairedCurves) | formula-built curves with missing markers: rocTest/covRoc/powerRocTest pair different subjects, or drop to the unpaired test, silently | confirmed | high |
| F2 | htest/roc.ts (roc, `typeof x === "string"` branch) | `naRm: false` ignored in the formula form | confirmed | medium |
| F3 | htest/smoothRoc.ts:~194 (fitdistr) | poisson/geometric smoothing evaluates a discrete pmf on the continuous grid: AUC depends on `n`, no warning | confirmed | medium |
| F4 | htest/timeROC.ts:933-943 (comparison, adjusted) | a time with NaN AUC that is not last makes `timeROCCompare({adjusted:true})` fail with "'rho' must be in [-1, 1]" | confirmed | medium |
| F5 | htest/rocVar.ts:573 | powerRocTest(curve, {ncases, ncontrols}) silently replaces the given sizes with the curve's | confirmed | low |
| F6 | htest/rocVar.ts:613 | powerRocTest with `sigLevel: null` and no `power` computes power at 0.05 instead of erroring | confirmed | low |
| S1 | htest/rocVar.ts:690-712 (twoCurves) | with two curves, `kappa` changes ncontrols but not ncases; the variance stays at the curves' own ratio | suspected (matches pROC fixture) | medium |

## Confirmed

**F1** (rows: a missing at row 0, b at row 1, both controls)
```
y=[0,0,0,0,0,1,1,1,1,1,1]; a=[NaN,2,3,4,6,3.5,5,7,8,9,6.5]; b=[2,NaN,4,3,5,6,4.5,8,9,7,3]
rocTest(roc("y ~ a",{y,a,b}), roc("y ~ b",{y,a,b}))
  -> "correlated" test, estimate [0.875, 0.85417], Z 0.13443, p 0.89306
rocTest(y,a,b)
  -> estimate [0.83333, 0.80556], Z 0.13363, p 0.89369
```
Expected: the second (rows where both markers exist; the documented pairing). covRoc: 0.002778 vs 0.001852; powerRocTest power 0.0417 vs 0.0384. With a marker missing in `a` only, the formula curves give "DeLong's test for two ROC curves" (unpaired) while the vector curves give the paired test, with no warning.
Cause: the formula form runs modelFrame first, so `rocData.labels` holds only that formula's complete rows. pairedCurves takes equal label arrays as the same rows (here row 1 of `a` is paired with row 0 of `b`), and unequal lengths as unpaired. rocData should keep labels and predictor over the data's original rows.

**F2** `roc("y~p",{y:[0,0,1,1],p:[1,NaN,3,4]},{naRm:false}).auc` -> 1. `roc([0,0,1,1],[1,NaN,3,4],{naRm:false})` -> error "missing values ... with naRm false". Same documented option, so the formula form should error too. Cause: rows are dropped by modelFrame before rocFromResponse looks.

**F3** `r=roc({controls:[1,2,2,3,5,7],cases:[2,4,5,5,8,9,10]})`; `smoothRoc(r,{method:"fitdistr",density:"poisson"}).auc` -> 0.88029 (n=512 default, warnings []); with `n:10` -> 0.80474. At n=10 the grid is the integers 1..10. At n=512 only the points 1 and 10 are integers (511 = 7*73), so the pmf is 0 elsewhere and the curve has 3 distinct sensitivities. dpois documents a warning for non-integer x; none is raised. `geometric` behaves the same way. pROC may produce the same number; the missing warning is the fault.

**F4** 40 subjects, times beyond the data = 20: `timeROCCompare(x,y,{adjusted:true})` with times [3,5,8,20] works (NaN only for 20, others equal to the [3,5,8] result); with times [20,3,5,8] -> error "'rho' must be in [-1, 1]". The result should not depend on the order of the times. Cause: the NaN time's correlations enter pbvnorm for the other times. Fix: restrict `cor` to the finite statistics.

**F5** `powerRocTest(r).power` = 0.59662; `powerRocTest(r,{ncases:200,ncontrols:200})` -> ncases 5, ncontrols 5, power 0.59662 (r = roc(y,p) with 5+5). Expected: the given sizes, or an error/warning. The doc says "its AUC and sizes", so this may be intended, but it is silent. Cause: `...o, auc, ...n` lets `n` override.

**F6** `powerRocTest({auc:0.8,ncases:20,ncontrols:20,sigLevel:null})` -> sigLevel 0.05, power 0.94790. `null` is documented as "compute it"; with power also absent there are two unknowns. Cause: `o.sigLevel ?? 0.05`.

## Suspected

**S1** `powerRocTest(r1,r2,{power:0.9,kappa:1})` -> ncases 116.45; `kappa:4` -> ncases 116.45, ncontrols 465.8. More controls per case should need fewer cases (DeLong per case: var(V10) + var(V01)/kappa). V0/VA are ncases*(v1+v2-2cv) from the curves, whatever kappa is. tests128.test.ts:532 matches R's pKappa to 1e-12, so this is pROC's behaviour; it is not in differences-from-r.md.

## The three swept patterns
None seen in these files (roc direction, timeROC weighting/method, lengths in roc/rocTest/multiclassRoc/timeROC, null as NaN are all checked).

## Coverage
Read completely (code; headers/option types partly skipped): roc.ts, rocVar.ts, rocTest.ts, rocVenkatraman.ts, ciRoc.ts, ciCoords.ts, smoothRoc.ts, multiclassRoc.ts, diagnosticTests.ts, timeROC.ts.
Run: roc, auc, varRoc, covRoc, rocTest (delong, bootstrap, venkatraman), powerRocTest, ciCoords, ciThresholds, smoothRoc (binormal, density, fitdistr), diagnosticTests, timeROC, timeROCConfint, timeROCCompare.
Checked with no fault: 3000 random tied samples in both directions (AUC against pair counting; partial AUC on both axes against piecewise integration; McClish correction; DeLong variance); timeROC marginal AUC with tied times and markers against a direct weighted pair count at 3 times; smoothRoc direction symmetry; identical curves give statistic 0, p 1.
Not run: multiclassRoc, ciAuc, ciSe, ciSp, coords (read only); seSpPPVNPV, timeROCAucCurve/Diff, survivalROC (read only). Not independently verified: Cox/Aalen weights, competing risks, iid variance, Obuchowski formulas against the paper.

Confirmed: high 1, medium 3, low 2.
