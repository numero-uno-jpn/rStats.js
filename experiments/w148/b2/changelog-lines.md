## Added
- `ciSe`, `ciSp`, `ciThresholds` (pROC's `ci.se`, `ci.sp`, `ci.thresholds`): bootstrap intervals of the sensitivity at given specificities, the specificity at given sensitivities, and both at given thresholds (numbers, `"all"`, `"best"`, `"local maximas"`), with R's random stream (D0891, D1584, D1585).
- `coords` and `ciCoords`: `input: "specificity" | "sensitivity"` (the other coordinate linearly interpolated, the threshold where a point of the curve has exactly that value, otherwise NaN).
- `smoothRoc`: `method: "fitdistr"` with `density`, `densityControls`, `densityCases` (normal, logistic, lognormal, exponential, gamma, weibull, cauchy, geometric, poisson; D1584).
- `wilcoxTest` (and `pairwiseWilcoxTest`): `digitsRank` (R's `digits.rank`) for the tests and the asymptotic interval (D0614, D1585).
- `kappa`: `invZ` (R's `inv_z`) for the exact condition number in a norm other than the 2-norm (D0615).

## Changed
- Kendall's pair count (cor, cov, cor tests with `method: "kendall"`) takes O(n log n) from 64 observations; the integers are the same (D0614).

## Fixed
- (none)

## Differences
- D0614, D0615, D0891 rewritten (what is still left out); D1584 (fitdistr smoothing: R's optim stops short of the optimum); D1585 (digitsRank with an exact interval, NaN; the left-out replicates; the "local maximas" rule).

## Warnings (to catalogue in P9)
- "ci.se() of a ROC curve with AUC == 1 is always a null interval and can be misleading." (ciSe, AUC 1; src/htest/ciRoc.ts)
- "ci.sp() of a ROC curve with AUC == 1 is always a null interval and can be misleading." (ciSp, AUC 1; src/htest/ciRoc.ts)
- "ci.thresholds() of a ROC curve with AUC == 1 is always a null interval and can be misleading." (ciThresholds, AUC 1; src/htest/ciRoc.ts)
