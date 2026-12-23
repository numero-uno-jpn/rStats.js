# htest3 (ROC curves and diagnostic tests), third reading of 1.49.2

| id | file:line | fault | status | severity | since |
|---|---|---|---|---|---|
| 1 | rocVenkatraman.ts:12 (`ranksFirst`), 71-72, 183-184 | Venkatraman's tests rank tied values by row order: E and p depend on the order of the rows; with the controls first the false positive rate is far above the level | confirmed | high | older (R's rule according to the code's comments) |
| 2 | ciRoc.ts:95 (`TENTHS`) | the default specificities/sensitivities 0.3, 0.6, 0.7 of `ciSe`/`ciSp` are 0.30000000000000004, ..., which miss the curve's points at 0.3, 0.6, 0.7 and give the bottom of the vertical step, not the top | confirmed | high (number of controls or cases a multiple of 10) | older |
| 3 | rocVar.ts:749 | `kappa` still has no effect on the number of cases for two UNPAIRED curves (sibling of the 1.49.2 fix; `pairs !== undefined`) | confirmed | medium (only the warning "unpaired") | the fix is new, the fault older |
| 4 | rocVar.ts:604 | `powerRocTest(curve, { power, kappa: undefined })` takes kappa 1, not the curve's ratio | confirmed | medium | older |
| 5 | rocVar.ts:595-605 | `powerRocTest(curve, { partialAuc })` gives the power of the full AUC without a word | confirmed | low | older (the comment says so of pROC) |
| 6 | rocVar.ts:735-740 | two curves: `power`, `sigLevel`, `kappa` not checked (kappa -1 gives ncontrols -1614; power 90, sigLevel 5 give NaN) | confirmed | low | older |
| 7 | smoothRoc.ts binormal branch | interior points at one sensitivity or one specificity (2 controls, or 2 cases): NaN curve without a warning, once with an auc of 0.5; `binormalFit` (rocVar.ts:157-159) stops for the same data | confirmed | low | older (the guard in rocVar is new) |
| 8 | smoothRoc.ts fitdistr + fitDensity.ts gamma/weibull | gamma for one class with shape < 1, a value 0 in the other: density Infinity at 0, auc NaN, no warning | confirmed | low | older |
| 9 | diagnosticTests.ts `nnd` | where Youden's interval contains 0 the limits are the reciprocals sorted, an interval that does not contain the estimate | confirmed | low (documented as epiR's) | older |

## 1
t4.mjs. 40 controls, 40 cases, marker 1 a 3-level rating, marker 2 continuous, `rocTest(roc(y,x1), roc(y,x2), {method:"venkatraman", bootN:2000})`, the same rows in three orders (same AUCs 0.624, 0.678, same DeLong p 0.496):

| order | E | p |
|---|---|---|
| controls first | 376 | 0.156 |
| the reverse (cases first) | 716 | 0.0135 |
| alternating | 210 | 0.669 |

Negating both markers in the first order: E 716, p 0.014 (from 376, 0.156).
Right: one value, since the data are a set of subjects and the two ROC curves are identical in the three calls. No single right number is claimed; that p changes from 0.0135 to 0.669 is the fault.
Simulation (t5.mjs, 150 samples of 40 + 40, both markers of equal noise, marker 1 in 4 classes, marker 2 continuous, level 0.05): rejections 46 % with the controls first, 8.7 % for the same design with the rows shuffled (the coarse curve differs a little from the continuous one, so not exactly 5 %). Both markers in 4 classes: 8.7 % and 6.0 %.
The unpaired test has the same ranks: E 0.047, 0.024, 0.084, 0.053 for four row orders of one tied data set (t3.mjs). `{ controls, cases }` curves always have the controls first.
Not in differences-from-r.md. A cure needs a decision: ties broken at random, or E over the distinct values only.

