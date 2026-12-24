# Block R6 (M1 to M6 of review 26, part meta: rmaMv after R4)

## The way taken
- The cause is removed, no bound is tuned. M = V + tau2 1 1' (of each outer level) - tau2 (1 - R). 1 - R is computed without cancellation (expm1, closed forms), and the
  likelihood in the coordinates T y, T X, T M T' (`separate` in rmaMv.ts): T takes from each row that of the most precise estimate of its outer level, so that tau2 1 1' is left in one
  row for each outer level, which comes last in the Cholesky factor. det T = 1: REML and ML, any X, any number of outer levels, other terms beside it. Two spatial terms with other
  outer levels: the elimination goes on with the second; the term with the larger variance first.
- Why not the others: replacing 1 1' by another constant holds only for REML, an intercept and one outer level; Woodbury needs the inverse of V - tau2 (1 - R), which is not positive
  definite. The change is about 140 lines; a step costs k more additions in each row (time below).
- W = M^-1, X'W and C of robustRma and forestPlotData come from the same coordinates (`rmaMvWeights`): from M itself they are lost at tau2 = 1e9.
- tau2 has practically no bound now; the range alone ends the search: 1e7 times the largest distance (its root for SPGAU, SPRAT), more where the SE are small (what is left to the limit
  is of the order spread / v x distance / range).

## Items
- M1 fixed. 40.1619 (it was 40.0518), range 846, no warning.
- M2 fixed. Limits 6.828e6 and 1101.7 (Infinity, 624.4; mid 6.841e6, 1102.2, by rounding: own profile less the cut at 6.841e6 is -5e-4). rho 2000: 20.261268 (-102.8; mid 19.962; own 20.261268).
- M3 fixed. No finite limit where the own profile does not cross: t7.mjs of the review 0 of 100 (17 of 54).
- M4 fixed. Within 1e-6 of the closed form of the limit (a random slope or a random walk; the test), at SE 1/1000 (2.4 short).
- M5 fixed. The tolerance of the move stays 1e-6: the rounding error is now 1e-9 or so, and with v below about 1e-9 of the spread the tolerance follows it. 628 fits in another order and unit: the same warnings
  in all; 10 of the first 444 had another range below the least distance (SPLIN, SPSPH: no correlation at any of them): 0 is given now, none of the 184 after that.
- M6 fixed. Tried: every third scattered start with up to 150 times the spread: not enough (its points are sorted out before they climb). Tried: 3 starts at 50 times the spread by `settle`: one of the two
  examples, the other goes to the lower maximum in the coordinates of a square root. Kept: these 3 by the scoring, for k <= 30.

## Found on the way
- With tau2 free to grow, a range of the size of the distances and v tiny, M is singular but for v, and rounding gave a log-likelihood 4e5 too high (SPRAT, seed 3039 of fits.mjs). A pivot of M
  below 1e-13 of its diagonal element (or 1e-3 v / spread, if less) is now refused in the search. 1e-11 and 1e-12 refused maxima of fixed ranges that mid had; 1e-14 let errors of 1e2 in.
- A range fixed far out has its best tau2 far above the grid of the search for other maxima: that grid goes on by powers of 3 until M is singular (it was 78 below mid, seed 2019 of fixed.mjs).
- confintRmaMv, lower limit of tau2 with the estimate at the far end: sought from its own scale for every spatial term (it was 5e-4 off with the new largest values).

## Open
- A range fixed (or profiled) 15 to 30 times above the estimate, SPGAU and SPRAT, estimates that follow no smooth curve: M is singular in double precision, and where the log-likelihood is 20 to 1100 below its maximum it
  can be short (5 of about 2860 profile points, by 0.02 to 1600; mid was farther off at the four compared where it did not report more than the exact value). Limits are not touched. In the TSDoc.
- t1.mjs seed 2082 (review 26), SPLIN: a narrow maximum 2.0e-4 higher near the least distance, missed as before R4.
- The generated files of spec/rstats-cs that hold the TSDoc are to be regenerated at the merge.

## Checks (own.mjs: the double-double likelihood of the review; NOW: now.mjs beside the scripts, BEFORE and ../r26/lib: bundles)
- fits.mjs: 5 structures, SE .3 to .001 of a spread of about 1, 1 to 3 outer levels, unequal v, one study 100 times as precise, moderators, id beside it, 1 and 2 coordinates, REML and ML. With the last code 293 fits
  (seeds 11000 to 15999), 639 before it since the guard: none below own, mid, old or the version before by more than 1e-5; reported less exact at most 6e-6.
- lim.mjs: with the last code 243 data sets, 972 limits, 1848 points. 5 limits where the own profile (a simplex, SPLIN has kinks) is below the cut and the library's own refit is on it: the check, not the limit. 4 points: open above.
- fixed.mjs: 1323 fits with a fixed range (2 to 1e4 times the distances) or tau2 (.1 to 1e6): none below mid or old.
- two.mjs: two spatial terms, 50 fits: none lower. t8.mjs of the review: 228 fits, no wrong or missing warning (one flagged was the own search at tau2 = 1e25).
- gen2.mjs: 284 fits with few estimates against 9 starts each: none short. nonsp.mjs: 208 fits without a spatial term: 207 the same to the bit, one the same likelihood.
- R4: its tests pass unchanged.

## Milliseconds before / now
- fits.mjs 154 to 173 / 161 to 190. Two spatial terms 1700 / 1900. k = 60: SPEXP 19600 / 6200 and 920 / 1070, SPGAU 1830 / 1970 and 2200 / 2270. Few estimates, GEN, HCS: 121 / 125
