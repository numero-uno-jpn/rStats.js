# W1 numerics, second batch (1.47.0): the log

Branch dev/w147-num (worktree .claude/worktrees/w147num), from 819e2b4f9. Scratch TypeScript runs with
`experiments/w147/w1num2/run.sh <file.mts>` (esbuild bundle into $TMPDIR, Node 24). R probes NN-name.R / .txt here,
checked with scripts/r-experiment-check.mjs first. `cmp.py r.txt ours.txt` compares a probe's blocks with the
scratch run's (1e-6). Differences entries rewritten with `setentry.py <id> <changes.json>` (diff/).

## 1. D1425: the meta functions and escalc with a missing study value (2026-12-18)

- The owner's decision of 2026-12-18: leave out such a study as meta and metafor do.
- R probe 01-meta-missing.R (meta 8.5.0, metafor 5.2.1): every function with one NA in each of its vectors, NA and
  NaN, several, one left, all missing, and the invalid values. R: the study is left out of k (k.all counts it), its
  weights 0, TE/seTE NA where the missing value enters, with exceptions: metacont and metamean give TE NA where a mean
  or a sample size is missing and seTE NA where any value is (MD's seTE with a missing mean would be finite); every
  study missing gives NA throughout with k 0 (metabin's and metainc's MH estimate -Inf). escalc: NA where the value
  enters (MD keeps vi with a missing mean, IRR keeps vi with a missing time, ZCOR keeps vi with a missing r; no
  "ni <= 3" warning for a missing ni).
- Found: meta's Mantel-Haenszel estimate with a missing event count is wrong. metabin with e1[2] NA: -0.375947530426551;
  log(sum_{i != 2} R_i / sum_all S_i) = -0.375947530426551 exactly (python, the terms R_i = a_i n2_i / N_i and
  S_i = c_i n1_i / N_i): the NA term is left out of the numerator only, the study's S_i (4.848, its "weight") stays in
  the denominator. R's own metabin on the four other studies: -0.2388060961116149 (01b-meta-mh-subsets.R), as meta's
  "e1 > n1" case (that study no weight) in 01. Same in metainc (IRR and IRD), in Q.Cochrane's Q (DL), in metainf
  (with e1[3] NA leaving out study 1 gives -0.715; the subsets -0.147) and metacum. A missing n1 makes both terms NA:
  correct. Not imitated (D1496, r-bug suspected).
- meta's metaprop stops on a missing n ("'n' must be a positive integer >= 'x'"), inverse variance and GLMM alike, but
  leaves out a missing event count: rStats.js leaves out both (D1497, r-fails).
- meta's notes call a missing n "non-positive" (metacont, metamean) and a missing mean with ROM/MLN "negative or zero":
  no note here, dataUsage records the study (D1498, design-choice).
- Change: missing values (NaN) pass the input checks (invalid and infinite values stay errors); the study is left out
  of the pooling (pool() and metagen exclude the missing studies explicitly; every study missing gives metaCore's
  empty result, levelMa kept: it was NaN in the empty result, also for metabin's all double-zero case); metainc's MH
  sums over the studies without a missing value (they ran over all); metacont and metamean set TE/seTE as R;
  metapropGlmm with every study missing returns the empty result (was the error "no studies" of the recursion);
  withStudies(result, inputs) records "missing" with the input's name (e1, n1, mean, time, ...) before the TE/seTE
  reasons; escalc MD/SMD checks only the values given, ZCOR without the warning for a missing ni, the counts keep the vi
  the other values give (the recode of non-finite values only for complete studies; an infinite vi of a study with a
  missing value is recoded with metafor's warning).
- Compared (c1-meta.mts / c1-meta.txt against 01 with cmp.py): equal to 1e-6 but for (i) the REML differences known as
  D0829 (metafor stops at an absolute change of 1e-5 in tau2; complete data too), (ii) the MH cases of D1496 (equal to
  R on the subsets, 01b), (iii) the notes of D1498, (iv) metaprop's missing n (D1497), (v) invalid values that R
  accepts and rStats.js refuses as before (metagen TE Inf, metabin e1 > n1). metainf/metacum (c1b-metainf.mts):
  metagen's equal R's, metabin's equal the subsets' refits.
- Found, not changed (not a missing value): escalc("RR") with a negative count gives NaN without an error; metafor
  stops ("One or more counts are negative."). Left for the maintainer.
- Tests: test/metaMissing147.test.ts (new, 13 cases); test/dataUsage146.test.ts (metamean's missing mean now left
  out); test/fuzz1351-na-vec.test.ts: the D1425 KNOWN removed; metaprop compared with metapropGlmm (R's default
  method; every case had thrown before, so the comparison with the inverse variance had never run); KNOWN for D1496
  (checked: our values equal the refit on the complete studies) and D1497; the random effect's tolerance 1e-4 (D0829).
- The whole suite was run once by mistake at this point (a file list that expanded to every file): 1149 files, 2 failed,
  both of this item: metaEdge120 ("NaN TE" expected an error: now an infinite TE) and fuzz1351-tests-Cmeta: baujat of
  a fit with a missing study, where R stops ("invalid 'pos' value"; probe 01c-baujat.R: rStats.js's coordinates equal
  R's baujat of the fit without that study) and four cases that agreed before because both stopped (new D1499,
  r-fails, KNOWN checked against the refit). The metareg KNOWN D1335 ("a missing estimate is an error of metagen") was
  outdated: the metareg cases with a missing TE now compare; the ones that differ (c1e-metareg.mts) are effects near
  1e8 apart by 1e-6 with standard errors 1e-7 (offset axis), rounding noise in both: the KNOWN rewritten (D1334); the
  se.tau2 ones are D1336's. D1335's text updated (the meta functions no longer stop).
- Differences: D1425 rewritten (matched), D1496 (r-bug, suspected), D1497 (r-fails), D1498 (design-choice), D1499
  (r-fails); all reviewed (claude). D1335's text.

## 2. D1444: na.interp, tsoutliers, tsclean, nsdiffs (2026-12-18)

- Fixture first (c2-fixture.mts on fuzz1351-na-ts's 48-value series): naInterp agreed in 6 of 10 (1e-16), 1e-4 .. 8e-4
  in the others, not by the number or place of the missing values; c2-linear.mts: R's values are not the linear
  interpolation either.
- 02-nainterp-steps.R: the outside reader's procedure (experiments/na143-chatgpt-answer.md, 1) rebuilt from public
  calls (fourier K = 5, poly degree 4, lm, predict, stl(robust, s.window 11) and mstl(robust) of the filling, approx
  rule 2 of x - s, + s) gives R's na.interp to the last digit in all 10. c2-steps.mts: rStats.js's filling equals R's
  to 1e-14; its stl seasonal on R's filling differs by 1e-3 in the series that differ. That is D0800 (R's stl takes a
  wrong order statistic as the median of |remainder| on some even lengths): 02b's last part, the implied scale
  |R| / sqrt(1 - sqrt(w)) of R's weights at each pass on the filling of fixture series 1: 3 (s_25 + s_18) at pass 1,
  3 (s_25 + s_6) at pass 3, 3 (s_25 + s_12) at pass 7, the true 6 median at the other 12 passes.
- 02b-nainterp-cases.R (designed: odd lengths 47, 49, 61 with one, three in a row, scattered, first, last, first two
  and last; quarterly; non-seasonal; short; 24 or 25 observed of 30): naInterp equal to 1e-15 on every odd length and
  the linear cases; R uses the linear interpolation when the observed count is at most 2m (24 of 30: linear; 25 of 30:
  seasonal). Found: "30 of 12, 5 missing" (cycle positions 7 and 11 never observed) ran out of stack: the regression
  is rank-deficient, its NaN coefficient made the filling NaN, and mstlFit called naInterp again without end. R's
  predict of a rank-deficient fit uses the estimable terms (the aliased one 0): done so (02d: equal to 6e-16).
- The degree: min(6, max(1, floor(n/10))) (was without the max: 0 below n = 10); 02d's n = 9 at frequency 2: equal.
- 02d-nainterp-range.R: the range check could not be reached with trends, spikes, half the series missing (out FALSE
  in 30 designs: the robust stl absorbs a wild filling). Reached with an alternating component (-1)^t and one cycle
  position missing in every cycle: the Fourier terms with K = 5 leave out the period-2 harmonic, so the regression
  puts minus the alternating sum of the observed values there; R's result is then exactly the linear interpolation,
  in every case where the rebuilt seasonal interpolation leaves [min - r/2, max + r/2] and only there (5 of 5, and 1
  case inside: the seasonal one). Implemented.
- The observed values: rStats.js returned (x - s) + s (1 ulp off at some points); R returns x there. Kept as given.
- Remaining after these: 02d's "alternating 0.3 one kept" (60 values) 1.5e-3, "quarterly rank-deficient" (40)
  2.9e-4, 02b's "30 of 12, 5 missing" (30) 1.2e-2: 02e-even-fill.R: R's filling equals ours to 1e-14 (c2-even.mts) and
  R's stl takes a scale other than 6 median at 2, 1 and 12 of its 15 passes: D0800 again.
- tsclean differed on odd lengths where naInterp agreed (1e-2 .. 0.4). 02c-tsoutliers.R (iterate 2 and 1, complete
  and with missing values): R's second pass finds outliers where the first found none (n 47 with 17:19 missing:
  index 44), and its replacements are not naInterp of x with the outliers removed. c2-tsclean2.mts: they are the
  values of naInterp(x1 with the outliers so far removed), x1 = naInterp(x with pass 1's outliers removed): each pass
  works on the series the pass before interpolated (missing values included), and the second pass's residuals at the
  formerly missing positions count in the quartiles. (Tried first: naInterp of x without them; of naInterp(x) without
  them; one extra outlier; the linear interpolation of x, of the interpolated series and of the seasonally adjusted
  series: none.) Done so; tsoutliers and tsclean then equal R in all 8 + 20 cases.
- nsdiffs dropped the missing values (input.filter(Number.isFinite)), moving the later values to other seasons:
  R 1 / ours 0 in 3 of 10 fixture cases and 8 of 30 designed. Now the missing values stay; mstl decomposes the series
  interpolated by naInterp (as before) and the strength's variances leave out the positions where the remainder is
  missing: the decisions equal R's in all 40 cases (the strength itself is not observable from R's output; that the
  variances leave out the missing positions rather than use the interpolated ones is not shown by these cases).
- Tests: test/naInterp147.test.ts (new: 8 naInterp, 8 tsoutliers, 2 tsclean, nsdiffs); fuzz1351-na-ts's KNOWN for
  na.interp and tsclean now D0800's (even length with missing values), nsdiffs's removed. 14 time-series test files
  pass.
- D1444 rewritten: r-bug (confirmed through D0800, linked to R002).

## 3. D1443: decompose, thetaf and pp.test with a missing value at an end (2026-12-18)

- The fixture (fuzz1351-na-ts): decompose gives values with the first or last value missing and stops on internal
  ones; thetaf gives values in 2 of 10 cases (a last NA, three internal NAs) and fails ("No model able to be fitted")
  in the others; pp.test gives values with the last value missing only.
- 03-end-missing.R (3 series of 48, missing 1, 48, 1:2, 47:48, 1 and 48; the same functions on the shortened series):
  - decompose: R accepts missing values at both ends (first, last, two at either end, both ends), additive and
    multiplicative. Our moving average with the NaN propagating and the figure's means over the values present
    (c3-decompose.mts): figure, trend, seasonal and random equal to 2e-15. Implemented: tsInput allows them, an
    internal one is R's error "time series contains internal NAs".
  - thetaf: with trailing missing values the forecasts equal thetaf of the shortened series, but not the intervals
    (1e-2): R runs ets on the series with the NA (skipped in the filter, its likelihood with n the length, D0812);
    c3-thetaf.mts: ets on the series with the NA, the slope from lm on the observed rows: R's mean and intervals to
    1e-5 (its optimiser). A first value missing: R fails ("No model able to be fitted", with "1 missing value
    deleted"); a seasonal ts with any missing value: R stops ("missing values in object").
  - 03b-thetaf-alpha.R (alpha near 0.2, so that the drift's (1 - alpha)^n shows n): with the last, the last two or an
    internal value missing, ours within 4e-5 of R's mean with n the length and with n the observed count alike (the
    optimiser's 1e-5 dominates): n left as the length. Two internal missing values: R fails.
  - pp.test: one trailing NA gives -19.541 where pp.test of the shortened series gives -19.126. c3-pp.mts: the
    regression without the row whose response is missing, and n - 1 (47) in n(rho - 1), in the variances' divisor and
    det(X'X) over all 47 design rows (all observed): R's statistic to 1e-13 in 3 series (four other mixtures 0.06 ..
    0.9 off). The same rule as kpss's with missing values (kpssMissing, log 108). Two trailing, a leading or an
    internal NA: R stops ("missing value where TRUE/FALSE needed"; a design row with NA). Implemented so.
- thetaf now accepts missing values without a seasonal period (ets skips them; the slope's lm on the observed rows;
  R's warning "n missing value(s) deleted" first, a new warning text) and stops with one ("missing values in object",
  R's message). Where R's ets fails (a first value missing) rStats.js fits: D1242 extended to thetaf.
- Tests: test/endMissing147.test.ts (new, 7); fuzz1351-na-ts's D1443 KNOWN replaced by D1242's for thetaf (R's ets
  fails); fuzz1351-timeseries-expsmooth: the thetaf constant-series KNOWN (D0814) became stale (the constant series
  with missing values now agree with R) and is left out for thetaf; tsEdge120: decompose's internal NA is R's message.
- Differences: D1443 rewritten (matched), D1242 and D0812 extended.

## 4. D1436: geeglm's per-row fields (2026-12-18)

- geeglm's fittedValues, linearPredictors, residuals and pearsonResiduals were one per input row with NaN at the rows
  left out, whatever naAction (fuzz1351-na-model's KNOWN D1436 for every case not under exclude). geepack's fitted
  values under na.omit have the rows of the model frame only (the rows of weight 0 included, D1448).
- Change: the four fields one per row of the model frame (frame index, as lm's fields: the rows used), padded by
  geePredict without new data under "exclude" (padOut, as before; it had nothing to pad) and by naResid. geeQIC took
  mu at fit.rows[i] (an input row): now at its frame index (the input row less the rows left out before it).
- R: fuzz1351-na-model's geeglm cases (na.omit and na.exclude, R's fitted per row used / padded) now compare without the
  KNOWN and agree (no new probe needed). gee.test.ts's "drops rows with missing ... ids" expected NaN at the input
  row: now length 3, and geePredict under exclude gives 4 with NaN at the row left out. 20 gee test files pass.
- D1436 rewritten (matched).

## 5. D1429: ksmooth with missing values (2026-12-18)

- 05-ksmooth.R (12 pairs, x.points 0 .. 14 by 0.5, box and normal, bandwidth 1 and 3; a missing y at 1, 4, 12, two;
  a missing x at 1, 4, 12, NA and NaN; and n.points 9): a missing y gives NA exactly at the points whose kernel window
  holds its x (box: |x - x0| <= bw/2; normal: within 4 sd), the other values those of the complete pairs: NA
  propagation, reasonable. A missing x: the box kernel's values at the upper points change (x[4] NA, bw 1: 5.5 at 12.5
  and 13 for 7.7 = the mean of 7.7 and y[4] = 3.3, the pair whose x is missing counted there), the normal kernel's are
  NA there; with n.points R stops ("'from' must be a finite number", range(x) NA). Not reasonable to imitate.
- Change: pairs with an observed x are kept (a missing y propagates NaN as R's), pairs with a missing x left out (as
  before). c5-ksmooth.mts: every y case equal to R's, every x case equal to the pairs with an observed x.
- Tests: smooth130ksmooth (a missing y: NaN at the points near it, normal and box); fuzz1351-na-vec's KNOWN now for a
  missing x only (checked against the refit); fuzz1351-smoothing-fns's KNOWN for ksmooth became stale (its cases have
  missing y only, now equal to R) and was removed. 7 ksmooth test files pass.
- D1429 rewritten: r-bug (suspected) for the missing x; the missing y matched. Tags corrected (D1429, D1443, D1444,
  D1499: the rules had added r-version, degenerate, large, output and convergence from words of the new texts).

## 6. D0678 / D1325: pageTest with missing values and one block (2026-12-18)

- 06-pagetest.R (PMCMRplus): a missing value is ranked after the observed values of its block, several in their order
  (two NA in block 3 at columns 1, 2: L 141; at 4, 2: L 148; a whole block NA: L 150 = the ranks 1..4 in order, not
  averaged), the block counts in n; NaN as NA; the long form the same; an NA group or block label: R's error "NA's are
  not allowed in groups or blocks".
- One block: R does NOT stop: pageTest of a 1-row matrix and the long form with one block give z 1.5588457268119895,
  L 30 (the fixture fuzz1351-tests-htestAfrd's "single" cases have values too). The "dim(X) must have a positive
  length" of D1325 belongs to PMCMRplus's Friedman-type comparisons (frdAllPairs*, frdManyOne*) with one block, which
  the KNOWN of that test already applied to. rStats.js's pageTest already gave R's value for one block. So one block is
  NOT made an error (the brief's premise came from D1325's text, which mixed the two); D1325 rewritten to say so.
- Change: the matrix, long and formula forms rank a missing value (NaN) after the observed ones in its block (the long
  form's cells tracked by a filled mask, NaN no longer the "empty" sentinel); infinite values stay an error. The formula
  form (rStats.js's own) keeps the rows with a missing y in their cells (blockData's keepMissingResponse: the frame of
  the treatment and block only, the response read at its rows), drops the rows without a treatment or block, and
  "fail" stops on any missing value. c6-page.mts: all 16 values equal R's (matrix, long, formula).
- Tests: pageTest.test.ts (R's values; the formula form's omit test rewritten: a whole block of missing y stays, as the
  long form); fuzz1351-na-group's and fuzz1351-tests-htestAfrd's pageTest KNOWN removed (now equal to R). 7 files pass.
- D0678 matched; D1325 rewritten (r-fails: the Friedman-type comparisons with one block; pageTest as R).

## 7. glmConfint: limits that are not roots (2026-12-18)

- Collected with a temporary hook (not committed): every limit whose recomputed z misses the cutoff by more than 1e-6,
  over glmConfint.test, fuzz135-models, degenerate134-models, -models2 and 134b-models: 41 lines, 30 unique limits
  besides the 1e-10-weight case of the first batch (dumped with their data to $CLAUDE_JOB_DIR/tmp/w1num2/zcases.json;
  c7-profile.mts recomputes their profiles from public glm fits with the coefficient in the offset).
- The kinds:
  1. flat (z at the "root" 0 or below 1% of the cutoff; 15 limits): separated binomial (y 0,0,0,1,1,1: 745.14, where
     exp(-eta) underflows; up to 2e13), saturated cloglog and cauchit, a quasi-separated logit (n 30, B 7771),
     quasibinomial probit with dispersion 7e-13. The likelihood ratio statistic is 0 along the whole search: the profile
     does not reach the cutoff before the fits leave the double range. Correct result: an infinite limit (the
     interval is unbounded in the direction of the separation).
  2. exact fits (8 limits): gaussian identity and Gamma with dispersion 8e-34 .. 4e-32, se 1e-17: the deviance cannot
     resolve the profile (z jumps 0 -> 20 within one standard error); the "roots" were the estimate or 2.6 ulp off.
     The profile's limits tend to the Wald ones as the interval shrinks: b + c se.
  3. jumps (7 limits): z at the root -2.14, 1.27 (separated poisson far out, 4.7e14), -2.28 (quasibinomial probit),
     -1.12 and 0.40 (cauchit n 15, B -8.9e7: the grid from fresh starts gives z 1.40 at B + se and 4.70 at B + 4 se, so
     a root exists there but the restricted fits from the search's last start reach other maxima), -1.77
     (inverse.gaussian log: z -1.77 and -4.18 at the same b from different starts), -1.91 (cauchit Rao). The computed
     profile is not a function of b alone (non-concave likelihoods): NaN (D0470's "a limit the profile does not give").
     A better root for the cauchit case would need the global maximum of each restricted fit: not attempted.
  4. within the precision of the deviance rule (2 limits, quasi families with test "Rao": z -1.96003 and -1.95995 for
     -1.959964): roots; the check's tolerance is 1e-4 (1e-6 kept for the weights far below 1, D1495).
- Change: limitAt checks every root (one more restricted fit per limit): exact fit -> Wald (estimated dispersion,
  residuals <= 1e-12 of max |y|, c se <= 1e-8 max(1, |b|)); flat -> +-Infinity; else NaN. Ordinary fits unchanged
  (16 glmConfint test files pass; the D0514 comparisons with R still within 1e-3 standard errors).
- c7-degenerate.mts before (a worktree at the commit before, $CLAUDE_JOB_DIR/tmp/w1num2-before) and after on
  degenerate134-models's data: sep's slope upper 745.14 -> Infinity; quasi's intercept lower -2.6e12 -> -Infinity and
  slope upper 2.0e13 -> Infinity; pois1's -4.7e14 and 8.2e13 -> NaN; n_eq_p's 745.14 -> Infinity; gauss_perfect and
  gamma_const -> the Wald limits (last bits); the others unchanged.
- Tests: glmConfint.test.ts (3 new cases); fuzz135-models: a KNOWN for infinite limits (D1500) before D0470's (whose
  reason now includes the jumps); degenerate134-models's reasons for sep, quasi, pois1, gamma_const, n_eq_p rewritten
  (they said "rStats.js NaN" where it returned the false roots).
- Differences: D1500 (design-choice).

## 8. Three findings of experiments/w147/w1/01-batch (2026-12-18)

- c8-batch.mts: (a) metamean(n = c(10, 12, 15, 9), mean = c(2.1, 0, 3.4, 2.8), sd = c(1, 0.8, 1.2, 1.1), sm "MLN"):
  rStats.js k 3 (the study with mean 0 left out, dataUsage nonFinite TE and seTE), TE.common 1.0776058027967745,
  TE.random 1.018160145448533; R k 4 with TE -Inf, 1.0776058 and 1.0181601: equal. D1501 (design-choice).
  (b) dnbinom(1e100, 1e300, mu 1e100, log): rStats.js -116.04819318290696 = dpois(1e100, 1e100, log) (the fix
  e1bcb1d8b of this branch's first batch); R +5e-101 (not a log probability). D1502 (r-inaccurate, as asked).
  (c) qccGroups with every sample label missing: rStats.js "qccGroups: every sample label is missing" (f40b97415); R's
  qcc.groups "invalid 'type' (list) of argument" (an internal message), not in 01-batch but in
  experiments/levels146/09-fixes/04-qcc-groups.txt. The database has matched entries for errors in both (D0584,
  D0591), so D1503 (matched).

## The whole suite (Node 24, at 6e59333b3)

- 1152 files, 13545 tests, 611 s: 1 failed: rIndexDoc (docs/r-functions.md not the output of scripts/r-index.mjs:
  naInterp's description changed). Regenerated (`node scripts/r-index.mjs > docs/r-functions.md`; the Japanese one
  unchanged); the file passes. tsc --noEmit clean; differences check ok (1503 entries); api-ja-extract: 0 stale.
- New warning text: thetaf's "n missing value(s) deleted" (R's, first in its warnings). None other added.
