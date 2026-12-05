# 1.35.1 P3n: qcc's two fixes and the tests area's group A on covering arrays (log)

Branch dev/check-1.35.1 on 8ce2deba (checked), not committed. R 4.6.2 x86_64 in rstats-oracle-amd64:4.6.2
(`--network none --memory 1200m`), containers named p3n-*, R on standard input
(`cat experiments/fuzz1351-lib.R experiments/<file>.R | docker run -i ... Rscript --vanilla -`). Another agent (p3m)
works on the regression area in the same tree at the same time. In time order, misses included.

## 1. qcc: sizes given with a matrix (NEW-qcc-3) and the np chart with a center given (NEW-qcc-27)

The owner's decisions of 2026-12-05: use a matrix's sizes as qcc does; read the np chart's center as qcc does.

- Probe `check1351-p3n-qcc-sizes1.{R,txt}`: with a matrix, qcc's sizes replace the rows' numbers of values everywhere
  but the statistics: the center is the mean weighted by them (3.375 for sizes 2:6), every sigma method takes d2, d3,
  c4 and the degrees of freedom of RMSDF at them (UWAVE-R 1.8 / d2(9) = 0.606 for sizes 9), and the limits too. A
  length that does not match is qcc's error. newdata's sizes are newsizes when given, else its rows' numbers of values
  (not `sizes`, also when that is one number). cusum and ewma the same.
- Probe `check1351-p3n-qcc-np1.{R,txt}`: the np chart with a center given and sizes that differ (in data, or only
  between data and newdata): the center line stays at the value; with pbar = mean(center / n_i) over the sizes of
  data and newdata, the sigma limits are center +- k sqrt(n_i pbar (1 - pbar)) (clipped to [0, n_i]) and the
  probability limits qbinom(., n_i, pbar). P3e's reading "p = center / n_i for the probability limits" was a
  coincidence of its example (center 0.96: both give 3); center 8 with conf 0.9 tells them apart (upper 15 12 14 10 is
  qbinom(0.95, n_i, pbar), not qbinom(0.95, n_i, 8 / n_i)). std.dev reported is the data's, the limits ignore it.
- src/descriptive/qcc.ts: groupedStdDev takes the sizes; fitQcc takes a matrix's sizes/newsizes when given (they must be
  positive integers, else RangeError "sizes must be positive integers": qcc reads d2 at 3.2 as at 3, at 0.5 as NA);
  npLimitsAt for the np chart with a center given and sizes that differ; baseChart (cusum, ewma) passes a matrix's
  sizes and newsizes. TSDoc of QccOptions.sizes/newsizes, QccResult.center, CusumOptions/EwmaOptions.sizes.
