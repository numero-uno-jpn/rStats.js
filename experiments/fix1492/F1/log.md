# 1.49.2, block F1 (src/descriptive, distributions, random, smoothing)

Base 350b526ff. Every new test was run once against the unfixed source and failed there (qcc 11/11; mvt/birthday 13 of
14, the singular-matrix case being a guard; F/kumar 2/2; random 3/3; smoothing 11/11; noncentral F 1/1; the qf case was
reproduced by a script before its test). Old against new on grids of ordinary inputs: see "compared" below.

## descriptive
- D1/F1 d2(25), d3(50): fixed (table bound).
- F2 ocCurves rounding: fixed (the chart's own comparison count/scale vs limit). Changes only OC curves with probability
  limits or limits that are integers up to rounding (30 of 17426 comparisons, all with confidenceLevel).
- F3/D2 mqcc newdata of another group size (and another number of variables): fixed, now a RangeError.
- F4 overdispersion count above size / negative / size length: fixed, RangeError.
- F5/S1 xtabs missing weight gives NaN: not a fault. R 4.6.2 gives NA by default too (01/02 probes); TSDoc clarified.
- F6 medianChart null label: fixed (rows left out, as qccGroups).
- D3 lowess infinite y: fixed.
- S2 ppoints([5]): fixed (R gives 5 points; probe 01).
- shewhartRules center (unverified/rest F1): fixed; limits of other lengths refused too.
- Suspected qcc np-newsizes limits and mqcc NaN row message: not examined, open.
- S1 rest (Cpm df): not changed. The formula Boyles (1991) is cited with in SAS/QC's documentation
  (support.sas.com qcug "Standard Capability Indices", sfu.ca/sasdoc copy: nu = n (1 + d^2) / (1 + 2 d^2), numerator
  not squared) is the library's, and qcc 2.7 gives the same numbers (probe 02). The two-moment match of a noncentral
  chi-square would give n (1 + d^2)^2 / (1 + 2 d^2); I could not read the paper itself. For the coordinator/user.

## distributions
- qmvnorm/qmvt small or huge sd: fixed (solved for c / 2^k when max sd < 1/64 or > 2^20).
- qmvt beyond 2^60: fixed (bracket doubles up to MAX_VALUE).
- bivariate pmvt df < 1 (NaN, 0): fixed. df >= 1 bits unchanged.
- lattice pmvt small df (chi factor underflow): fixed. df > 1e15 computed as normal: fixed.
- indefinite matrix: fixed (error). symmetry beside a 0: fixed.
- equicorrelated integral large finite df (emmeans dunnettx) and tiny exceedances: fixed.
- pbirthday/qbirthday many classes: fixed. small exact probability: fixed.
- noncentral pf/pbeta with b near 1e15: fixed. pf/qf df1 >= 1e32: fixed. qf tiny df1 with df2 1e16..1e25: fixed.
- distSummary kumar small a: fixed (only the non-finite moments are replaced).
- mvt F9 bivariate relative accuracy of tiny rectangles: not fixed, TSDoc corrected (pbvnorm is absolute).
- tukey F10 (upper logP beyond -1e7), F11 (range CDF 1 from w >= 20 at absurd nranges/nmeans): open (low).
- S1 corr with a diagonal other than 1 standardised silently: left (suspected).
- Compared old/new: mvt, qmv*, equicorrelated, birthday 5500 cases: identical except 62 exact birthday probabilities
  below 1e-3 (relative 1e-10, the new ones). pf/qf/kumar 26100: 11 qf with df2 > 1e18 (last digits), kumar only where a
  moment was NaN/Infinity.

## random
- non-number parameter recursion: fixed (TypeError, in recycleDraws and the three noncentral recycled forms).
- noncentral rt/rf/rbeta vector parameters: fixed (same rules as the scalar call); streams unchanged.
- rpareto a/b documented the wrong way round: TSDoc fixed.

## smoothing
- loess symmetric, median |residual| 0: fixed (robustness iterations stop, as lowess).
- loess fit without observations: fixed (NaN). This includes neighbourhoods emptied by robustness weights, where the old
  value was 0 or a blend with a 0 vertex. A first try (fall back to the prior weights there) gave fits through the
  outliers and was dropped.
- predictLoess newdata width, loess weights: fixed (RangeError).
- loess direct far extrapolation: fixed (centred basis only where a direction was dropped). x near 1e+-80..200: fixed.
- smoothSpline y near 1e+-160: fixed. tukeySmooth underflow: fixed. runmed Infinity with NaN: fixed. pprPredict
  width: fixed.
- ppr y near 1e+-200 (class of D1405), isoreg O(n^2) (speed only; a stack version would have to keep R's knots at equal
  slopes): open.
- Compared old/new (3733 cases): gaussian loess, smoothSpline, tukeySmooth, generators identical; differences only in
  runmed with Infinity and NaN, symmetric loess (break rule, empty neighbourhoods, centred basis) and their predictions.

## for others
- src/internal/invert.ts: where log f - log F is lost to rounding (terms of size df), the Newton step becomes tiny and
  "stuck" returns the start (qf above; worked around by a better start in f.ts).
- spec/rstats-cs/locales/*/distributions.json: rpareto:options.a/b help and options help have shape and scale the wrong
  way round in en and in the translations; regenerate and retranslate.
- D1120 / differences text on bivariate pmvt "1e-13 relative": it is 1e-15 absolute for tiny probabilities.
- D1222 and D1405 disagree on loess near 1e+-200; after this block the one-predictor loess is exact for x there.

## end of block
- npm run typecheck and npm run spec:validate pass.
- 758 test files that import what changed: 8925 passed, 34 skipped, 1 failed (thresholds.test.ts: line anchors of
  nbeta.ts moved by the fix); the fix was rewritten to keep the line count, then thresholds and the new test pass.
  typecheck passes again.
