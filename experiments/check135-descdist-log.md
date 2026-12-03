# check135-descdist: descriptive statistics and the d/p/q functions on random inputs (1.35.0)

The log of the descriptive-statistics and distributions area of 1.35.0 (briefs/check-1.35.ja.md), in time order, failed
attempts included. All runs on `rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2, DescTools 0.99.60, jsonlite 2.0.0) with
`--network none`. Only the output of exported functions and the help pages (`help(..., help_type = "text")`) were looked
at; no source of R or of the packages. The design is that of experiments/check135-fuzz-log.md ("The design").

## 1. The experiment (experiments/fuzz135-descdist.R, seed 135005)

- Descriptive (2515 calls): quantile (types 1 to 9, 1 to 5 probabilities, na.rm), IQR, fivenum, mad (center, constant,
  na.rm, low, high), median, mean (trim), var, sd, sum, prod, range, cumsum/cumprod/cummax/cummin, diff (lag,
  differences), weighted.mean (weights with 0, all 0, a missing one), rank (5 ties methods, na.last TRUE/FALSE/"keep"),
  tabulate (nbins; negative, missing and fractional bins), table (useNA), unique, cut (a number of breaks or breaks from
  the data; right, include.lowest; the integer codes), findInterval (rightmost.closed, all.inside, left.open), hist
  (Sturges, Scott, FD, 3/10/20 cells or breaks from the data; right, include.lowest), pretty (n, min.n), ecdf, boxplot.stats
  (coef, do.conf, do.out), lowess (f, iter, delta), density (bw rule or value, adjust, 7 kernels, cut, n, from/to),
  bw.nrd0, bw.nrd, ppoints (a), qqnorm, scale (1 to 3 columns; center and scale TRUE/FALSE/a vector), cov and cor of
  two vectors and of matrices (3 methods x 5 uses), DescTools' Skew and Kurt (method 1 to 3), Gmean, CoefVar
  (unbiased), MeanAD (center mean, median, a number). Samples of the kinds of the htest experiment plus constant ones,
  of 1 to 100 values.
- Distributions (1196 calls, 10565 points): d, p and q of norm, lnorm, unif, exp, logis, cauchy, weibull, gamma, chisq,
  t, f, beta (each of the last four with ncp given in half the cases, 0 included: 201 noncentral calls), binom, pois,
  geom, nbinom (prob or mu), hyper, signrank, wilcox; ptukey and qtukey (nranges); pbirthday and qbirthday (classes,
  coincident); psmirnov (alternative, exact, lower.tail, z with ties in 30 %) and qsmirnov. Parameters from lists with
  ordinary values and edges (1e-10, 1e-3 shapes; 1e5 to 1e10 sizes and shapes; df 0.1, 1e8, Inf; ncp up to 1e4; prob 0
  and 1; m = 0). The points of d and p are R's own quantiles at 1e-10, 0.001, 0.05, ..., 1 - 1e-10 (and in 40 % of the
  cases at 1e-30 to 1e-300 in each tail, in 20 % at log p = -1000), a point outside the support in 30 %, a non-integer
  point for the discrete families in 30 %; q at the same probabilities, on the log scale with log.p (and -1000, -1e-20).
- 3711 calls, 106 s, 2.0 MB.
- The test (test/fuzz135-descdist.test.ts) compares more strictly than checkFuzz's default, whose 1e-6 absolute below 1
  says nothing about data near 1e-8 or about tail probabilities: descriptive fields within 1e-6 of the field's largest
  absolute value; distributions on the scale sign(v) (800 + log|v|) within 6e-10 (relative 3.3e-8 at the smallest
  subnormal to 9e-7 at the largest double; 0 against a subnormal differs). R's warnings are compared only for density
  (the functions that return numbers have none in rStats.js; as test/degenerate134-descriptive.test.ts and
  test/degenerate134c-dist.test.ts).

A false start while preparing: to read DescTools' help I first wrote a one-line `Rscript -e` with `utils:::.getHelpFile`
(to print a help page); the permission system refused it before it ran (`:::` is forbidden by the brief). Nothing was
read; the help pages were then printed with `print(help(topic, package = ..., help_type = "text"))` from scripts that
passed scripts/r-experiment-check.mjs. The first version of the experiment was refused by the checker for 7 lines that
passed a function name as the case label on a line with do.call (rewritten: the result first, then `add`).

## 2. First comparison: 217 of 3711 calls differ

- Descriptive: 17 (hist 5, cor of a matrix 8, lowess 1, Skew 1, Kurt 1). Everything else agrees with R within 1e-6 of
  the field's scale, also on the data near 1e8 and 1e-8, with missing values, constant data and 1 or 2 values (R's
  errors, such as quantile with NA and na.rm FALSE, mad with low and high, cut with 1 break, are errors in rStats.js).
- Distributions: 200, almost all noncentral (chisq, t, F, beta: 112) or the studentized range (37); the rest qf near 0
  (6), qbeta answers that underflow (4), qt at log p = log(1/2) (7), dpois at a half-integer (1), qsignrank/qwilcox at
  log p = -Inf (3), psmirnov(exact = FALSE) (12), qsmirnov (20).

## 3. Probe 1 (experiments/check135-descdist-probe1.R)

Designed inputs from the differing cases. The noncentral distributions recomputed from their definitions with R's
central functions: chi-squared and beta (and F) as Poisson mixtures (terms j from ncp/2 - 40 sd - 50 to + 40 sd + 50)
summed on the log scale; t as an integral over u = log V of Phi(t sqrt(V/df) - ncp) (and the density), V ~ chi-squared;
the studentized range as a double integral; R's pf at R's and rStats.js's qf answers; dpois/dbinom/dnbinom/dgeom at
half-integers within R's integer fuzz; lowess of exactly fitted data; hist of one value; psmirnov(exact = FALSE) near
q = 1; qsmirnov with ties.

- First run: stopped with "non-finite function value" in integrate (dchisq(exp(-800), df < 2, log = TRUE) is Inf, times
  exp(u) = 0). Lower limit set to log qchisq(1e-12, df) - 5, at least -700, non-finite values of the integrand taken as 0.
  Second run: 8 s.
- Noncentral chi-squared (12 points): rStats.js equals the mixture to 1e-14 or better everywhere; R's log density is off
  by 2.3e-5 (x at the 1e-10 quantile of chi-squared(1e4, ncp 100): density 4.8e-12, 6e-4 relative), 9e-3, 0.14 (-973.37
  for -1137.04 at dchisq(2335.17, 2, ncp = 0.5, log = TRUE)); R's upper tails are lost as D0003 says (-Inf for
  -1136.3; -25.48 for -103.40). One point (x = 27709.43, df 30, ncp 1e4) did not agree with the "truth" (-2234.04 against
  rStats.js -2207.91): the mixture's range stopped at j = 7878, below the terms that matter there; see probe 2.
- Noncentral beta and F lower tails (8 points): rStats.js equals the mixture to 1e-16; R is off at small lower-tail
  probabilities, an absolute error of up to about 1e-9 (pbeta(0.9616, 10, 0.5, ncp = 1000): R 1e-10, truth 3.99e-10;
  pf(0.00503, 3, 10, ncp = 200): R 1e-100, truth 2.86e-47; at p = 0.001, 8e-7 relative). The chi-squared lower tails,
  in contrast, are right in R.
- Noncentral t (9 points): rStats.js agrees with the integrals for the probabilities (to 1e-15); R's pt with df = 0.1 is
  off in the body of the distribution: pt(2.708e11, 0.1, ncp = 10) R 0.95, truth 0.919990; pt(2.052e12, 0.1, ncp = 37)
  R 0.95, truth 0.925491 (ncp below 37.62, where R's help says it is accurate). The densities did not agree for the heavy
  tails (integrate missed the narrow peak of the integrand: 1e-84 and 1e-305 for densities near 1e-14 and 1e-8), and
  P(T <= -128 | df 0.1, ncp 10) came out 3.273e-24 against rStats.js 3.130e-24. Checked outside R with a trapezoid rule
  on u (step 2e-4 from -740 to 12, R's central dchisq and pnorm as found in rStats.js; $CLAUDE_JOB_DIR, not in the repo):
  3.1298573062e-24 and the density 2.4452083e-27, equal to rStats.js to 1e-11, and the heavy-tail densities 3.6318e-15,
  2.9543e-14, 1.6371e-8 equal to rStats.js; R's integrate was the one off. R's dt(7.361, 1e8, ncp = 1) 1.508e-9 is the
  normal limit 6.512e-10 in rStats.js; dt(4.393, 1000, ncp = -2): R 6.3512e-10, truth 6.3703e-10 (R's help: the
  noncentral dt comes from pt).
- Studentized range (4 points): rStats.js equals the double integral to 1e-14; R: 0.05 for 0.0520 (50 means, df 2,
  nranges 2), 0.001 for 0.00327 (20 means, df 2), 0.001 for 0.000837 (5 means, df 3).
- qf near 0: R's answers map back to p = 0 (qf(1e-30, 3, 10) = 0, truth 7.69e-21; qf(0.001, 0.5, 1e5) = 0) or off by 4.2e-5
  and 1.2e-2 relative (df1 0.5 and df2 3 or 100, upper p 0.999: R's pf of them misses p by 1.05e-5 and 3.0e-3); rStats.js's map back to p exactly.
- Half-integers: R's dpois(9999363872.5, 1e10) equals dpois(9999363872, ...) and dpois(9999363873.5, ...) equals
  dpois(9999363874, ...): R rounds half to even; rStats.js gives dpois(9999363873, ...) for the first (half up). dbinom,
  dnbinom and dgeom at the sizes tried are 0 in both (the half is beyond the fuzz there).
- lowess: of 4 data sets only the 3 points with f = 1 differ: the local lines fit exactly, the residuals are rounding
  residues, and the robustness weights drop one point: R from iteration 3 ([4.998, 2.548, 2.548]; iterations 1 and 2
  keep the exact fit), rStats.js from iteration 1 ([4.998, 3.62, 3.62]). 10 and 5 collinear points stay exact in both.
- hist: one value with Scott or FD is R's error "missing value where TRUE/FALSE needed"; constant data of 3 values,
  two values and ties with FD agree. rStats.js gives one cell (0, 5) as for Sturges.
- psmirnov(exact = FALSE): up to q = 1 R gives Kolmogorov's limit (D1002 below z = 1 aside); from q = 1.0001 it gives 1
  (lower tail) and 0 (upper), the exact values (D <= 1); rStats.js keeps the limit (0.965 at q = 1.5 for sizes 1 and 9).
- qsmirnov, sizes (1, 4), z = (1, 0, 0, 0, 1), greater: D is 0 (0.4) or 0.5 (0.6); R's psmirnov P(D < q) at 0, 1/4,
  1/2, 3/4, 1: 0, 0.4, 0.4, 1, 1; R's quantiles at 0.01, 0.3, 0.4: 0.25 and at 0.41, 0.5, 0.99: 0.75 (the smallest q of
  the lattice i/m - j/n with P(D < q) >= p, values that D cannot take given z); rStats.js 0.5 for all six (the smallest
  value of the support given z, and the largest one where none reaches p).

## 4. Probe 2 (experiments/check135-descdist-probe2.R)

- dchisq(27709.43, 30, ncp = 1e4): the mixture over j = 0..40000 (the largest term at j = 8316): log density
  -2207.9088034601273, upper tail -2206.2964299613764, equal to rStats.js to the last digit; R -1881.10 and -Inf.
- qt(-1.000000082790371e-10, 0.1, log.p = TRUE): R 1.60443774e96, rStats.js 1.60442438e96; R's pt upper tail at them:
  9.99999250e-11 and 1.00000008274e-10 (target 1.00000008274e-10). R's central qt with df 0.1 is 8.3e-6 relative off there.

## 5. Added after the first run: dmultinom (40 calls)

At the end of the script (the 3711 earlier cases unchanged, checked against the first output): counts with 0, 20 and
1000 among 2 to 6 categories, weights equal, uniform, with one of 1e-10, or with zeros; log; size given in 20 %.
3751 calls, 108 s. All 40 agree with R.

## 6. The test's known differences (217 cases)

Each differing case is covered by one entry of KNOWN with its reason; FUZZ_DUMP writes the cases per entry to
<dir>/fuzz135-descdist-known.json. In the database already: D0003 (noncentral, 98 cases, with NEW-descdist-2 and -3 in the reasons of pt, pf and pbeta), D0005/D0014/D0849/D0211
(ptukey 17, qtukey 20), D0397 (cor of a matrix, 8), D0404 (qbeta, 4), D0414 (qsignrank 2, qwilcox 1), D0897 extended
(qsmirnov, 12), D1002 (one psmirnov case). New (NEW-descdist-1 to -7) and rStats.js's (BUG-descdist-1 to -4): see
briefs/check-1.35/descdist-done.ja.md. Skew and Kurt (method 2, n < 3 and n < 4): rStats.js follows e1071, its
reference, which stops; DescTools returns NaN (2 cases, the test's choice of reference).
