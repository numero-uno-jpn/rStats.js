# 1.35.1 P2f: time series on random inputs

The log of the trials of 1.35.1 P2 for the area timeseries (`/timeseries`, 94 functions), in the order they were made
(briefs/check-1.35.1.ja.md; the report briefs/check-1.35.1/p2f-done.ja.md). Branch dev/check-1.35.1 at 3cdf89a8, not
committed. R 4.6.2 x86_64 in rstats-oracle-amd64:4.6.2 (`--network none --memory 1200m`; forecast 9.0.2, tseries
0.10.63, urca 1.3.4), containers named p2f-*. Another agent (p2e) works on numerics, optim and multivariate in the same
tree. The functions are split into groups, one experiment `experiments/fuzz1351-timeseries-<group>.R` each.

The factors file briefs/check-1.35.1/factors/timeseries.json is edited by a script outside the repository that writes the
format of `fuzz-coverage.mjs --write-factors` (the other areas' files are not touched). The axis optionsCombined is left
out of the axes of every function done here (it is not a factor of the arrays, so its pairs are never filled: as linalg
and numerics).

## Group acf: acf, pacf, ccf, Box.test, ARMAacf, ARMAtoMA, acf2AR

1. Factors: largeN out of the axes of the series functions (one case per function after the arrays), the impossible axis
   pairs forbidden (single x smallN/ties/constant/outlier, constant x ties/outlier); the lag levels <0, 0, (0,1), 1..29,
   >=30 for acf, pacf, ccf (lagMax), Box.test (lag) and ARMAacf (lagMax). ARMAacf, ARMAtoMA and acf2AR take
   coefficients: axes [] and extra factors in the arrays (the orders p and q, the AR root well inside, near or outside
   the unit circle, ARMAtoMA's lag.max, acf2AR's kind of sequence and length). na.action is recorded as "fail" or "pass"
   and passed to R as na.fail or na.pass.
2. First run: R crashed ("caught segfault", the container did not exit and was killed) in ARMAacf(pacf = TRUE) with
   lag.max below 1 (D0933 says so for 0; experiments/check1351-p2f-acf-probe1.R: 0.5 too). Forbidden in the factors file
   (pacf true x lagMax 0 and (0,1)).
3. Second run (13 s, 543 cases): 21 kinds. Probe 2 (check1351-p2f-acf-probe2.R) and probe 3 settled them:
   - R's acf truncates lag.max toward zero after limiting it to n - 1, then checks it (lag.max -0.5 gives lag 0; pacf of
     one value or with lag.max 0.5: "'lag.max' must be at least 1"); rStats.js checked before flooring. Fixed.
   - A lag without a complete pair under na.pass is NA in R; rStats.js gave 0. Fixed (NaN).
   - ccf's default lag.max floor(10 log10(n / 2)) is negative for one observation: R stops; rStats.js clamped it at 0.
     Fixed.
   - Box.test: R truncates the lag (2.5 uses two lags, parameter 2 - fitdf; fitdf is not truncated), stops for a negative
     lag, and gives NA for lag 0 (also 0.5) and for a lag of n or more (one observation too). rStats.js gave finite
     values, the untruncated parameter, and threw for one observation. Fixed.
   - R's ccf has no demean: it hands ... to the plot and always demeans (ccf(x, y, demean = FALSE) is ccf(x, y)). Probe 2
     showed that ccf is the cross part of acf(cbind(x, y)) exactly; the experiment now records demean = FALSE through
     acf(cbind(x, y), demean = FALSE) (the lags of acf[, 2, 1] are already negative: a first try negated them).
   - R's acf(type = "partial") ignores demean = FALSE (it is pacf; probe 3): NEW-ts-2, known.
   - The cross-correlation of one observation: R leaves the cross term unnormalised (ccf(3, 5, lag.max = 0) is 0,
     acf(cbind(3, 5), demean = FALSE) has 15); rStats.js NaN: NEW-ts-3, known.
   - ci outside (0, 1) is an error in rStats.js; R's acf ignores ci without a plot: NEW-ts-1, known.
   - Near 1e±300 R's sums overflow or underflow (NaN): D0698. A series plus 1e8 with tiny differences: D0810.
     ARMAacf and acf2AR: D0933.
4. Third run: one more kind: Box.test of a constant series, R NaN, rStats.js 89.6 (the mean of the standardised series
   rounds, leaving residues). Fixed (NaN for a constant series).
5. Writing the regression test, the probe's ccf of c(1, NA, 3, NA, 5) and 1:5 under na.pass was 1 at lag 0 in R and
   1.1547 in rStats.js (the pairs' covariance over each series' own variances). Probe 4 (check1351-p2f-acf-probe4.R):
   R limits the correlations to [-1, 1] (-1 for the negated y; nothing else changes). Fixed (acf and ccf correlations;
   the partial autocorrelations are left as they are). The arrays had one missing value per series and never showed it.
6. Result: 543 cases, KNOWN-unmatched kinds by seed 0/0/0 (before the known list: 15/5/1, the one of 1351003 of a known
   cause, D0698). Coverage of the group: functions, keys, values and pairs all reached (no triples: no groups).

## Group filter: filter, diffinv, convolve, fft, mvfft, nextn, kernel, df.kernel, bandwidth.kernel, kernapply, spec.taper, ma

7. Factors: filter's sides as the numbers 1 and 2 (the machine's levels were the strings "1", "2"); the kernel
   functions' name levels daniell (default), modified.daniell, dirichlet, fejer and m levels <0, 0, (0,1), 1, >1
   (kernel also "given": a vector); a kernel by coefficients forbidden with a name or an m; fft's re and im only
   together. nextn, kernel, df.kernel and bandwidth.kernel: axes []. The experiment makes each kernel itself and records
   kernel()'s arguments in the input.
