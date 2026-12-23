# Block Q6 (L1 to L7 of experiments/review4/round3/loessarima.md), in order of time

Scripts: 01-checks.R (R 4.6.2), arima-random.mjs, timing.mjs, bundle.sh. The review's scripts were run again on the new bundle.

- L2, L4, L7 fixed (loess). Two parts. (1) Values of a predictor within 1e-13 of its largest value and 1e-9 of its range are
  one value, before anything else. (2) One rule in place of `isConstant`, which was unweighted, compared with x0 and was asked only for p > 1:
  a fitted value is a sum of weights times y, and the sum of the absolute weights says how far a direction is carried and how
  well the weighted neighbours determine it. Up to 100 the exact least squares fit stays (ordinary designs: 1 to 10). Beyond it, one
  predictor gets the highest degree that keeps the rule (for the interpolated surface also slope times the width of the cell,
  4/27 of it, the most it adds to the Hermite interpolant), several the smallest-norm fit without the directions whose own part is beyond it.
  Judged at the nearest point of the range of the data, so that an extrapolation asked for (x0 outside) is as before.
- Checks: l7.mjs with 0.1 + 0.2: off by 1.15e14 before, 0.64 now, as with exact doses. l4.mjs (jitter 0 to 1e-3, 48 cells): largest
  error 3.4e17 before, 63 now. l6.mjs: 1e18 before, 42 now. loess-same.mjs 900 of 900 fits the same bits; 33 further
  settings of continuous designs (1 to 4 predictors, skewed ones too): 12560 values, none moved. loess-search.mjs: beyond 3 ranges
  of y 3 before, 0 now; shift, unit and least squares counts as before (ties).
- R, loess (01-checks.txt): R has the fault in all three calls (-9577 to 20026, 9e13), so no value of R was followed.
- L3 fixed. R's sigma2 (3.555555556) and residuals are the right ones: the review's case is one where rStats.js differed from R. The
  same fault at the lags of a seasonal AR part that have no coefficient (period 4: 1 to 3): there R drops the pairs as well (sar1
  1.17614 for 1.16837). Not imitated: every pair is used.
- L5 fixed: without the level of the series nothing is assumed about the past levels. Complete series: the filter runs on the
  differences. With gaps: the levels are regression coefficients of the innovations of a filter with past levels 0 (their
  number, and the determinant). a2.mjs: off by up to 25 before (12 in the last build), 0.034 now, by rule up to 0.01 where R's likelihood is kept.
- L1, L6 fixed. First version: rough searches from the starting values and the CSS estimate, and from two points inside (AR roots at 1.1
  and 2) if one ends at a modulus below 1.005. Left 2 of 1200 series of a5.mjs and one of a6.mjs at the edge: (a) the fit with R's
  filter was kept if the likelihood at the maximum found FROM it was high, not its own; (b) after a failure of R's filter it was
  tried again from the good estimates and could end at the edge. Both compare the fit's own likelihood now.
- The same search for d = 0 was taken out again: it moved the lynx fixture ((3,0,3): -932.053 to -932.019, no longer Inf in autoArima) and the review found no fault there.
- L6, the review's case 725: with the above it still ended at the saddle point (-27.554) at + 0 and at -27.084 at + 100. If the search ends where the
  likelihood is not curved downwards, it is made again from points with one coefficient of 0.5, -0.5 or (AR) 0.9. An MA root on the unit
  circle does not count as such an end: first it did, and the AirPassengers fixture ((2,1,2)(1,1,1)12: -505.402, R's; -503.024) moved. Now -27.084 at both levels.
  Case 47 of fuzz1351-timeseries-fcarima (level 1e8, an outlier) showed the same: -305.585 (R's -305.585) at the saddle point, -302.387 now as before this block.
- a5.mjs: below the maximum 0 of 1200 (before 3 to 6 of 60 in most cells). a1.mjs, seeds 11 and 12: 1028 models, nobs, log-likelihood, sigma2 and
  local maximum all right. arima-random.mjs, seeds 101, 202, 303, 1101, 1202, 1303: 790 models with d + D >= 1, half with an AR root of 0.9 to 0.999: nobs and
  log-likelihood (0.03) always right, y + 100 the same in all, none ended at a unit root below the maximum.
- Open: 29 of these 790 have another ordinary maximum that is higher (by up to 2.6), found from one of 8 other starting points,
  most of them (2,d,1), where an AR and an MA root cancel. The same before and in R (one start).
- Time (timing.mjs, ms, last build): (1,1,1) n 100: 6.5 to 6.9, method ML 6.2 to 7.9; (2,1,2) n 300: 65 to 107; (0,1,1)(0,1,1)12 n 144: 445 to 322;
  (1,1,1)(0,1,1)12: 808 to 566, ML 852 to 713, with 9 missing values 681 to 896; (1,2,1)(0,1,1)12: 805 to 617. All with the same bits. With 20 missing
  values of 300, (2,1,1)(0,1,1)12: 3.2 to 5.6 s.
- P10/same.mjs: 122 of 122 ordinary series the same bits. arima-random.mjs again on the last build, seeds 101, 202, 1101, 1303: as above.
- Tests: the 116 files that name arima, loess, autoArima, the two entries or the warning catalogue: 3514 passed, 2 skipped. The two new files on the code before
  this block: 35 of 56 failed (one test was added later). experiments/w147/a/warning-catalog-supplement.json: the new warning, and the line of the one beside it (it had moved by over 200).