## 2
t2.mjs. controls 1..10, cases 3.5 3.6 3.7 3.8 6.5 6.6 6.7 7.5 7.6 7.7 9.5 11, `setSeed(1)`, bootN 500, medians:
default grid: at 0.3 **0.75**, at 0.6 **0.4167**, at 0.7 **0.25**; `ciSe(r, [0,.1,...,1])` with the same seed: **1**, **0.5833**, **0.4167**; the other eight equal.
Right: the second. The help says the default is 0, 0.1, ..., 1 and that at a specificity of a point of the curve the upper-left-most point is taken. On the curve itself `coords(r, 0.3, {input:"specificity"})` is 1 (3 of the 10 controls are below 3.5, and all cases are at or above it), at 0.1*3 it is 0.667.
R's seq(0, 1, 0.1) has the same doubles, so pROC may do the same: not checked. Cure: i / 10.

## 3
t3.mjs, 200 controls, 100 cases per curve as `{controls, cases}`; `powerRocTest(u, v, {power: .8, kappa: 6}).ncases` = 104.10, the same as without kappa (ratio 2). Curves with every control three times (ratio 6, the same placements) give 83.80. Paired: kappa 6 gives 77.668, tripled controls 77.637, without kappa 96.06.
Right: about 83.8: per case the variance is S10 + S01/kappa for each curve, D1600's own formula, the covariance being 0. The formula does not need pairing.
D1600 names only the bootstrap, Obuchowski and partial areas as exceptions.

## 4
t1.mjs, 60 controls, 20 cases: `{power: .9}` 59.98 cases and 179.93 controls; `{power: .9, kappa: undefined}` 89.01 and 89.01. t5.mjs, other data: 125.05 against 186.58, in 1.49.1 too; `kappa: 3` gives 125.05.
Right: the first; an option left undefined is the default, here the curve's ratio. The spread `{ kappa: ratio, ...o }` overwrites it. The two-curve form uses `??` and is right.

## 5
t1.mjs: `powerRocTest(r, {partialAuc: [1, .9]})` power 0.4638, auc 0.6358, as `powerRocTest(r)`. The result's auc shows it; an error or a warning would be better.

## 6
t2.mjs, output in the table. The one-curve form refuses all three.

## 7
t2.mjs: controls 1, 5, cases 2 3 4 6 7: auc 0.5, specificities [0, NaN, 0.5, 0.5, NaN, 1]. Controls 1 3 5 7, cases 4, 8: auc NaN. R's NaN according to the code's comment.

## 8
t2.mjs: controls .01 .02 3 5 .3 .1 (gamma), cases 0 4 5 6 7 3 (normal): auc NaN. Two families must be combined.

## 9
[[12, 10], [8, 12]]: Youden 0.145 [-0.317, 0.565], nnd 6.875 [-3.15, 1.77]. The set that corresponds is below -3.15 and above 1.77.

## Read completely
roc, rocTest, rocVar, rocVenkatraman, smoothRoc, fitDensity, ciRoc, ciCoords, multiclassRoc, diagnosticTests, timeROC; every hunk of the diff.

## Tested without a fault
- against brute force (400 samples with ties, both directions): AUC, partial AUC on both axes, McClish's correction, all counts of `coords`, ppv, DeLong's variance, negated markers; weighted best threshold (one sample)
- `diagnosticTests`: likelihood ratios, odds ratio and their limits, predictive values at a prevalence
- pairing with missing markers: formula, vectors and `rocTest(y, x1, x2)` agree; covariance unchanged by a negated marker (DeLong, Obuchowski)
- Obuchowski's variance, full and two partial areas, with the derivatives taken numerically
- `smoothRoc`: units 1e-6 and 1e6 for seven densities, n, direction; Cauchy fits against a grid search (60 samples); partial and corrected areas of smoothed curves
- `multiclassRoc`: both forms against counts over pairs, with missing scores
- `timeROC` (ties, competing risks): AUCs, `seSpPPVNPV` tp, ppv and npv, row order of the standard error, against definitions (300 samples); units for cox and aalen; the standard error against 600 simulated samples (0.0434, 0.0435); adjusted p values against 200000 draws
- `survivalROC`: KM and NNE (both windows, span) against the definition
- 1.49.1 against 1.49.2 on 60 data sets for the calls whose results should not have changed: equal

## Not reached
The bootstrap intervals' coverage; `timeROCConfint`'s band beyond old against new; the binormal parameter list of `powerRocTest` beyond old against new (FPR limits not run); values near 1e±300.
