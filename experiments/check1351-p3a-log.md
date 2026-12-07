# 1.35.1 P3a: distributions and descriptive statistics again, on covering arrays (log)

The trial and error of P3 for `/distributions` and `/descriptive` (briefs/check-1.35.1.ja.md section 5, step 4), in
the order it happened, the misses included. The report is briefs/check-1.35.1/p3a-done.ja.md.

## 1. Set-up (2026-12-04)

- Base ac340716 (dev/check-1.35.1). The time series agent (p2h) works in the same tree; its files are not touched.
- Factors: every distribution function gets axes [] (axesEdited): the functions are elementwise in their points and
  parameters, so the axes of samples do not apply (as the special functions in P2). The classes of the points and of
  the positional parameters are extra factors of the arrays. RNGkind's literal level "default" (the value "default"
  of kind and sampleKind) had the same name as the absent level "default": renamed "\"default\"" (edited).
- Three experiments for the distributions:
  - `fuzz1351-distributions-dpq`: d/p/q of R's 20 families (59 functions), seeds 1351011 to 1351013 (1.34.1's
    fuzz135-descdist drew without a covering array). 10709 cases.
  - `fuzz1351-distributions-misc`: dmultinom, pbirthday, qbirthday, psmirnov, qsmirnov, and mvtnorm's pmvnorm, pmvt,
    qmvnorm, qmvt (pbvnorm as pmvnorm in two dimensions).
  - `fuzz1351-distributions-random`: the r functions of the families, rmultinom, sample, sample.int, r2dtable,
    rsmirnov, MASS's mvrnorm, rWishart, set.seed, RNGkind, .Random.seed (read and written).
- Not possible within the experiments' rules: extraDistr (dinvgamma, dkumar, dlaplace, dpareto, dtriang and their r
  functions) is not a reference package of scripts/r-experiment-check.mjs, nor is parallel (nextRNGStream,
  nextRNGSubStream), nor tidyr (pivotLonger, pivotWider). Left for the owner's decision (the report).

## 2. fuzz1351-distributions-dpq, seeds 1351011 to 1351013

- First run (756 s, 10709 cases): 112 kinds; with 1.34.1's KNOWN copied (same conditions) 36 kinds unknown, new per seed
  24 / 6 / 6. 1.34.1's central qt df < 1 (D1023) and central qbeta (D0404) are not reached by these arrays: dropped.
