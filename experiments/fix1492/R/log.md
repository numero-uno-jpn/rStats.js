# Independent review of the change set (experiments/review2/final), 2026-12-23
Part a (a-models.md), all seven reproduced from the code and fixed; tests test/fix1492-review-models.test.ts.
- A1 (new in 1.49.2, not published): SSfpl started with a negative scal on falling data and gave A and B exchanged. The sign follows the trend for SSlogis only.
- A2 (new): rlm's test of exact rows was relative to the row itself, so a response of 0 was never exact and mostly-zero data ran to the limit. A 0 now has the size of the middle non-zero response.
- A3 (new): glmnetPredict type "nonzero" asked for the offset.
- A4 (new): F = 1 from two rounding errors for an exact fit; now Inf or NaN.
- A5 (new): polynomial contrasts with the binomial coefficients of 23 and more levels had length 1; now exact integers up to 1e9.
- A6 (older): geeSummary's p-value 2 (1 - pnorm) was 0 beyond z = 8.3.
- A7 (older): polrConfint's first distance had a floor of 1e-6 in the unit of the covariate.