- test/fuzz1351-descriptive-qcc.test.ts (8 seeds from experiments/): the KNOWN of NEW-qcc-3 (qcc, cusum, ewma) and
  NEW-qcc-27 removed. 145 differences surfaced that the broad NEW-qcc-3 condition had hidden, sorted into: a matrix's
  sizes below 2 or not integers (127; NEW-qcc-5's kind, new KNOWN `badMatrixSizes`), the R chart's probability limits
  at sizes 40 and above where R warns "convergence failed in 'qtukey'" (4; D0211, D0779), data near 1e294 where qcc's
  standard deviations overflow (7; D0305's kind), an xbar chart with an empty row (2; NEW-qcc-9, its KNOWN was for the
  R chart only), cusum of one group with two values of pos and neg in qcc (5; NEW-qcc-11 widened from std.dev 0 given).
  After: 0 unexpected. 153 matrix cases with good sizes (qcc 122, cusum 12, ewma 19) and 21 np cases with a center
  and unequal sizes now agree with R.
- The fixture test/fixtures/fuzz1351/descriptive.json has only seeds 1351011-13 of this experiment: there the test
  reports 5 stale KNOWN (NEW-qcc-9, -18, -24, -23, -10; four of them not touched here), so the fixture must be rebuilt
  (not written here).
- Regression tests test/check1351Fixes-p3n.test.ts (the values of both probes).

## 2. Group A-1: normality tests and Grubbs (fuzz1351-tests-htestAnorm)

- Factors: largeN taken out of the sample axes (one case outside the arrays, as logTOST); grubbsTest's type to default
  and 10 (rStats.js has 10 only; 11 and 20 exempt); pearsonTest's nClasses levels [1,3) and >=3 added; pgrubbs and
  qgrubbs take the point and n as extra factors. First try: the extra factors left out of "factors" made 0 rows
  (fuzz-array.mjs needs them listed in both).
- Seeds 1351031-33: new kinds 27 / 4 / 4. grubbs.test #183 (three values near 95.37): R tests the lowest, rStats.js
  the highest. Probe check1351-p3n-grubbs1: outliers tests the value farthest from the mean (the highest on a tie),
  opposite the other end; the alternative prints the value by as.character (15 digits). Fixed (src/htest/grubbs.ts).
  The probe's last lines (pgrubbs on a vector) stopped in R ("the condition has length > 1"): pgrubbs and qgrubbs are
  not vectorised in outliers; their edges are in the experiment's own cases anyway.
- The scaled differences (ad, cvm, lillie, pearson, grubbs at 1e+-300): probe check1351-p3n-scale1 runs R on each such
  case's data times 2^k near 1; rStats.js's statistic and p on the data as given equal those in 38 of 38 (the 8 others
  are pearson.test without degrees of freedom, D0966; grubbs #185 within 2e-9, R's own cancellation of the offset).
- KNOWN: D0401 (fewer than two distinct values: sf, pearson, grubbs; ad, cvm and lillie stop as rStats.js), D0966,
  D0275 (scale; first named NEW-htestA-1, then found in the database), NEW-htestA-2 (R's warning at G's maximum), -3 (pgrubbs at NaN and below 0, qgrubbs at 0 and 1), D0401's
  kind for n below 3 or not an integer. pgrubbs and qgrubbs: R's warnings not compared (the distribution functions'
  rule, as fuzz1351-distributions-dpq).
- Seed 1351034 added: 0 new kinds (also before the KNOWN: newBySetAll 0).

## 3. Group A-2 to A-4: agreement, proportions and tables, Mauchly

- Multiple comparisons first run (fuzz1351-tests-htestAmc): nearly every PMCMRplus case was R's error "all group
  levels must be finite": PMCMRplus wants the groups as a factor; rerun with factor(g). Its Shirley-Williams rows
  (R's default 10000 permutations under emulation) take most of the run.
- polycor is not allowed by scripts/r-experiment-check.mjs: polychor and polyserial dropped from the agreement
  experiment (also lawstat, coin, car, BSDA, epitools and free1way for the rest of group A). `unclass` is refused too:
  partial.r's element taken by as.numeric(v[1, 2]).
- Agreement: psych's alpha prints a note on missing values to stdout, which broke the JSON: capture.output. irr's
  kendall has no df (it is in stat.name) and puts its note on ties in the element error, not a warning (probe
  check1351-p3n-kendall1): recorded as df and notes. Seeds 4 and 5 each brought a new degenerate kind (constant
  partial.r, one complete pair in kappa2, constant alpha); the KNOWN were made general (fewer than two complete
  subjects, all values equal) and seed 6 brought none.
- Proportions: all differences are database items (D0062, D0064, D0065, D0075, D0263, D0487, D0489, D0490, D0491)
  but prop.trend.test's warning on a perfect fit (NEW-htestA-4). Koopman: rStats.js's lower limit of #323 makes the
  statistic equal the chi-square quantile (2.70554345409565 for 2.70554345409540), DescTools' does not (2.70578558);
  at x1 = n1 = 1e7 the limits differ by 9% and the statistic is 0/0 in doubles; mpmath with the same form of the
  formula divided by 0 too: left unresolved after two tries.
- The pairs "level x optionsCombined = no" (one option alone) are not made by the arrays, which combine the options:
  each experiment now ends with a one-factor-at-a-time sweep (fz_single, in the experiment file, appended after the
  largeN cases so that the earlier cases keep their numbers and streams). The triples of two options with
  optionsCombined = no cannot be (exempt.json combos).

## 4. Multiple comparisons, Friedman type, pairwise

- The Friedman family failed in R with a matrix ("number of levels differs", "dim(X) must have a positive length"):
  PMCMRplus wants column names (known from oracle/_degenerate134c-htest2.R). Split into fuzz1351-tests-htestAfrd (same
  seeds, so the same arrays), called with values, groups and blocks; pageTest keeps the matrix. While the multiple
  comparisons ran again, their earlier output with the Friedman cases filtered out stood in (the cases of the other
  functions do not depend on them: each row sets its seed); it was then replaced by the new run.
- dunn.test: D0453 (it ranks the values as text when g is character) made Z differ everywhere: called with factor(g).
  With a missing value it writes its table by message(), which quiet() turned into warnings: suppressMessages there.
- Dunnett-type and single-step p-values (D0127, D0885): R integrates at random; a KNOWN that holds only where the
  statistics agree to 1e-6 and every p-value is within 1e-3 (pmvnorm's abseps), so the rest of the case is still
  compared (onlyP). First tried 2e-4 (D0885 says up to 1e-4): 2.9e-4 seen with 8 blocks; and 1e-9 for the statistics:
  multcomp's t of data with an offset is only good to about 1e-8.
- shirleyWilliamsTest: R's first-dose p-value is 1 for every negative statistic (78 cases: min(1, 2 P(Z >= z)));
  probe check1351-p3n-swt1 rules out the scale (the same p on the data times 2^k). rStats.js documents the two-sided
  2 Phi(-|z|). NEW-htestA-12, for the owner.
- tamhaneT2Test(welch = FALSE): R's warning on unbalanced sizes or standard errors; probe check1351-p3n-t2warn1 gives
  part of the rule (equal sizes: never; sizes 6, 6, m: m <= 4 or >= 9; equal standard errors: no). Unresolved, to the
  outside reader (item 9).
- pairwise: netmeta's default sm for binary data is RR (case 47: log RR 1.881 against rStats.js's log OR 2.762), its
  studies sorted by label ("s1", "s10", "s2"), NA for infinite estimates and standard errors of 0, and an error for a
  negative incr: all four made rStats.js's (src/meta/netmeta.ts).

## 5. qcc's groups and arrays made again (the integrator's request after d896583c)

- The machine's groups of qcc after the src change: sizes/type, newsizes/type, limits/nsigmas, center/type; the factors
  file takes them (groupsEdited dropped), the arrays made again (729-735 rows per seed) and R run again (8 seeds,
  8429 cases). New kinds: np charts with a missing count and unequal sizes (qcc's pooled proportion NA, NEW-qcc-28),
  the S chart's sd underflowing at 1e-300 (D0305's kind), and case 665 whose recorded runs are those of the default
  run length 7 although run.length 16 was set: probes check1351-p3n-qcc-runs1 (qcc with run.length longer than the
  data: no runs) and -runs2 (the case's own call, alone: no runs, as rStats.js) say it is the long run's state, not qcc
  (NEW-qcc-29, unresolved). NEW-qcc-9's R and xbar entries went stale (no empty group in the new arrays) and were
  removed. A ninth seed 1351019: no new kind outside the known ones.
- Multiple comparisons: the fourth seed 1351044 brought no new kind outside the known ones; the test split in four
  files (main 3 s, -exact 48 s, -glht 53 s, -swt 5 s).