- rStats.js values of the discrete quantiles computed with the source (esbuild bundle in the job's tmp): qsignrank
  n = 755 at log p -351.797, -26.4075, -28.5997: 9357, 101924, 100140 (R 0, 101923, 100135); qwilcox (53, 122) upper log:
  6433, 5646, 6466, 5396; qwilcox (21, 117): 104 (R 0); qwilcox (11, 116) upper p 1.8e-38: 1276 (R 1273); qhyper
  (12.25, 2341017551, 213980) upper log p -34.34: 4 (R 12).
- Probe 1 (experiments/check1351-p3a-dpq-probe1.{R,txt}, R's own p functions at the quantiles of both): every one of
  rStats.js's discrete quantiles above is bracketed by R's psignrank / pwilcox / phyper, R's are not. Also: pbeta(x, 0, 0)
  is 0.5 below 0 and pbeta(-Inf, 0, 3) is 1 (D0359); df(Inf, 0.5, 0.003) NaN; dweibull(1e300, 200) NaN; the noncentral
  dbeta at 1 with shape2 1.2e69 NaN, the central one 0; qgamma(0 or 1, shape, scale <= 0) gives 0 / Inf; qhyper at log
  p = -Inf NaN (qbinom and qpois give the ends); dnbinom(1e-9, size = 0) NaN.
- mpmath (experiments/check1351-p3a-dpq-mpmath1.py: 60 and 120 digits, pf also at 400 and 800; values at the exact doubles):
  dlnorm(5427558.721880707, 15.507, 5.0248973181253529e-253): log x - meanlog = -1.0205e-17, density 1.5e-89556081697093514637272... (R 1.46e245, rStats.js 0);
  dlnorm(2.275045381235993, 0.822, 5.1627e-19): 5.5717168357482183e-257 (R 3.4e17, rStats.js the same);
  plnorm(0.056983131132034036, -2.865, 4.34e-238): 1 (R 0.5); plnorm(1.8663786452864723, 0.624, 4.51e-39): 8.4e-8188839562352687201473018201778219286817341 (R 0.5);
  plnorm(1.6193097853019272, 0.482, 0): log q - meanlog = -3.7638e-17, so 0 (R 0, rStats.js 1: fixed, below);
  dgamma(2.2250738585072014e-308, 4.4979588656557892e-278, rate = 3.3765478585210137e-54) = 2.0214874434206255e30 (R 0);
  pf(1e300, 16.653, 8.7923229954729006e-117, log.p = TRUE) = -261.05668711329752 (800 digits; 400 digits loses it; R 0);
  dhyper(1, 412141592897, 7, 1, log = TRUE) = -1.69844541792945251e-11 (R 4e-6 relative off);
  qt(-468.09161358237088, 1.66, log.p = TRUE) = -1.6957486969319095e122 (R -1.7025e122);
  df(1e300, 6.1354610471641249e-117, 4.4829263209672641e-273, log = TRUE) = -1318.5741294363168 (R -Inf);
  dlogis(2.0491649721193292e-185, 0, 2.4141456620011295e-188) = 9.5767931725298609e-182 (R 0);
  pweibull(1e300, 2.2642753398370728e-89, 2.3652828355648362e-267, lower.tail = FALSE, log.p = TRUE) = -1 (R -Inf).
  rStats.js agrees with every one of these to the test's tolerance.
- The sdlog 0 cases: plnorm with sdlog = 0 compared Math.log(q) with meanlog. V8's log of 1.6193097853019272 rounds to
  0.482 (glibc's to the double below), so rStats.js gave 1 where the double q is below exp(meanlog). Fixed: log q -
  meanlog in double-double (zOf's ddLog). Six other cases (922.41939924003941 at 6.827, ...) then became 0 where R gives 1:
  mpmath puts each q below exp(meanlog) (log q - meanlog from -1.6e-17 to -8.3e-17), so 0 is right and R's rounded log
  decides wrongly there (NEW-dist-7).
- The noncentral dbeta with ncp 1e177: R NaN; rStats.js -1.4694482325300995e176 at x = 0.75 (log), which is the
  Poisson mixture's -ncp (1 - x) / 2 = -1.469448232529669e176 to 3e-12 (checked at ncp 1e3 to 1e300 against that
  limit; also pbeta, df and dchisq).
- After the KNOWN of the report (each with its D number or NEW-dist-n and a narrow condition): 0 unknown kinds in all three
  seeds. A fourth seed 1351014 added to check the end condition.

## 3. fuzz1351-distributions-dpq, seed 1351014 (the fourth), and 1351015 (taken over by p3c)

- The run of the four seeds (1524 s, 14294 cases) left 11 unknown cases, all in seed 1351014, in 10 functions.
- Probe 1 (experiments/check1351-p3c-dpq-probe1.{R,txt}): R counts 1e-9 (the double) as the integer 0 in dnbinom, dpois
  and dbinom and 1e-9 (1 + 2^-50) as not (rStats.js's nonInt the same); dnbinom(1e-9, 1.01e-199, mu = 8.46e234, log)
  -Inf; pgamma(50, Inf, rate = 2.1e-159, lower.tail = FALSE) NaN (1 with rate 1); qgamma(0.912, 9.28e-158, scale =
  1.31e17, lower.tail = FALSE) 2.2250738585072014e-308 (0 at scale 1); df(c(Inf, 2.15e-218), 6.58e121, 2.31e-216) NaN,
  -Inf with log; the noncentral dbeta NaN from ncp = 1e10 at x = 1 and 0.5; qchisq(c(-Inf, 0), -3.622, log.p) 0 Inf;
  dlnorm(1e300, 11.927, 8.99e52, log) -Inf; qcauchy(-1072.05, 0, 1.03e-188, log.p) -Inf; dgamma(7.98e-282, 1.45e-120,
  scale 9.56e-285) 0 but -463.595 with log.
- mpmath (experiments/check1351-p3c-dpq-mpmath1.{py,txt}, 300 and 600 digits): every rStats.js value agrees except one:
  df(2.1459955977858654e-218, 6.58e121, 2.31e-216, log) -49.844503741695551 where rStats.js gave 3.99. The cause: in the
  small-shape branch of fDensity, log p came from the double-double p = 1 - q, which resolves q (1.6e-120) only to 1e-32
  absolute, so (m/2 - 1) log p was 0 for -54. Fixed (src/distributions/f.ts): log p = -q where q < 1e-20 (and log q = -p
  likewise). 80 digits had given +2.2e43 there (the terms cancel from 1e124): 300 digits are needed.
- KNOWN for the rest, each with its condition: NEW-dist-12 (dlnorm, x sdlog overflows), D0279 (pcauchy), D0049's kind
  (qcauchy), NEW-dist-8 widened (dgamma, shape < 1e-100, R 0 where its log is finite), D0419's kind (pgamma shape Inf,
  rate < 1), NEW-dist-13 (qgamma DBL_MIN), D0476's kind (qchisq df < 0), D0197's kind (df, df1 > 1e100 or df2 < 1e-100,
  R NaN), NEW-dist-2 widened (ncp >= 1e10, R NaN), NEW-dist-11's kind (dnbinom, size < 1e-100 and mu > 1e100).
- Since 1351014 had new kinds, a fifth seed 1351015 (run alone, the rows of the other seeds being unchanged).

## 4. fuzz1351-distributions-extra (new: extraDistr's five families and parallel's streams; p3c)

- extraDistr, parallel and tidyr added to scripts/r-experiment-check.mjs (the owner's away decision of 2026-12-04, as
  pracma and deSolve: the packages and their getNamespaceExports; no export is a function of base, stats, utils,
  graphics, grDevices or methods, and none is a variable name or string of an earlier experiment: the check of all of
  experiments/*.R and oracle/*.R gives the same problems as before, less the five library() lines of the oracle).
- Array spec briefs/check-1.35.1/arrays/fuzz1351-distributions-extra.json (as -dpq and -random; streams: the state
  given and the number of steps). Seeds 1351011 to 1351013: 2045 cases, 42 s; 32 kinds.
- rStats.js errors found and fixed:
  1. qtriang with a part's share below the rounding of 1 (src/distributions/triangular.ts): qtriang(-370.7, b =
     3.37e-35, c = 0, lower.tail = FALSE, log.p = TRUE) was b / 2 (mpmath 3.3713783075377822e-35), at log p = -80 c
     (mpmath 9.0463210711271756e-36): the side of the mode came from lower <= cl with both rounded to 1. Now the side
     is decided on the smaller part, and 1 - t near the mode from the pair with the smaller absolute error (switching
     only where the other is 1000 times better; a first version that always used the given tail lost
     qtriang(-1e-10, 0, 1, 0, lower.tail = FALSE, log.p = TRUE) in test/extradist.test.ts, 2.5e-11).
  2. rinvgamma -Inf for a tiny alpha (src/internal/ddexp.ts): rgamma1's double-double scaling gave -0 (ddExp's
     exp(hi) (1 + lo) with lo = -1.3e68 below -746), so 1 / -0. ddExp returns 0 below -746.
  3. dinvgamma and pinvgamma for alpha above 1e15 (src/distributions/invgamma.ts): at the rounded z = beta / x, whose
     rounding is up to eps sqrt(alpha) standard deviations: dinvgamma(1.5e-207, 4.7e206, 0.715) was Inf (mpmath log
     -6.05e173), pinvgamma(2.6e-204, 2.8e203, 0.742) 0.5 (z is 3.2e85 sd above alpha: 0). Now u = z / alpha - 1 from z
     in double-double and exact forms in u (the density from Stirling's series; the tails from Temme's uniform
     expansion to c0, DLMF 8.12). Checked against pgamma at exactly representable z for alpha 1.5e15 to 1e100 (worst
     relative 1e-13 in p, 8e-14 in log p) and mpmath (pinvgamma at 1.98e25: 1.765456058876596e-244 by quadrature with
     400 pieces over 1 sd and on to 10 sd; a coarse split had given 5e-7 off, and stopping at 1 sd 7e-13 off).
     test/extradist.test.ts "inverse gamma: huge alpha, a subnormal gamma quantile" expected the old 0.5 (pgamma at the
     rounded z); mpmath puts z 2.03e17 sd below alpha, so 1 (the expected value changed, with the reference).
  (rStats.js's dgamma at shape 1e16 near the mode is about 1e-8 relative off in the log against mpmath (-6.998256575919
  for -6.998256645919 at z = 1e16 + 7e8); within the comparisons' tolerance and not changed here: left for the report.)
- KNOWN (mpmath experiments/check1351-p3c-extra-mpmath1.{py,txt}): D0424 (alpha <= 0, infinite a/b/alpha) with NEW-extra-1
  (beta <= 0), D0142 and its kind for the quantile and r functions (textbook formulas: per element, R within 2.3e-16 of
  1 - P, or -Inf after underflow; quantiles at a tail below 1e-5; rkumar b / a > 100; qkumar b / a > 1e9; dkumar 1 - x^a
  < 1e-6), NEW-extra-2 (alpha > 1e15, d and p), NEW-extra-3 (p of -1e-300 or log p of 1e-300 taken as an end),
  NEW-extra-4 (ptriang at x = a = c NaN), D0279's kind (qtriang's product overflows), NEW-extra-5 (qinvgamma alpha <
  1e-100). A helper bug on the way: a tolerance of 6e-10 max(1, |R|) is Inf for R = Inf (it matched every Inf).
- Seeds 1351014 (1 new kind, NEW-extra-2's cause in dinvgamma), 1351015 (3: qinvgamma alpha < 1e-100 new; dkumar and
  qkumar of D0142's cause), then 1351016.
- (p3c) The fifth seed 1351015 (run alone through a file that keeps one array seed, merged after each function's
  array cases: the rows of a seed do not depend on the others): 3581 cases, 841 s. One new kind, df with df1 3.2e-231
  and df2 9.3e230 at x = 3e234: R -Inf on the log scale, mpmath -5957.885542777202 (rStats.js the same): D0197's kind
  (R's central df at extreme df), a known cause. Not followed by a sixth seed.
- (p3c) The test helper's tolerance in the extra test's element check first matched every R value Inf (6e-10 x Inf);
  fixed there before any KNOWN was relied on.

## 5. fuzz1351-distributions-extra (p3c), seeds 1351014 to 1351017

- 1351014: dinvgamma at alpha 1.68e186: R +5.07e172 on the log scale (mpmath -8.954284829543133e153; rStats.js the
  same since the large-alpha fix): NEW-extra-2 extended to the density.
- 1351015: qinvgamma with alpha 8.5e-116 (R 1.3 % off and the cap 4.49e307; mpmath agrees with rStats.js), dkumar near
  x = 1 (1 - x^a cancels in R), qkumar with b = 7.6e132 (R 0, mpmath 0.032556531200024724).
- 1351016: qinvgamma's 2^1022 where the quantile is Inf, dkumar NaN where a b overflows, dpareto off for a large a
  (probe experiments/check1351-p3c-extra-probe1.{R,txt}: 1.3997e15 at a = 1e15 for a / b = 1.3774e15, 1 at a = 1e20).
- 1351017: 3 kinds first seen, all known: the end condition holds (0 new kinds). 4781 cases in seven seeds.

## 6. fuzz1351-distributions-random (p3c)

- The queued run stopped at once: sample.int's `length(o$prob) != n` with n = NaN is NA in if(). Changed to
  `!isTRUE(length(o$prob) == n)` (rerun: 125 s, 3379 cases, 29 MB).
- rmultinom with prob c(1, 1, 1) and a large size was one count off (rStats.js 21212, R 21213): probe 1
  (experiments/check1351-p3c-random-probe1.{R,txt}) draws the binomials one by one after the same seed: R's second
  draw is rbinom(., 0.5), rStats.js's rbinom(., 0.49999999999999994) = (1/3) / (1 - 1/3) in doubles. R keeps the
  remaining probability in extended precision starting from the sum of the probabilities. Fixed
  (src/random/binomial.ts): the remaining probability in double-double from the sum.
- KNOWN: NEW-rand-1 (rlogis with a negative scale), NEW-rand-2 (rweibull scale 0 with shape 0), NEW-rand-3 (rWishart df
  NaN), NEW-rand-4 (rWishart n = 0, -1, NA, NaN: R one matrix), D0401's kind (rWishart singular Sigma, mvrnorm non-integer
  n in 3 dimensions), NEW-rand-5 (mvrnorm tol below 1e-8 on a singular Sigma: the sign of a 1e-17 eigenvalue), D0281
  (noncentral rt and rf with an infinite df), D0282 (noncentral rf with df1 = 0, seed 1351014).
- The smoke run's sample with a nested prob was not in the full run (the file had been fixed before it).
- Fourth seed 1351014 alone (1139 cases): one kind, D0282 (a known item). End condition: 0 new causes.

## 7. fuzz1351-descriptive-tables (p3c)

- Harness: camelOptions reads option vectors as numbers, so subset's select and merge's by / by.x / by.y reached
  rStats.js as NaN ("undefined columns selected", "'by' must specify a uniquely valid column"): a FuzzCall can now ask
  for its strings (keepStrings, test/helpers/fuzz.ts, an addition). The test's frame() took the labels "e" and "E" for
  numbers (its pattern [-+0-9.eE]+): a strict number pattern. A margin or variable named "A" now gets R's default
  names A, B, ... (R's table always has them). ftable's names and levels are compared where the case gives them.
- addmargins with FUN = function(v) mean(v): R names the margin by the deparsed function; the experiment now passes
  list(mean = ...) (rerun, 17 s).
- xtabs with drop.unused.levels: probe 1 (experiments/check1351-p3c-tables-probe1.{R,txt}): R keeps a level that only a
  row with NA in another factor has (dim 0 x 1 for g = NA, h = "q"); rStats.js used the complete rows only. Fixed
  (src/descriptive/xtabs.ts) and its TSDoc.
- The integrator's list: subset's select and merge's by with by.x are no difference at all once the strings reach
  rStats.js (probe experiments/check1351-p3c-errors-probe1.txt: merge(x, y, by = "k", by.x = "k") is merge by k);
  marginTable's dimension name was the harness. KNOWN (D0401's kind, R stops): ftable of a one-dimensional table,
  marginSums without a margin on a table whose dimensions are all 1 or one-dimensional, addmargins with a margin by
  name (R's help: numbers), tapply with an all-NA index. End condition: the last seed 0 new kinds.

## 8. fuzz1351-descriptive-basic (p3c)

- 2356 cases, 38 kinds. Fixed: medpolish's median of two values near 1e308 ((a + b) / 2 overflowed: overall Inf, effects
  NaN; src/models/tukeyEda.ts).
- KNOWN: NEW-desc-2 (skewness, kurtosis, meanAD, modes drop NA, documented; DescTools returns NA with na.rm FALSE: left
  for the owner), type 2 with too few values (e1071, as 1.34.1), D0251/D0278/D0305 (moments, sd, CV, scale, weighted mean,
  bw.nrd at 1e±300; bw.nrd0's fallback to |x[1]| where R's variance underflows), D0279's kind (fivenum, boxplot.stats,
  hist's mids at 1e308), D0401's kind (hist with Scott / FD on one value or NA; qqline of only NA), D0940 (medpolish
  maxiter 0, negative or 0.5), NEW-desc-3 (density n below 1), D0305/D0279 for density's bandwidth and from/to.
- UNRESOLVED-desc-1 (no experiment yet): density with from = to and weights (n = 2): y 1.4e-5 relative off.
- A fourth seed 1351014 alone.
- The fourth seed 1351014 alone was killed twice (exit 137, 1200m; the full three-seed run had passed): the seed taken
  out of the spec again and the arrays rewritten for three seeds (the experiment as before).

## 9. fuzz1351-distributions-misc (p3c, not finished)

- The comparison of the queued run (2394 cases) takes 12 to 27 minutes (rStats.js's quasi-Monte Carlo, twice per case):
  over vitest's 120 s, so the test has a 30-minute limit now. Its first run stopped on an uncaught RangeError of the
  quantile tests' reference probability (pmvt with df 0 at R's quantile): NaN there now.
- 982 cases differ in 62 kinds (report section 2.6). Fixed: corr and sigma together (mvtnorm ignores sigma with a
  warning, probe experiments/check1351-p3c-errors-probe1.txt). The rest not sorted: the test is skipped.

## 10. fuzz1351-descriptive-qcc (p3c, new, not finished)

- 11 functions, 3124 cases (238 s). First runs: an error outside run() (a c chart with a missing count made outside
  it) stopped the script; the charts of oc.curves and process.capability are made inside run now, the specification
  from the data's mean and sd. oc.curves is called by type (oc.curves.xbar, .R, .S, .p, .c): the generic passed n and
  c on to the p and c functions, where n matched nsigmas partially. NA is left out of R's beyond and runs (rStats.js
  documents it). ewmaSmooth gets qcc's lambda check.
- 1680 cases differ in 193 kinds, most from invalid levels: the test is skipped; candidates in the report section 2.8.

## 11. fuzz1351-descriptive-qcc sorted (p3e, 2026-12-04)

- The summary of the three seeds (FUZZ_SUMMARY and FUZZ_DUMP, grouped by the first message): 1680 cases. Most rows of the
  arrays carry an invalid level of some option (sizes 0 or below, run.length 0.5, nsigmas 0, confidence.level 1.5 or
  -0.5, k = 0.3), so a known difference by such a level would hide everything else in those rows. Where qcc's reading
  of a level is known, the test's call now passes it as qcc reads it (a run length that is not a positive integer left
  out with the runs not compared; a confidence level above 1 as nsigmas, unused with limits given; nsigmas in (0, 1) as
  a confidence level), and the rest of the chart is still compared.
- Probe 1 (experiments/check1351-p3e-qcc-probe1.{R,txt}) settled qcc's readings: nsigmas 0 or -1 "invalid conf
  argument" where it makes the limits, accepted with limits or a confidence level; nsigmas 0.5 = confidence.level 0.5
  and confidence.level 1.5 = nsigmas 1.5 (its limits functions' conf, help of stats.xbar); confidence.level -0.5 an
  error; run.length 2.5 gives the points 2.5, 3.5, ..., 0 none, -1 points from -1; np's UCL capped at n; the g chart's
  limits from the center as c sqrt(1 - 1/c) also with a std.dev or center given; sizes 0 for a missing value of xbar.one
  and g (c stops: unequal sizes); a c chart's newsizes must be equal among themselves, not to sizes; one pair of limits
  for xbar.one with unequal sizes; no type: "xbar" with a warning; qcc() ignores k (k = 3, 0.5, 2.5, 1 all give the
  k = 2 estimate); sizes given with a matrix are used (sizes 9 for rows of 2).
- rStats.js errors found and fixed (src/descriptive/qcc.ts, qccTools.ts): np UCL not capped at n; g limits from the
  std.dev given; the sizes of missing values of xbar.one and g (1 for 0, also in newdata); several limit pairs for
  xbar.one, c and g with unequal sizes; c newdata of unequal sizes not refused; the type required (now qcc's default
  with its warning); newsizes without newdata refused in cusum and ewma ("one value per group"); process.capability's
  nu overflowing (d^2 for a center 1e283 sd from the target: CI NaN), its confidence level not checked, both
  specification limits missing not refused; mqcc's scaling of the variables by the data where a center and covariance
  are given (data near 1e-306 or 1e294 with variances of 2: the scaled covariance Inf or 0, "singular"), its confidence
  level not checked, its covariance about the mean where qcc's is about a given center; paretoChart with a missing
  frequency (NaN in the sort's comparison: categories out of order, sums NaN); the xbar chart's weighted center rounded
  off by ulps for equal values (a second pass on the residuals). New errors as D0401's kind: runLength not a positive
  integer, nsigmas <= 0 where it is used (qcc's error), k not an integer >= 2.
- First try at the c chart's sizes: newsizes checked against data's sizes; seed rows with newsizes 48.9 against sizes
  1.95 then threw where qcc gives a chart: qcc checks newsizes among themselves only (reverted to that).
- qcc's OC curves of p, np, c and u count floor(LCL) as in control (beta = P(X <= UCL) - P(X <= LCL - 1) at a
  fractional LCL): checked by rStats.js's ppois / pbinom with floor and ceiling against R's beta (exact to the last digit
  with floor). Not imitated (NEW-qcc-17).
- After the KNOWN of the report (NEW-qcc-1 to -24): 0 unknown in the three seeds. Seed 1351014 (run alone and merged,
  as section 4; 1048 cases, 252 s): 7 new kinds (ewma newsizes without newdata, mqcc covariance about a given center:
  fixed; cusum's MR NA with a missing value, ewma of one missing value, negative std.dev, vector data with sizes 2,
  mqcc nearly singular covariance about a far center: KNOWN), so seed 1351015.
- Seed 1351015 (1041 cases, 735 s): 3 new kinds: xbar.one's center NA in qcc with sizes and a missing value, and
  mqcc's nearly singular covariance about a far center in three variables (KNOWN, the latter a known cause). Seed
  1351016 (1048 cases, 578 s): a c chart of missing counts only (qcc's sizes 0: rStats.js now gives a missing count
  the size 0 in every chart without sizes, the c chart's equal sizes checked over the counts present), an np center
  above n (KNOWN), a specification limit at the center to rounding (NEW-qcc-15 widened). Seed 1351017 (1044 cases,
  1039 s): an np chart with unequal sizes and a center given (probe 2, experiments/check1351-p3e-qcc-probe2.{R,txt}:
  qcc keeps the center line and takes p = center / n_i for its probability limits and pbar = mean(center / n_i) for
  its sigma limits; rStats.js p = center / n_1; left for the owner, NEW-qcc-27) and oc.curves of a p chart with a
  count above its size (R stops). Seed 1351018 (1045 cases, 994 s): one kind of a known cause (NEW-qcc-25 widened to
  newsizes): the end condition holds. 8350 cases in eight seeds, 0 unknown.

## 12. fuzz1351-distributions-misc sorted (p3e, 2026-12-04)

- The comparison took 12 to 27 minutes in one run: the cases were split by function into files (FUZZ_CASES_FILE, the
  test with FUZZ_SUMMARY per file; small functions 527 cases in 2 s, each of the four mvtnorm functions 1 to 10
  minutes), the four run two at a time.
- Help pages (mvtnorm 1.3 in the image: pmvnorm, pmvt, qmvnorm, qmvt, GenzBretz) and probe 1
  (experiments/check1351-p3e-misc-probe1.{R,txt}): neither corr nor sigma is the identity; df = 0 is the normal in
  pmvt and qmvt; maxpts 0, 0.5, -1, 1 and 100 give the same value and error (mvtnorm's minimum number of points);
  df -1 and NaN are errors; qsmirnov of -0.1, 1.5 and NaN is NA without a warning; P(D >= 1) given the ties of case
  349 is 0 while R's log of P(D < 1) is -2.2e-16.
- mpmath (experiments/check1351-p3e-misc-mpmath1.{py,txt}): where the two differed by more than their error
  estimates, R was right in two and three dimensions (identity with abseps -1: rStats.js 1.7e-14 off; all-ones
  correlations: 2e-13 off; rho = 0.999 with maxpts -1: 5.7e-11 off, its error estimate 3.5e-16) and rStats.js in the
  far tail (2.411306204e-40, rStats.js 2.536e-40, R NaN) and in pbvnorm at rho = 1 - 8.2e-11 (R 9.5e-12 off).
- rStats.js errors fixed (src/distributions/mvt.ts, smirnov.ts): no matrix an error (now the identity; one dimension
  for the quantiles); df = 0 an error; maxpts below 1 gave NaN or 0 (now at least 64 points per shift: with one point
  per shift the 12 shifts can agree on a steep integrand, error estimate 3.5e-16 for an error of 5.7e-11); the sums of
  the shifts lost 1e-14 over 83,000 points of a constant integrand (Kahan sums now); intervals in the upper half
  took Phi(b) - Phi(a) (5 % of 7.4e-16 lost; now the upper tails' difference); qmvnorm and qmvt at p = 0 and 1 (the
  ends now, as R in one dimension); psmirnov's larger tail summed to 1 - 3.3e-16 where the other is exactly 0 (now 1 -
  the smaller, log1p on the log scale); qsmirnov of p outside [0, 1] an error (NaN now). The harness's quantile check
  took the array's dim where no matrix was passed (R's quantile is then one-dimensional).
- mvt's speed: the added work costs about 5 % (pmaxAbsExceed of tdroc119Edge: 44.5 s to 46.9 s alone). That test ran
  into its 120 s limit once with the whole mvtnorm-using set in parallel on a loaded machine (the HEAD version takes
  44 s alone too).
- Seeds 1351014 (790 cases, 397 s; new: pbirthday with classes 365.5 and n above it, R Inf, NEW-misc-9; qmvt with a
  negative df where mvtnorm's root search stops) and 1351015 (795 cases, 477 s; two kinds of known causes: D0898's
  Monte Carlo replacement and R's 30 s limit in qbirthday with coincident 1): the end condition holds. The whole test
  of five seeds (3979 cases) passed in 2936 s on the loaded machine (its limit raised to 60 minutes).
- A first version gave qmvnorm the one-dimensional identity without a matrix as qmvt; mvtnorm's qmvnorm stops there
  ("'sigma' not specified: cannot compute qnorm", 207 cases then differed): reverted for qmvnorm.
