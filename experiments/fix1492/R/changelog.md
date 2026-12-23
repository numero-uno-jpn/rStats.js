(only the faults of published versions)
- `geeSummary`: the p-values of large statistics were 0 below about 1e-16; they keep their digits.
- `polrConfint` (profile): NaN limits for a covariate in a very small unit (values above about 1e20).
- `free1way` (`exact: true`): too small a p-value when the statistic is 0 or nearly so.
- `gsdesignNormal` and the others: looks closer than 1e-6 of the information are an error (the type I error was wrong).
- `epiSssupb`, `epiSssupc`: the power on and just above the margin counted rejections in the wrong direction (alpha doubled on the margin).
- `simSlopes`, `johnsonNeyman`: an interaction such as `X:sqrt(Z)` was held at 0 without a word when the data had a string column whose name begins the call.
- `coxphResiduals` (`scaledsch`, `dfbetas`) of robust fits, `survregPredict` of `tobit` fits: values near 1e200 or 1e-200.
- `btm`: `contestCovariates` columns of another length than the contests are an error (contests were dropped without a word).
