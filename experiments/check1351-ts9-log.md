# 1.35.1 small remnants: fcstl's sixth seed and UNRESOLVED-ts-9 (stlf's missing values) — fixed (2026-12-06, session 59)

## fcstl: seed 1351006

The fifth seed of fuzz1351-timeseries-fcstl had shown 2 new kinds (p2f-done, p2k), so a sixth seed was added to
briefs/check-1.35.1/arrays/fuzz1351-timeseries-fcstl.json (the arrays of the other seeds unchanged, only added rows).
x86_64 R by standard input, 198 s: 710 cases, the 595 before identical to the bit, 115 new. No new kind: every
difference of the sixth seed is of a known kind (after the fix and the reworded entry below).

## UNRESOLVED-ts-9: stlf with a missing value

Case 91 (seed 1351005, a series near 1e8, one value missing, frequency 12): R chose ETS(M,N,N) at a log-likelihood of
-323.43105, rStats.js ETS(A,N,N) at -323.80 (its M -324.09).

Designed probe experiments/check1351-ts9-probe1.{R,txt} (black-box: stlf's model, ets of its model$x, free and with
alpha fixed):
1. R's seasonally adjusted series (model$x) agrees with rStats.js's (y minus mstl's seasonal) to 1e-16 except at the
   missing value, where R has a value (100000015.24009155) and rStats.js NaN.
2. rStats.js's ets of R's series gives R's fit: MNN -323.4310505 (R -323.4310509), ANN -323.4310526, alpha 0.38276.
   So the likelihoods agree; the gap was the series.
3. R's value is na.interp of the adjusted series as a series of the frequency (rStats.js's naInterp(adj, { frequency:
   12 }): 100000015.24009159, 4 ulps of the level); not the interpolated y minus the seasonal (100000015.83), nor the
   linear interpolation (100000012.52).

Fix (src/timeseries/forecastSimple.ts, stlf): the adjusted series is interpolated so before ets; the fitted values and
residuals of y stay NaN where y is missing. stlm is unchanged (R's stlm fits the series with the value missing: its
residual variance is NA, the note in forecastDispatch.ts). Regression test test/check1351Fixes-ts9.test.ts. TSDoc of
stlf: one sentence on missing values (the Japanese API translation of stlf is stale: P6).

After the fix, cases 13 and 91 choose R's model; stlf no longer needs D0808's TINY entry (dropped for stlf). Cases 28
(seed 1351002) and 125 (seed 1351006) still differ in A against M: series of 1e8 whose spread is below 1e-3 (offset
and 2^-20: 1e-5, about a thousand ulps of the level), where the two likelihoods agree to 1e-4 and R's optimiser stops
by its absolute rule (R's M 135.17283 against rStats.js's M 135.17270 and A 135.17268; rStats.js's M 778.583 above
R's 778.455). The entry is now that kind (D0808's TINY, by the spread), not unresolved.

## For P6

- CHANGELOG ("results that change"): stlf with missing values now fits the model to the seasonally adjusted series
  interpolated as forecast's (the model chosen and its forecasts change slightly; before, the filter skipped the value).
- Differences DB: D0808 extended (a series whose spread, not only its size, is below 1e-3). UNRESOLVED-ts-9 closed.
