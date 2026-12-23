# Block Q1 (L1, L2, A1 to A5 of experiments/review4/round2/timeseries.md), in order of time

Scripts: 01-loess.R, 02-arima.R and their outputs (R 4.6.2); loess-search.mjs, loess-same.mjs, arima-search.mjs.

- R, loess (01-loess.txt): where the neighbours do not determine the polynomial, R is of no use as a target. surface
  "direct" is drawn towards 0 (7.4 for 23; with y + 1000 it is 667 lower), "interpolate" 77 to 142 for 23 to 28, 1e19 for two
  neighbours, 1e3 off after a shift of y. One predictor with few values, "direct": 0. A predictor that hardly varies (jitter
  1e-9 of a dose) is still used: 1e7. So no value of R was followed; the least squares fit where it is determined is R's.
- L1, L2 fixed. First version: the least squares fit with the smallest squares and products, then the smallest slopes, each
  predictor in units of its spread over the neighbours. The review's calls were right (0 of 666 off by more than 1.1 in each
  setting), but the random search found two neighbours 7 apart in x1 and 0.01 in x2: half of the slope went to x2 and gave
  -798 for y of 23 and 30. Second version (kept): in units of the largest distance from x0, and rank decided beside the
  columns taken from x0. The dropping of a predictor in the determined fit (centredFit) is decided on its values as given.
- loess-search.mjs, 1 to 4 predictors, same 25 s each: values more than 3 ranges of y outside the data: 1.49.1-like build
  (mid) 506 of 105505, new 3 of 77443; before this block 169 of 69638 beyond 100 ranges (max 1.8e16), new 0 (max 12).
  y + 2000 changed 7178 values, new 14 (by 1e-5: rounding of a fit that is determined only just). 51000 values against an
  independent Gram-Schmidt fit where the polynomial is determined: equal but for 56 (the same in all builds: those looked at are
  distances tied at the edge of the neighbourhood). The "unit" differences looked at: the same ties, and ties in the robustness weights.
- R, arima (02-arima.txt): R has nobs and sigma2 of A1 right (n - d - D s) but its log-likelihood has the fault (-86.88 for
  -82.97), and the jump of A2 (from -93.29 to -89.04 between ar1 0.45 and 0.46, nobs 68 at all).
- A1, A2 fixed: the observations left out are those that determine the past levels (the rows removedParts uses), not those with a
  prediction variance of 1e4 and more. A stationary model leaves none out (R: next to a unit root). kappa below 1e6: R's rule.
  All of R's fixtures stay within their tolerances. arima-search.mjs, 354 random models at 3 levels against direct
  conditioning: nobs wrong in 0 (72 of 327 before), log-likelihood off by more than 0.03 in 5 (74): four by 0.03 to 0.08, the effect of kappa = 1e6 (with 1e9 they agree), one with
  an AR root of 1.0000 (0.08 to 0.23, where the script's own covariance is cut off).
  P10/same.mjs: 111 of 122 ordinary series the same bits, the 11 others are (1,2,0)(0,1,0), the models of A1.
- A3 fixed: before R's fit is kept, a rough search without the level from the same start; if it is higher by more than 0.01, the
  fit without the level is taken. Costs 5 to 20 % of an ordinary differenced fit. loc.mjs seeds 1055 to 1127 and 2000 to 2051: one left, 1061: there R's
  prior at + 300 leads to a HIGHER maximum (-83.384) than the search at the other levels finds (-83.560). Kept, since the
  lower one would be the worse answer; it is a matter of starting values. Seed 1078 rounded to 8 digits has the lower of its two
  maxima (-44.09, not -43.79) at every level: CSS-ML starts there. Open: more than one start.
- A4 fixed: an error. The condition also holds for a pulse among the values an `nCond` leaves out. autoArima passes the text on
  if no other model can be fitted (its approximation uses CSS).
- A5 fixed: the state at the end comes from the filter without the level if a past level is not determined.
- Seen, not changed: gen.mjs seed 265 at + 690 and + 700, (1,2,2)(1,2,0)4 without transformPars: "non-finite finite-difference
  value", as the step of the Hessian crosses the unit root (ar1 0.997); the same error as before in such places.
- test/degenerate134-ts.test.ts, the only failure of the first run: "known difference that no longer differs", linear.arima100. AR(1) with a
  mean on an exact line had log-likelihood -32.50, "a higher maximum" than R's -36.46: it was the point ar1 = 0.99995 where
  the variance of the first value passes 1e4 and the value was dropped (nobs 9 of 10 for 1:10). Now R's value; the entry is taken out of
  the list, so that the test compares it with R.