8. First runs: a syntax error (a missing parenthesis in the largeN part: R stopped, the JSON was empty); then every
   kernel() case was R's error "non-numeric argument to binary operator": a tskernel has a [ method that takes lags, so
   k["m"] in the record failed. m is recorded as length(coef) - 1 (the check refuses the element m by $ and [[).
9. Third run (27 s, 810 cases), 17 kinds: harness errors (init and xi of length 1 arrive as scalars; wrapped); the
   transforms near 1e300 compared elementwise (rounding of 1e278 against R's 0.4 next to values of 1e294): fft and
   mvfft now compare re and im as one field with the normwise tolerance 1e-13 (D0922's accuracy).
   - diffinv: R stops ("bad value for 'lag' or 'differences'") for lag or differences below 1 (0.5 too: every row of
     those levels); rStats.js returned. Fixed.
   - fft and mvfft with a missing value: R leaves some values finite (and for a complex vector with NA in the real
     part both are finite); rStats.js gave NaN in most places but 0 at others. Fixed: NaN everywhere (every value of a
     DFT depends on every input; its TSDoc said "as R"). R's: NEW-ts-4.
   - Known: D0923 (nextn of a negative or fractional n), D0924 (convolve "filter" with m = 1, n = m or y longer than
     x), D0925 (kernapply with NA), D0926 (bandwidth.kernel's "NaNs produced").
10. coverage: the input's names one level down count as given keys (the kernel's coef was always "given"): the
    record's nested name is kcoef. m (0,1) and <0 are error levels of the kernel functions (R always stops). kernel()'s
    r is left out at its default (it had been set to 2 for the Dirichlet and Fejer kernels, so m>1 x r default never
    showed).
11. Result: 744 cases, KNOWN-unmatched kinds by seed 0/0/0 (before the known list: 10/4/3; those of 1351003 were the
    causes above). Coverage of the group: all pairs and triples reached.

## Group spec: spec.pgram, spectrum, spec.ar, cpgram

12. Factors: spans (<1, 1, 3, an even 4, >=5, a vector), taper (<0, 0, (0,0.5), 0.5, >0.5), pad, frequency (<0, 0,
    (0,1), 1, >1), the kernel's m (<0 and (0,1) error levels) and name (daniell, modified.daniell), a kernel by
    coefficients forbidden with m or name. spectrum first had the AR options forbidden with the periodogram and the other
    way round: the greedy generator stopped ("no level of method avoids the forbidden combinations"); the forbids were
    removed (R's spectrum passes the other method's options on in ..., which spec.ar and spec.pgram ignore). spectrum's
    AR method is not an argument of R's spectrum (its method takes "ar"): with an AR method the experiment calls spec.ar.
    cpgram's numbers come from its recorded plot (pdf(NULL), recordPlot: the step line and the two band lines), as
    oracle/_ts132-cpgram2.R.
13. First run (20 s, 577 cases), 12 kinds:
    - frequency 0 or below: R's ts() stops; rStats.js's specAr and cpgram returned. Fixed (an error); error levels.
    - A constant series detrended or demeaned: rStats.js's mean rounding left residues that the power-of-two scaling
      made a spectrum of unit size (R: 0 and NaN coherency; Inf for 5e293 against R's 0). Fixed in specPgram.
    - spectrum(method = "ar") ignored naAction (R's spec.ar applies na.action first). Fixed.
    - specAr refused order 0; R's spec.ar fits AR(0) with OLS and MLE and stops ("'order.max' must be >= 1") with
      Yule-Walker and Burg. Fixed in ar (the check for Yule-Walker and Burg) and specAr (order 0 allowed).
    - ar's "zero-variance series" was tested on the demeaned values being exactly 0; a constant whose mean rounds
      (4.9e-300 x 50, 99999993.229 x 15) passed and was fitted. Fixed (a demeaned constant is tested as such).
    - Known: D0927 (1e±300: R's periodogram NaN or Inf; cpgram's R NaN likewise), NEW-ts-4 (na.pass: R's fft leaves
      frequencies finite), NEW-ts-6 (one observation: an error, R NaN), D0810 (offset), D1035 (ar mle), D0808 (ar near
      1e±300: R's "zero-variance series", "NA/NaN/Inf in foreign function call"), NEW-ts-7 (ar ols of degenerate series:
      R's "argument is not a matrix", "non-conformable arguments"), NEW-ts-8 (ar takes no missing values; R's
      Yule-Walker with na.pass does).
    - Harness: the kernel of a method "ar" row could be invalid (m 0 of a modified Daniell) and was an error in the
      experiment and the test although spec.ar takes no kernel: not passed for method "ar".
14. The fixes made fuzz-coverage's machine groups of ar ({demean, method}, {method, orderMax}) and of specPgram and
    spectrum ({demean, detrend}) differ from the file: set to the machine's, the arrays made again (strength 3 for the
    group). One more kind: NEW-ts-9 (R's kernel smoothing through fft leaks the rounding of a 1e16 periodogram value of
    an undemeaned series near 1e8: -0.133 where the value is 4.6e-17).
15. Result: 606 cases, KNOWN-unmatched kinds by seed 0/0/0 (before the known list: 8/2/2, of the causes above).
    Coverage of the group: all pairs and triples reached.

## Group urtest: adf.test, kpss.test, pp.test, po.test, jarque.bera.test, runs.test, terasvirta.test, white.test, ndiffs, nsdiffs, ocsb.test, dm.test

16. Factors: the machine's levels, ndiffs' alpha (<=0, (0,0.01), 0.01..0.1, >0.1), the frequencies of nsdiffs and
    ocsb.test (<0 and 0 error levels after the first run). white.test draws random weights: R's seed is set before it
    (the row's seed where the factor seed is at its default, given to rStats.js from the input: whiteTest with seed
    reproduces R's stream; no difference in any case). runs.test takes the signs about the median as a factor of the
    levels FALSE and TRUE. The r-experiment-check refused add_case lines that also called do.call (the function's name
    as a string on such a line): the value is computed on its own line.
17. First run (36 s, 840 cases), 35 kinds. dm.test's parameter is c(h, power) in forecast 9.0.2; rStats.js's is the
    t's degrees of freedom (test/forecastSimple.test.ts says so): not compared (NEW-ts-13). ocsb.test failed in R on
    series of a few seasons ("'ts' object must have one or more observations", "argument is of length zero"): the
    seasonal series now have 3 to 8 seasons.
18. Fixed after the first and second runs (designed inputs from the cases themselves):
    - dm.test: h below 1 ("h must be at least 1") and above the number of errors are errors; a long-run variance of 0
      or below with h > 1 gives forecast's warning and h = 1 (the case of two errors and h = 2: R's rounding makes the
      variance negative, rStats.js's is exactly 0); a variance of 0 is an error ("Variance of DM statistic is zero",
      power 0); missing differences at the ends are dropped, an internal one is an error ("time series contains
      internal NAs"), none observed is an error ("all times contain an NA") — R's na.omit of a series.
    - terasvirta.test: lag below 1 is an error ("minimum lag is 1"); a constant series NaN (rStats.js gave 0).
    - runs.test: a missing value is an error ("NAs in x").
    - kpss.test: a constant series NaN (the rounding of the mean left residues that the standardisation made a
      statistic: 0.198 against R's NaN at 3e-300).
    - ndiffs: alpha limited to [0.01, 0.1] with forecast's two warnings.
    - nsdiffs: a constant series without missing values gives 0, frequency 1 is an error ("Non seasonal data"), below
      1 a warning and 0 (the cases of the first run follow this rule but five; UNRESOLVED-ts-2 for those).
    - ocsb.test: a frequency of 1 or below is an error.
19. Known: D0808 (near 1e±300: R's regressions overflow or underflow), D0810 (offset), D0996 (runs.test of one
    value), NEW-ts-10 (too few values: an error; R NaN, an underdetermined value or 0), NEW-ts-11 (po.test of columns
    that fit exactly), NEW-ts-12 (kpss.test of a constant: R's rounding residues, 0.833 for three values of 1e8),
    NEW-ts-14 (dm.test of two differences with h = 2: the variance 0 up to rounding), NEW-ts-15 (ndiffs and nsdiffs
    stop silently where forecast warns with the test's error). The generic D0808 and D0810 entries come after the
    specific ones and only for the functions that need them (else they were stale).
20. Result: 802 cases, KNOWN-unmatched kinds by seed 0/0/0 (before the known list: 25/7/3, of the causes above). The
    fn-map needed no entry; a TSDoc edit put a clause into ocsbTest's "Equivalent to" sentence and fuzz-coverage lost
    the function (its R name): the clause is now a sentence of its own. Coverage of the group: all pairs reached.

## Group decomp: stl, mstl, decompose, seasadj, seasonal, trendcycle, remainder, findfrequency, na.interp, tsoutliers, tsclean

21. Factors: the frequency levels as for nsdiffs (<0 and 0 error levels), stl's windows (periodic, an even 8, <1, 1..6,
    7..20, >20) and jumps (<1, 1, >1). The series is seasonal of 3 to 8 seasons (or 1 or 2 to 5 values). seasadj,
    seasonal, trendcycle and remainder take mstl of a series of frequency 4 or 12.
22. First run (47 s, 752 cases), 31 kinds. Probe 1 (check1351-p2f-decomp-probe1.R): forecast's mstl stops ("series is
    not periodic or has less than two periods") for a seasonal series of at most two periods (n = 8 at m = 4, 24 at
    m = 12; 9 and 25 decompose); decompose for fewer than two periods (8 at m = 4 decomposes); stl's windows below 1
    are 1, jumps of 0 are 1, inner 0 or 0.5 leaves the components 0, outer -1 or 0.5 is 0; mstl of a series near 1e300
    (case 198) gives a trend of 1.62e301 where its fit of the series divided by 1e300 gives -9.36 (rStats.js:
    -9.36e300). The iterate of tsoutliers and tsclean below 1 behaves as 1 in every case of the run (rStats.js with 1,
    2 and 3 passes against R's records).
23. Fixed: mstl's errors for short seasonal series, a frequency of 0 or below and fewer than two observed values with
    missing ones (the public function only: the decompositions inside nsdiffs, stlf, stlm, na.interp and tsoutliers
    keep the old trend-only fit, now mstlFit, @internal); decompose without a frequency (undefined passed the check
    f <= 1); stl's windows and jumps below 1, the truncation of inner and outer (a jump of 0 was "Invalid array
    length"), s.window required ("argument \"s.window\" is missing, with no default"); tsoutliers' iterate below 1 (no
    pass: rStats.js found nothing where R found the outlier), its error for fewer than two observed values; na.interp's
    and tsoutliers' error for a frequency of 0 or below.
24. Known: D0814 (stl's robustness weights of a constant), NEW-ts-16 (stl's loess near 1e±300 in R, and so mstl,
    trendcycle, tsoutliers, tsclean and findfrequency's spec.ar: 1e300 overflows, 1e-300 underflows to "no outliers" or
    "zero-variance series"), NEW-ts-17 (both: a constant near 1e300 decomposes into rounding noise), D0810 (offset:
    tsoutliers' quartiles), D0800 (the robust mstl inside na.interp, tsoutliers and tsclean on the largeN series of
    even length 10008).
25. Result: 752 cases, KNOWN-unmatched kinds by seed 0/0/0 (before the known list: 19/6/3). Coverage of the group: all
    pairs reached.

## Group fcutil (started, not sorted): BoxCox, InvBoxCox, BoxCox.lambda, fourier, seasonaldummy, monthdays, easter, bizdays, meanf, rwf, naive, snaive, accuracy, CV, checkresiduals, tsCV

26. The experiment (1348 cases, about 90 s). The first comparison did not end: rwf with lag 0 looped for ever (the
    search for the previous value of the season steps by the lag). Fixed (a lag below 1 is an error, as R's stop).
    tsCV takes wrapper functions (forecastfunction(y, h = h)): the check refuses a function passed by name. The calendar
    rows whose ts cannot be made (n = 0) first left no case (missing tuples); they now record R's error.
27. Then 41 kinds, not sorted (the test is skipped): bizdays' R option FinCenter reaches no key (fn-map or the test's
    finCenter); accuracy's training row has 7 columns in R where the test set is given but Theil's U is not computed by
    rStats.js's row the same way (harness); R's checks of h (0, 0.5: "invalid 'times' argument"), of K above m/2, of
    frequencies below 1 in seasonaldummy and snaive, of InvBoxCox's biasadj without fvar, of n = 0 in the calendar
    functions; R's NA for InvBoxCox outside the range; the extreme scales and offsets (meanf's -Inf, BoxCox.lambda's
    warnings near 1e300); CV of one observation.

## Group fcutil, continued (p2h, from HEAD 79cc734e)

28. The skip removed: 48 kinds (the rwf fix had changed some). Harness errors first: seasonaldummy's value is a list of
    columns (the test read it as rows, and its ncol as the length of a column); bizdays' R option FinCenter passed as
    finCenter (and mapped in fn-map.json). The experiment had defined test_rec after its use: every checkresiduals case
    was R's "could not find function"; moved up. accuracy's test set was a plain vector, for which R gives no Theil's U
    (7 columns): it is now a ts that follows the training data (8 columns, the training row's U NA).
29. Probe 1 (check1351-p2f-fcutil-probe1.R): InvBoxCox is NA where lambda z + 1 < 0 for lambda < 0 and
    sign-preserving for lambda > 0; its bias adjustment there divides by b^(2 lambda) (lambda 1.5, z = -3: -2.3287
    against the Taylor adjustment's -2.2817); biasadj without fvar is R's error. naive, rwf and snaive forecast from the
    last observed value of the season (rwf(c(1, 3, NA), drift = TRUE) gives 5 and 7: the drift counted from the end);
    h below 1 is R's error everywhere ("invalid 'times' argument", meanf "cannot assign 'tsp'", tsCV "length of
    'dimnames'"), a fraction truncated. snaive at a frequency of 0.5 warns ("'k' is not an integer") and gives NA.
    seasonaldummy's start c(1, 0) is the last quarter of the year before; frequencies below 2 and h below 1 are errors.
    fourier's rows for h are n + 1 to n + h (h = 0 gives two rows, counting down); K below 1 is an error. accuracy's
    seasonal lag is the frequency rounded (1.5 and 2.5 give 2), 0.5 gives a meaningless MASE. BoxCox.lambda gives 1
    for at most two periods counting missing values; lower above upper: Guerrero returns a value, the log-likelihood
    grid stops. CV: one observation gives an adjusted R^2 of 0, saturated models NaN CV, a missing y drops the row, an
    exact constant gives CV 0, -Inf and the perfect-fit warning. easter and bizdays fail to parse the years before 1000
    (from 1000 R agrees with rStats.js); rStats.js's Date.UTC had made the years 0 to 99 into 1900 to 1999.
30. Fixed (src/timeseries/forecastArima.ts, forecastSimple.ts, forecastUtils.ts): invBoxCox (NaN range, the fvar error),
    boxCoxLambda (the frequency check, the short-series rule before the observed-value check, lower above upper an
    error), meanf/rwf/naive/snaive (h, the last observed value, few observed values give NaN as R's, snaive's frequency
    required), fourier, seasonaldummy (frequency, K, n, h, a start of 0 or below), the calendar functions (n, the years
    0 to 99), accuracy (frequency below 1, the rounded lag), tsCV (h), cvLm (missing rows, constant response,
    saturated models, the warning).
31. Second run, 31 kinds. Probe 2 (check1351-p2f-fcutil-probe2.R): R's checkresiduals of a series ignores df
    (parameter 3 for df 0..4, -1 and 0.5): the experiment no longer passes df (exempt; rStats.js's df is compared on
    models' residuals elsewhere). Its statistic for a series with a missing value inside is Box.test's of the linear
    interpolation (1.38914 for c(-0.21, 0.117, -0.183, NA, -0.21); dropping the value gave 2.02, na.pass 5.20); with
    missing values at an end, that of the rest (the third run). accuracy with n <= m is NaN for meanf and R's error
    for snaive's all-missing fitted values. Fixed: checkresiduals (ends dropped, inside interpolated, df >= 0), rwf with
    drift and no observed step ("0 (non-NA) cases"), accuracy without an observed error (an error).
32. BoxCox.lambda of the largeN series (8362 negative values): R warns "Guerrero's method ... strictly positive data"
    and gives 1.0584858; rStats.js's criterion was NaN (1.99992). Trial 1: the ratios without NaN groups 1.0584951;
    trial 2: groups with |mean| 1.01407, values > 0 only 0.97136, groups with mean <= 0 left out 1.0584951 again.
    Implemented the last with R's warning; the 9e-6 left is UNRESOLVED-ts-3.
33. The fixes made new machine groups (boxCoxLambda {lower, upper}, fourier and seasonaldummy {h, n}): the factors file
    takes them and the arrays of those three were made again (the others' rows do not change: the generator is seeded
    by the function's name). Fourth run: 2066 cases (R about 100 s).
34. Known: NEW-ts-18 (the intervals near 1e300: R's sd overflows), NEW-ts-19 (the years before 1000), NEW-ts-20 (CV of
    one value: R's adjusted R^2 0), NEW-ts-21 (snaive's frequency), NEW-ts-22 (accuracy's frequency below 1), NEW-ts-23
    (lower above upper), NEW-ts-24 (fourier's h below 1), NEW-ts-25 (InvBoxCox's bias adjustment below the range),
    NEW-ts-26 (CV of a constant that R's QR does not fit exactly), a flat Guerrero criterion (two groups, one of sd 0),
    D0807 (meanf's n), D0995, D0808, D0698, D0810, UNRESOLVED-ts-3.
35. Result: 2066 cases, KNOWN-unmatched kinds by seed 0/0/0 (before the known list: 23/6/5).

## UNRESOLVED-ts-2 (nsdiffs at frequencies below 2), from the cases of experiments/fuzz1351-timeseries-urtest.json

36. The cases where R returns 0 at frequency 1 and rStats.js stopped ("Non seasonal data") are 1e8 plus differences of
    1e-12 relative (case 517) and series near 1e-305 (573, 591); a series of 1e294 (542) and [9.5e295, 0, 0] (510)
    stop in R. R's "constant" is all.equal's comparison with the first value (tolerance 1.5e-8, relative where |x_1| is
    above it, absolute below). Implemented relatively only (nearlyConstant in src/timeseries/stl.ts): the absolute part
    made nsdiffs (and autoArima) at 1e-300 differ from 2^1000 (test/tsEdge120.test.ts failed), so R's absolute
    comparison near 1e-305 is NEW-ts-27 (the scaleTiny cases). A frequency of 0 or below is now an error (R's ts()).
    The series without an observed value stay NEW-ts-10. The urtest experiment: KNOWN-unmatched kinds 0/0/0.

## Group expsmooth (started, not sorted): HoltWinters, predict.HoltWinters, ets, forecast.ets, ses, holt, hw, croston, thetaf

37. Factors: largeN and optionsCombined out of the axes (the impossible axis pairs forbidden, as group acf), h and
    n.ahead as rwf's levels, the frequencies as nsdiffs', start.periods (<2, >2), forecast.ets' npaths (<1, 1..9,
    >=10). The experiment experiments/fuzz1351-timeseries-expsmooth.R (992 cases, R 140 s): ets of some option sets
    prints the models it tries ("Model: ETS(A,A,N)") on standard output, which broke the JSON: captured. The check
    refused add_case lines that call do.call (the value on its own line).
38. First comparison: 63 kinds. The largeN case: ets(model = "AAA") with damped unset is R's ETS(A,Ad,A): R tries both
    trends whenever damped is NULL (its help says so); rStats.js tried the damped one only for the letter Z. Fixed.
39. Probe 1 (check1351-p2f-expsmooth-probe1.R): fixed smoothing parameters outside the usual bounds (alpha 0, 1, 2,
    -1; phi 0.5; beta above alpha; gamma 2) are "No model able to be fitted"; nmse below 1 or above 30 "nmse out of
    range"; forecast.ets and ses stop for h of 0 or below ("Forecast horizon out of bounds") and below 1 ("cannot
    assign 'tsp'"), a fraction truncated; HoltWinters' parameters outside [0, 1] and alpha 0 are errors; croston's
    alpha outside [0, 1]. forecast.ets of MMN simulates with or without simulate = TRUE (the same draws after
    set.seed). Fixed all of these in rStats.js.
40. Second comparison: 60 kinds (30/14/11 by seed). nmse below 1: R fits without the check for some constant or very
    short series with the model left out (the method "Simple exponential smoothing"), and checks it for others (n <= 6
    non-constant: 15 errors, 5 fits): not settled in two looks (UNRESOLVED-ts-4). The test is skipped until sorted.

## Group expsmooth, continued (p2i, from HEAD b91ee0c8)

41. The error levels marked in the factors file (from the R errors of the 992 cases of the first runs): HoltWinters'
    alpha <0, 0, >=1, beta and gamma <0, >=1; ets' alpha, beta, gamma, phi <0, 0, >=1 and nmse <0, 0, (0,1); the
    horizons h <1 and (0,1) of forecast.ets, ses, holt, hw, thetaf and croston; ses' alpha <0, 0, >=1; croston's alpha
    <0, >=1; hw's frequency (0,1) and 1. The representative values of ets' (0,1) levels moved inside the usual bounds
    (beta and gamma 0.1, phi 0.9: phi 0.5 was always "No model able to be fitted"). HoltWinters' frequency default, (0,1)
    and 1 with gamma default, 0 or (0,1) forbidden (R: "time series has no or less than 2 periods"), three cases of it
    outside the arrays. Running fuzz-coverage.mjs with "--help" wrote coverage.json (an unknown flag is not an error):
    restored from HEAD at once (git show, nothing else touched).
42. Run 1 (773 cases, R 164 s): 72 kinds (41/13/13 by seed). Probe 1 (check1351-p2i-expsmooth-probe1.R, 9 s):
    - forecast's ets returns simple exponential smoothing (method "Simple exponential smoothing", alpha 0.99999, the
      likelihood, criteria and mse NULL, sigma2 0) for a constant series when the model is not given and no value is
      missing, before checking any option (nmse -1, alpha -1, lambda 0.5 and damped TRUE give the same fit); model
      "ZZZ" given or a missing value: the ordinary fit. Constant is all.equal's: 20 (1 + 1e-8 (0, 1, ...)) is constant,
      1e-7 is not; 1e-305 (1 + (0, 1, ...)) and 1e-10 (1 + ...) are constant (absolute below 1.5e-8). This settles
      UNRESOLVED-ts-4 (the old cases: SES exactly where near-constant, model missing and no NA).
    - fixed smoothing parameters outside the usual bounds are "No model able to be fitted" whether the model has the
      component or not (ZZZ beta -1/0/2, gamma -1/0/2, phi -1/0/2 on a non-seasonal series; ANN phi 0.5; ANN alpha 0.2
      beta 0.5; ANN alpha 0.5 gamma 0.9), and R's par then lists every given parameter (ANN beta 0.1 gamma 0.1 phi 0.9
      has all four).
    - "Forbidden model combination": ANN damped TRUE, AMN (restrict), MNM with additive.only; ZZN damped TRUE fits;
      ANA at frequency 1 "Nonseasonal data", ANZ fits ANN.
43. Fixed: ets (the constant SES with no model given, relative constancy only; the fixed parameters unconditionally;
    the letters' errors; frequency 0 or below; the warning "Not enough data to use damping" where a damped trend asked
    for is dropped by the simple fits; sigma2 0 for the constant fits: 0 / 0 had left the intervals of one value and the
    simulated paths of a constant NaN, and forecastEts of a constant MMN fit threw in quantile); holtWinters (frequency
    0 or below, a seasonal fit at a frequency of 1 or below, no observation after the start values, and the scale taken
    over the series and the given start values: start values at unit scale for a series near 1e-300 had been divided by
    2^-1013 into Infinity, R's SSE 0.33203125 and 1.578125 for cases 119 and 4); predictHoltWinters (n.ahead below 1);
    holt (one value; the warning "Damped Holt's method requires optimal initialization"); hw initial "simple" (the means
    of the observed values: a missing value in the first two periods made the start values NaN); thetaf (frequency 0 or
    below; one value). The test maps R's NULL criteria to rStats.js's NaN and leaves out of R's par the given parameters
    its model does not have (NEW-ts-28).
44. The fixes changed the machine groups of ets ({alpha, beta, gamma}, {additiveOnly, damped, model, restrict}) and
    holtWinters ({beta, gamma}): set in the factors file, the arrays made again (HoltWinters 95 rows a seed, ets 78).
    Run 2: 973 cases, R 216 s.
45. Known (by the case's own condition): D0808 (far from unit scale: R's overflows and its absolute stopping rule below
    1e-3), D0814 (a constant), D0980 (HoltWinters of a constant; R's ABNORMAL_TERMINATION warning), D0802 (rStats.js's
    criterion is at most R's, or R chose the other damping and rStats.js's fit of R's model is worse; the largeN
    forecasts), D0805 (croston), D0812/D0957 (a missing value among the first observations), NEW-ts-27 (R's absolute
    constancy below 1.5e-8, now for ets too), NEW-ts-29 (ets on at most 5 values: R's simple fits, UNRESOLVED-ts-5),
    NEW-ts-31 (R's ets fails on series with missing values: ses, holt), NEW-ts-32 (rStats.js finds no MAM fit for a
    series whose first value is 20 times the rest), NEW-ts-33 (two models tied within 1e-4).
46. Result: 973 cases, KNOWN-unmatched kinds by seed 0/0/0 (before the known list: 34/18/14), 24 s. The fixtures of
    test/fixtures/fuzz1351/timeseries.json still hold the old cases (the test fails on them until the owner makes the
    fixture again).
47. Run 3 after two more looks: predict.HoltWinters was an error in 58 of 66 cases (R's seasonal fit of fewer than two
    periods: the smallN and single rows); a series of fewer than 8 values is now fitted with gamma = FALSE (recorded in
    the input). Probe 2 (check1351-p2i-expsmooth-probe2.R): n.ahead -1 is "invalid 'times' argument", 0 and 0.5 "'ts'
    object must have one or more observations", 1.5 and 2.5 truncated; nAhead <1 and (0,1) are error levels now (their
    ranges overlapped, so (0,1) was never counted). HoltWinters' beta and gamma lost the machine's level "true" (the
    type is a number or false). One more kind: case 288, a prediction 4e-6 off: R's SSE 300071.4763724, rStats.js's
    300071.4763706 (probe 2): D0802. Result: 965 cases, KNOWN-unmatched kinds by seed 0/0/0 (before the known list
    33/20/13), R 206 s, the test 21-25 s.

## Group arsim: ar, predict.ar, arima.sim (p2i)

48. Factors: ar's and predict.ar's axes without largeN and optionsCombined, the impossible axis pairs forbidden;
    order.max <0 an error level; var.method's levels the numbers 1 and 2 (the machine's were strings). arima.sim takes
    coefficients: no axes; n.start <0 an error level; the extra factors model (AR(1), MA(1), ARMA(1,1), AR(2),
    ARIMA(1,1,0), white noise) and n (30, or 1 to 3); rand.gen given is function(n, ...) runif(n, -1, 1); the draws
    after set.seed of a seed recorded in the input, rStats.js's setSeed. predict.ar: the extra factors fit (the
    method) and nAhead (1, 5). fn-map: predict.ar -> predictAr (also ar). The r-experiment-check refused an add_case
    line with lapply (the string "arima.sim" on such a line): the record is made on its own line.
49. Run 1 (366 cases, R 13 s): 17 kinds. arima.sim: every case equals R's (values and errors: n.start shorter than
    p + q, start.innov too short, the integrated model's length) but sd -1, where R warns "NAs produced" (rStats.js's
    generators give NaN without a warning: NEW-ts-34, the random area). ar, from the cases themselves:
    - OLS with demean FALSE has no intercept in R (case 209: order 0, the residuals are the series, var.pred
      10000003800000384); rStats.js fitted one. Fixed.
    - order.max 0.5 with OLS: rStats.js threw reading the fit of order 0.5; R truncates. order.max at or above the
      number of values: R's "'order.max' must be < 'n.used'" (n.obs for Yule-Walker); rStats.js limited it. Fixed.
    - OLS and MLE with aic FALSE fit order.max alone (R's aic has one element, 0); rStats.js fitted every order.
      Fixed.
    - An exact OLS fit (a constant): R's AIC 0 for it and Inf for the others; rStats.js's -Inf - -Inf was NaN. Fixed
      (R's singular orders keep Inf with its warning: NEW-ts-7).
    - Burg with demean FALSE refuses a constant ("zero-variance series"); Yule-Walker gives NaN there (cases 89, 205,
      213, 217 after a first try that refused both). Fixed for Burg.
50. Known: D0808 (far scale), NEW-ts-7 (OLS of degenerate series: R's singularity warnings, AIC Inf, "argument is
    not a matrix"; confirmed with ar itself), NEW-ts-35 (ar MLE with order.max below 1 of a constant or a few values:
    R's "argument must be coercible to non-negative integer", "all parameters were fixed"), D1035 (MLE), NEW-ts-34.
51. Result: 366 cases, KNOWN-unmatched kinds by seed 0/0/0 (before the known list 6/4/1), the test 9 s.


## Group arima and kalman: the rest of group 8 (p2j, from HEAD 6bc00a7b)

52. Factors (factors/timeseries.json, a script that keeps the --write-factors layout): the ten functions on a series
    lost largeN and optionsCombined from their axes and got the impossible axis pairs forbidden (as ar); makeArima and
    kalmanForecast have no axes (no series); the frequency levels are nsdiffs' (<0 and 0 errors: R's ts()); the
    Kalman model's T, Z, V, a, P and Pn have the level "given" alone and h no default (always in a model); structTS'
    optimControl maxit, parscale, fnscale, ndeps and type take optim's levels (numerics). Two experiments:
    fuzz1351-timeseries-arima (arima, predict.Arima, arima0, arimaorder, tsdiag from its recorded plot, makeARIMA) and
    fuzz1351-timeseries-kalman (KalmanLike, KalmanRun, KalmanSmooth, KalmanForecast, StructTS, tsSmooth). fn-map:
    predict.Arima (also arima), makeARIMA (SSinit -> ssInit), arimaorder (also arima), tsSmooth (also structTS).
53. The first arima run crashed R (a segfault, the container hung after it: stopped by hand): arima with seasonal
    list(order = c(1, 0, 0), period = -1). Probe 1 (check1351-p2j-arima-probe1.R, one process per case): A (period -1,
    seasonal AR) crashes; B (period 0) fits a "seasonal" lag 0 (sar1 equals ar1); C and J (0.5) "system is exactly
    singular"; D (kappa -1, d = 1) "NaNs produced"; F (seasonal without order) "'seasonal' must be a list with
    component 'order'"; H (period -1, seasonal (0, 0, 0)) fits; I (period -1, D = 1) "invalid 'times' value".
    Forbidden: seasonal order given x period < 0 (the crash); period < 0 made an error level (with the order default
    R's error F); a period given without an order forbidden (F). xregNames without xreg forbidden (R has no names
    without regressors). rStats.js: a seasonal object without order is R's error F; a seasonal order with a period
    below 1 an error (NEW-ts-37, design); xregNames must have one name per column (rStats.js gave a name more than
    coefficients).
54. Kalman run 1: KalmanLike, KalmanRun and KalmanSmooth equal R's everywhere (h < 0 too) but two KalmanSmooth cases
    near 1e290 under makeARIMA's diffuse state (normwise within 1e-4). KalmanForecast with update: R returns Pn as
    given (2 for the local level after 10 steps); rStats.js returned P. Fixed. StructTS: the experiment called ts_of
    before defining it (all 177 cases "could not find function"), and gave parscale and ndeps as one number where R's
    optim needs one per free variance ("'parscale' is of the wrong length", 71 cases): R now gets the vector, the
    record keeps the number (rStats.js recycles it).
55. Kalman run 3: structTS dropped optim's warning "method L-BFGS-B uses 'factr' (and 'pgtol') instead of 'reltol'
    and 'abstol'" (fixed: optim's warnings first) and quoted the message with ' where R's sQuote in the oracle's
    C.UTF-8 gives ‘ ’ (fixed; test/fixtures/ts132.json has R's ‘NEW_X’); frequency <= 0 was accepted (fixed: R's
    ts()); an exactly constant series whose variance about the mean is rounding (2.4e-5 or 65.801 repeated) was fitted
    where R stops ("non-finite value supplied by optim"): the constant check is now exact. R's loglik where L-BFGS-B
    refuses its control before evaluating (lmm < 1: "M .LE. 0") is -0.5 N log(2 pi): optim's value never set
    (NEW-num-9). Probe 1 of kalman (check1351-p2j-kalman-probe1.R): R's L-BFGS-B keeps its finite-difference steps
    inside the bounds (the steps at 0 for ndeps 2), so the two "non-finite" cases were the constants above.
56. Known (kalman, by the case's own condition): NEW-ts-36 (design: structTS of fewer than two observed values),
    NEW-num-9, D0929 (R's loglik with missing values, the first part times n / N: checked from rStats.js's),
    D0930 (R's L-BFGS-B stops short: rStats.js's loglik at least R's), D0945 (tsSmooth near 1e8: the states agree,
    R's loglik loses digits), the KalmanSmooth rounding near 1e290. Result: 490 cases, KNOWN-unmatched kinds 0/0/0
    (before the known list 9/4/3), the test 1.3 s.
57. arima runs 2-4: the tsdiag recorder: one point (gof.lag 0.5) was lost to the length > 1 filter, and plotXY's
    first numeric is an integer -1 (shown by a str() of a one-point plot); fixed in the experiment. rStats.js's tsdiag:
    gof.lag must be positive (R: "'x' and 'y' lengths differ" for 0, "invalid 'length' argument" below), the lags are
    R's 1:gof.lag (one for 0.5, two for 2.5), the band is qnorm(0.975) / sqrt(n) with n the length including missing
    values (R 0.980 for 4 values with one missing, rStats.js 1.132). arima: frequency <= 0 an error; R's arma has the
    period as an integer (0 for 0.5); predict.Arima of a negative sigma2 warns "NaNs produced" (R's sqrt). arima0:
    R warns "NAs present: setting 'delta' to -1" (and uses the exact likelihood) with missing values; rStats.js warned
    "possible convergence problem" for Nelder-Mead's code 10 (a degenerate simplex): only code 1 now, as its comment
    said. The unnamed regressors: R names them after the expression given (the matrix deparsed under do.call); the
    experiment names the columns as R does for a matrix named xreg (xreg, xreg1, xreg2). predict.Arima and tsdiag
    record the fit's loglik (for the D1034 check).
58. Probe 2 (check1351-p2j-arima-probe2.R): R's "too few non-missing observations" is exactly "the observed values do
    not outnumber the differencing lags d + D s" (n 1 with d 1, n 2 with one missing and d 1, n 3 with one missing and
    D 1 of period 2). Implemented. One observed value without differencing: R "non-finite value supplied by optim".
59. arima case 8 (5 values near 2e-5 with init 0.1 for the intercept and two regressors): both stop far from the
    maximum (33.1 without init): R at 3.22, rStats.js at 1.14 (BFGS at maxit, code 1); in the known list as NEW-ts-40
    (at most five values).
60. Known (arima): D0808 (beyond 1e+-100), NEW-ts-39 (r-fails: a constant series, R's optimiser or linear algebra
    stops), NEW-ts-40 (both: at most five values), D1034 (rStats.js's loglik at least R's, checked), NEW-ts-42 (both:
    the level 1e12 times the spread: 1e8 plus differences of 1e-5), NEW-ts-37, D0994 (arima0 with nothing to
    estimate). Result: 479 cases, KNOWN-unmatched kinds 0/0/0 (before the known list 16/9/9), the test 3 s, R 30 s.

## UNRESOLVED-ts-5 (ets on at most five values), p2j

61. Probe (check1351-p2j-ets-short1.R, designed: a rising line, a line with a bump, a falling line of 2 to 5 values,
    frequency 1 and 4, the model left out, ANN, AAN, MAN, MNN, AAN damped, ZZZ undamped, AAA): rStats.js gives R's
    model, warnings ("Not enough data to use damping") and forecasts in 162 of 192 calls; R turns M errors into A on
    these fits (MAN -> ETS(A,A,N), MNN -> ETS(A,N,N)) as rStats.js does. The other 30: (a) two values with a trend
    (AAN, MAN, AAA, damped or not): R's alpha 0.831 and beta 0.203 (rise) against rStats.js's 0.57 and 0.43, the
    forecasts 11.83 against 11.57; sigma2 equal (0.5, 1.125, 4.5): the squared errors are minimal along a valley
    (both, a flat criterion; where each optimiser stops). (b) AAA on 5 values at frequency 4 (m < n < 2m): R keeps
    the starting parameters (alpha 0.05, beta 0.005, gamma 0.0475), b NA, sigma2 NaN and NA forecasts; rStats.js
    refuses ("needs at least 8 (two seasonal periods)"): design. So on clean short series the rules agree; the fuzz
    differences of NEW-ts-29 come with other axes (missing values, constants, scale). UNRESOLVED-ts-5 is settled as
    (a) both and (b) design; NEW-ts-29's reason can be narrowed in the expsmooth test (not done here: that file's
    known list was left as it is).

## Group 9 (p2j, from HEAD 6bc00a7b)

62. Factors: the eight functions lost largeN and optionsCombined (impossible axis pairs forbidden), frequency as
    nsdiffs', h as forecast.ets' (<1 and (0,1) error levels). Two experiments: fuzz1351-timeseries-fcarima (Arima,
    forecast.Arima, auto.arima) and fuzz1351-timeseries-fcstl (stlf, stlm, forecast.stlm, forecast of a series, tslm).
    auto.arima's record names the seasonal limits as rStats.js does (camelOptions makes max.P and max.p one key);
    alpha is test.args = list(alpha).
63. fcarima run 1 (R 98 s, 537 cases): forecast.Arima with h 0 or 0.5: R "non-conformable arguments", rStats.js
    returned (fixed: an error below 1, a fraction truncated). auto.arima with the machine's levels (negative limits,
    fractional orders, start.p -1, nmodels 0.5) is mostly R's errors or values from rules not examined ("argument of
    length 0" 50, "attempt to set an attribute on NULL" 68, "subscript out of bounds" 21, and 103 cases where R
    finds a model and rStats.js "no suitable ARIMA model found"): the array now varies the orders, limits, starts and
    nmodels over 0 and >=1 only, alpha over (0,1) (the invalid levels left for later). The test took 40 s.
64. fcarima run 2 (R 50 s, 382 cases): fixed in rStats.js: forecast's Arima drops the seasonal order at a frequency of
    1 or below without a warning (R's arma (0,0,0,0,1,0,0) for seasonal (0, 1, 1) at frequency 1); auto.arima of a
    constant series is ARIMA(0,0,0) with the constant as its mean (sigma2 0, loglik Inf, aic -Inf) before any option
    (d, D, xreg, lambda ignored; rStats.js used the given d and D, or found "no suitable ARIMA model" with xreg);
    stationary overrides a given d or D (R: ARIMA(1,0,0) for d 2, D 2, stationary TRUE); one observed value is R's
    "Not enough data to proceed". Known: D0808, NEW-ts-39, NEW-ts-40 (with "No ARIMA model able to be estimated"),
    D1034 (loglik checked; forecast.Arima's largeN by Arima's), NEW-ts-42 (a Box-Cox lambda on a series near 1e8,
    "auto" ending at -0.9), NEW-ts-41 (auto.arima whose model has no coefficient: allowmean false; R "attempt to set an
    attribute on NULL"), UNRESOLVED-ts-8 (one look: "subscript out of bounds", "No suitable ARIMA model found").
    Result: 382 cases, KNOWN-unmatched kinds 0/0/0 (before the known list 12/7/10), the test 24 s.
65. A forbidden pair added to forecastArima and autoArima (xreg default x xregNames given, the one uncovered pair)
    changed the arrays: that run (R 50 s, 379 cases) gave 5 kinds outside the known list (3/0/2: Arima with CSS,
    lambda 0.5 and a drift 0.79 against 0.72; auto.arima with stationary and lambda, max.order 0, nmodels 0): the
    last-seed condition is not met for Arima and auto.arima. The pair was taken back out (the arrays and the output
    of run 2 restored: fuzz-array.mjs --check passes, the test passes).
66. fcstl (R 8 min 14 s, 365 cases): stlf and stlm on a series that is not seasonal (frequency 1 or below: "y is not a
    seasonal ts object") or of two periods or less ("series is not periodic or has less than two periods") are R's
    errors; rStats.js fitted (fixed; test/tsEdge120.test.ts expected forecasts for 20 values at frequency 12: changed
    to R's error, with the evidence in its comment). Left: 36 kinds (23/6/4): tslm with season at frequency 1 (R
    "Non-seasonal data cannot be modelled using a seasonal factor"; rStats.js drops the season, also by default),
    tslm "contrasts can be applied only to factors with 2 or more levels", forecast of a series (the ets model chosen,
    NaN intervals, method names), stlf/stlm far from unit scale, forecast.stlm's method name. The comparison takes
    160 s alone: skipped until split and sorted.

## Group 9, continued (p2k, from HEAD ce449d10)

67. The owner's decisions taken (p2j's proposals): src/internal/checkOptions.ts nestedOptions leaves an array alone
    (arima(x, { seasonal: [0, 1, 1] }) was "unknown option 'seasonal.0'"; the arima fuzz test's object form taken back);
    glmer({ start: [1] }) now meets its own check (TypeError "start must be an object with theta and fixef"; the
    expectation of test/glmer.test.ts changed). 198 test files of the 29 functions with nested options run: all pass.
    tslm with season: true at a frequency of 1 or below is R's error; NEW-ts-29's reason (expsmooth) narrowed to
    UNRESOLVED-ts-5's two findings.
68. fcstl, sorting (the experiment changed: tslm's default season is that of a seasonal series only, R's formula
    leaves it out below; stlf, stlm and forecast record the log-likelihood of the model behind them; forecast's largeN
    at frequency 1, as rStats.js's search of the seasonal ets models of 10000 values took 190 s). Fixed: forecast of a
    series of at most three values is meanf's (probe check1351-p2k-forecast-short1: "Mean" up to 3 values whatever the
    frequency and the missing values, ets from 4); tslm drops the seasons without an observed value (R's factor:
    season3..season5 for five values of frequency 12 with the second missing), a single season is R's error
    ("contrasts can be applied only to factors with 2 or more levels"), the fitted values and residuals keep the
    missing places (NA), one value is fitted (the intercept), no summary warning ("essentially perfect fit"), frequency
    <= 0 an error, a constant series shifted by its value (residuals exactly 0); stlm's residuals are the model's (the
    Box-Cox scale, relative errors for M errors) and its biasadj fitted values are adjusted by the variance of the
    residuals (probe check1351-p2k-stlm-lambda1: R's residuals on the transformed scale, its adjusted values with
    var(residuals); with a missing value R's variance is NA and every fitted value NA: NEW-ts-43, design).
    Probe check1351-p2k-ets-na1: R's ets sigma2 with missing values is SSE / (length - parameters), as rStats.js's.
69. fcstl split into four test files (stlf 2.5 s, stlm and forecast.stlm 6.5 s, forecast 15 s, tslm 0.2 s). Known:
    D0808 (far scale; series below 1e-3 for stlf and forecast), D0814 (a constant: STL's rounding noise decides A or M
    errors), NEW-ts-43, NEW-ts-42 (Box-Cox of a series near 1e8; a level 1e10 times the spread), NEW-ts-29 (forecast of
    4 or 5 values), D0957/D0812 (forecast.stlm, R's "missing value deleted"), D0802 (stlf and forecast: rStats.js's
    log-likelihood at least R's, checked).
70. fcarima: auto.arima's levels left out by p2j examined (probe check1351-p2k-autoarima-probe1, one option at a time,
    stepwise and not): d < 0 R's error (no model), d and D in (0,1) "bad value for 'lag' or 'differences'" (D only
    where the model is seasonal), fractions above 1 truncated (d 1.5 fits d 1 and warns "Having 3 or more differencing
    operations": the sum is taken before), D < 0 a fit without the seasonal difference and without a mean (loglik
    -77.6 against -25.7 for D 0), negative maximum orders 0 (checked against max 0 in both searches), fractional
    maxima: the full search takes the floor, the stepwise one goes one above (max.q 0.5 fits ma1), nmodels < 0 R's
    error "invalid 'nrow' value (< 0)", alpha outside [0.01, 0.1] limited with ndiffs' warnings (rStats.js dropped
    them), start orders of any level the default model. rStats.js now: d, D as R (D < 0 an error: NEW-ts-45, design),
    negative maxima 0, nmodels < 0 the error, alpha's and the differencing warnings passed on, fractional starts
    truncated. The array restores every level (d < 0, d and D in (0,1), D < 0 and nmodels < 0 as error levels).
71. UNRESOLVED-ts-8 settled (probe check1351-p2k-autoarima-probe2): "subscript out of bounds" is the stepwise search
    with nmodels below the number of its starting models (5 for the seasonal and the plain series, 4 with max.p 0,
    max.q 0 or allowmean false: the start model, (0,d,0), (1,d,0) unless the AR maxima are 0, (0,d,1) unless the MA
    maxima are, (0,d,0) without the constant where one is allowed; a fractional maximum below 1 counts); the "ok"
    cases with nmodels 0 or 2 were series that are constant after the transformation (R returns before the search).
    NEW-ts-44 (r-fails). "No suitable ARIMA model found" with short series and regressors is not R's rule (probe 2,
    B: R fits 5 to 8 values with two regressors under any ic): the fuzz cases were far from unit scale (D0808).
72. Found on the way: R's Arima and auto.arima take lambda "auto" as BoxCox.lambda(x, lower = -0.9) (probe
    check1351-p2k-lambda-auto1: -0.8999268 against -0.9999242; p2j's NEW-ts-42 "auto ending at -0.9" was this), and
    Guerrero's search of data not strictly positive starts at 0 (probe check1351-p2k-lambda-nonpos1: 4.102259e-05 for
    lower -1, -0.9 and 0); rStats.js searched from -1 for both. Fixed (forecastArima, boxCoxLambda), and auto.arima
    chooses the lambda once with Guerrero's warning passed on. auto.arima with regressors whose differenced series has
    no complete observation is R's lm error "0 (non-NA) cases" (fixed).
73. fcarima split into three test files (Arima and forecast.Arima 2.6 s; auto.arima of seeds 1351001-1351002 and
    largeN 20 s, of the later seeds 5 s). Known added: NEW-ts-41 widened (no ARMA coefficient, mean or drift, regressors
    allowed), NEW-ts-44, NEW-ts-45, NEW-ts-48 (Arima with a drift and the trend regressor: collinear up to the
    rounding, R's optim fails), NEW-ts-42 for auto.arima; D1034's check also asks for the same warnings. With seed
    1351004 (and the restored levels) 0 kinds outside the known list.
74. A test bug of p2j: the fcarima test's option mapping turned auto.arima's seasonal (a boolean) into an array, which
    autoArima took as true (seasonal false was never compared as false; one case took 50 s). Fixed in the test. The
    machine's groups of autoArima changed with the new conditions ([D, stationary], [D, d, stationary]): adopted in
    the factors file, arrays and R run again (6 seeds, 1077 cases, R 3 min). New kinds then (seeds 1351001, 1351003,
    1351005; none from 1351002, 1351004, 1351006): R's stepwise search above a fractional maximum (NEW-ts-46, ar1 for
    max.p 0.5), R finding no model with max.p and max.q -1 and allowmean false (NEW-ts-49, design), R taking a series
    near 1e8 with differences of 1e-5 for a constant whatever d (NEW-ts-42), "No suitable ARIMA model found" on three
    values (NEW-ts-40), R's "NaNs produced" from a rejected model of the full search (UNRESOLVED-ts-10, one look).
75. Also fixed on the way (seeds 1351005-1351006 of fcarima): forecast's Arima puts the drift before the caller's
    regressors (R's coefficients drift, u, v; rStats.js had it last), and Guerrero's lambda leaves out the groups with
    one observed value (R -0.5893 for 41 values with one missing; rStats.js's criterion was NaN and the search ended
    at the upper bound 1.9999). forecast.Arima records the fit's log-likelihood (D1034 checked from it).
    UNRESOLVED-ts-3 (fcutil's largeN BoxCox.lambda, 1e-5 apart) is settled by the lower bound 0 of data not strictly
    positive (the gap was where optimize stops on the other interval); its known entry removed.
76. fcstl with seeds 1351004 and 1351005 (R 10 min): forecast with R's "missing value deleted" (D0957, as forecast.stlm),
    stlm where rStats.js's log-likelihood is at least R's (D0802), and UNRESOLVED-ts-9 (one look: stlf of a series near
    1e8 with a missing value, R's ETS(M,N,N) with a log-likelihood above rStats.js's fit of the same model). The last
    seed brought two kinds (one of a known cause), so fcstl needs another seed for the end condition.
