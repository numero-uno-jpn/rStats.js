# check135-fixmeta: the fixes of the meta-analysis errors of 1.35.0's check (to be published as 1.34.1)

The log of the fixes of briefs/check-1.35/meta-done.ja.md (BUG-meta-1 to 9, 11 to 22, 24, 25 and NEW-meta-6), in time
order, failed attempts included. Base: dev/check-1.35 at 8038340c (checked with `git log --oneline -3` first). R runs on
`rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2, metafor 5.2.1, meta 8.5.0) with `--network none --memory 1200m`, every
script through `node scripts/r-experiment-check.mjs`. Only the output of exported functions, the help pages (printed
with `print(help(topic, package = ..., help_type = "text"))`) and papers were looked at; no source of R or of the
packages. The user's decisions of 2026-12-03 are in the brief of the task (knha without "adhoc", SJ by the papers or
else R, NEW-meta-6 as R, `nullEffect`, k = p as R, 1 s per call).

## 1. Reading

- `experiments/check135-fixmeta-help.R` (output not kept: the help pages of rma.uni, confint.rma, escalc, rma.mh,
  rma.peto, regtest, predict.rma, metabias, metabin, metaprop, meta-package). What was used:
  - ?rma.uni: "For the ML, REML, and EB estimators, the Fisher scoring algorithm makes use of step halving (Jennrich &
    Sampson, 1976) to guarantee a non-negative estimate." "The Sidik-Jonkman estimator starts with a crude estimate of
    tau^2, which is then updated as described in Sidik and Jonkman (2005b, 2007)."
  - ?confint.rma: "it is also possible that the lower and upper confidence interval bounds for a variance component
    both fall below zero. Since both bounds then fall outside of the parameter space, the confidence interval then
    consists of the null/empty set. Alternatively, one could interpret this as a confidence interval with bounds [0,0]
    or as indicating 'highly/overly homogeneous' data."
  - ?metaprop: "By default (null.effect = NA), no hypothesis test is conducted ... An overall proportion of 50%, for
    example, could be tested by setting argument null.effect = 0.5."
  - ?metabias: Harbord "based on a weighted linear regression utilising efficient score and score variance (Harbord et
    al., 2006, 2009)"; nothing on the risk ratio.

## 2. rma (BUG-meta-1 to 6, 11, 12; src/models/metaAnalysis.ts)

- BUG-meta-1: the Knapp-Hartung factor s2 = QE(tau2) / (k - p) without max(1, .).
- BUG-meta-2: with test "t" or "knha" and m > 1, QM / m (the F statistic); the p-value is the same.
- BUG-meta-3: EE/FE H2 = QE / (k - p) (k = p: 1), I2 0 when k = p.
- BUG-meta-5: HSk's correction k / (k - p), and its standard error with (k - p) / k.
- BUG-meta-6: `buildDesign(..., dropFirst)` (rma only): the redundant columns are dropped before comparing with k; rma
  then throws "Number of parameters to be estimated is larger than the number of observations." for k = p with p > 1
  and a random-effects estimator. First version without `p > 1`: test/degenerate134-mixmeta.test.ts (rma.one: R fits
  one study with REML, DL, HE, PM), test/numerics15.test.ts and test/metaAnalysis.test.ts (case 25) failed, so one
  study without moderators fits as before.
- BUG-meta-12: Riley's df max(1, k - p - 1).
- BUG-meta-11: the profile likelihood bounds use the REML likelihood for a REML fit and the ML likelihood for every
  other (probe 2 of the check: R's are where 2 (ll_ML(estimate) - ll_ML(tau2)) = cutoff). `weightedFit` returns
  `mlLogLik` too. The fuzz's one ML PL case agrees.

### SJ (BUG-meta-4): the papers

- The user's decision: the papers' definition, else R. Searched (WebSearch, WebFetch) for Sidik and Jonkman (2005a, J
  Biopharm Stat 15:823, "A note on variance estimation in random effects meta-regression"; 2005b, JRSS C 54:367; 2007,
  Stat Med 26:1964) and for secondary sources with the meta-regression form (Viechtbauer et al. 2015 Psychol Methods
  20:360; the Stata manual of `meta regress`; Veroniki et al. 2016 on PMC). None of the full texts could be read: the
  publishers' pages are behind a paywall, um.es gave 502, core.ac.uk and ResearchGate 403, the Stata PDF's text could
  not be extracted (no pdftotext here), PMC answered with a browser check; Veroniki et al. (read) have no SJ formula
  with moderators. The papers known (2005b, 2007) define the crude start sum (yi - mean(yi))^2 / k for the model
  without moderators; the extension to moderators could not be checked.
- So R's (the user's rule): the crude start about the unweighted mean of the estimates, whatever the moderators
  (`sjCrudeStart`, also in the SJ standard error). Equal to R's in the fuzz (11 rma, confint, predict, subgroup cases).

### Step halving (BUG-meta-9)

- First version: halve a step that goes below 0 until it does not. The fuzz's BUG-meta-9 case (metacor#2322) agreed,
  and so did R's early stops at the scale 1e-3 (D0806: both stopped after one halved step). But test/meta.test.ts
  failed: at a maximum on the boundary REML now stopped at 6e-14 (tau 2.5e-7 against R's 6.3e-8, both rounding
  residues; the test treats R's tau2 near 0 as R's artefact only when rStats.js's is exactly 0).
- Second version (kept): a step below 0 goes to 0 where the score at 0 is <= 0 (the likelihood decreases from 0: the
  maximum is on the boundary, as before 1.34.1), otherwise it is halved. metacor#2322 agrees (REML 0.0275), the meta
  fixtures pass. The D0806 cases differ again (rStats.js 0, R a small positive value): the REML (ML) log-likelihood at
  0 is higher than at R's tau2 in all four rma cases (352: 56.985 against 55.218; 582: 121.787 against 121.662; 593:
  -3.92236 against -3.92254; 685: 58.203 against 55.768), and for the Thompson case metabias#2482 (21.2052 at 0,
  21.1988 at 1e-6, 21.1419 at 1e-5). The D0806 entries are back in the fuzz test.

### NEW-meta-6 and probe 1

- `experiments/check135-fixmeta-probe1.R` / `.json` (1 min): (a) null.effect: the null value used is TE - statistic
  seTE: logit(0.3) for PLOGIT, asin(sqrt(0.3)) for PFT and PAS, 0.3 for PRAW, log(0.3) for PLN, 2.5 and log(2.5) for
  MRAW and MLN, log(0.06), 0.06, sqrt(0.06), sqrt(0.06) for IRLN, IR, IRS, IRFT; the default NA everywhere. (b) The
  empty Q-profile set of fuzz case 895: random [0, 0, 0, 1] in every column, `ci.null` TRUE, `lb.sign` and `ub.sign`
  "<", no warning or note in the warnings (none of the 17 fuzz cases had one).
- confintRma: upper bound 0 (I2 0, H2 1), `ci.null` true and the signs "<" for the empty set.

## 3. escalc, rma.mh, rma.peto, regtest (BUG-meta-7, 8, 13 to 15)

- BUG-meta-7: the 2 x 2 measures recode +-Inf (yi or vi) to NaN with R's warning, as escalcCounts. PETO now gives
  1 / V (Inf for V = 0) so that a table without events or non-events warns as R's (rma.peto#1404).
- BUG-meta-8: SMD's warning when |yi| > 2 (R's text with its "\n").
- BUG-meta-14: "n study/studies with NAs omitted from model fitting." with n = the tables given less those the method
  uses (k.all - k), between the escalc warning and "Some yi/vi values are NA." (the order of the 25 fuzz cases).
- BUG-meta-15: QE as the plain sum when a variance is 0 (Inf), I2 NaN where QE is NaN or Inf, H2 1 when the method uses
  one table. (The df of H2 stays k.yi - 1: rma.mh#1303 and rma.peto#1427, #1475 have H2 = QE / (k.yi - 1).)
- BUG-meta-13: regtest's lm path divides the two columns by powers of two near their scales, solves, and maps the
  coefficients and (X'X)^-1 back.

## 4. meta's functions (BUG-meta-16 to 22; src/meta/)

- BUG-meta-16: `nullEffect` (MetaNullEffectOptions) on metaprop, metamean, metarate, default NaN, transformed as probe 1;
  metaCore takes it as the internal `nullTE`. `node scripts/option-keys.mjs --write` changed only metaother.ts
  (checked by the checksums of every src file before and after). metapropGlmm is not changed (see the report).
- BUG-meta-17: the Q.Cochrane warning when Q.Cochrane = TRUE is given and not (MH and DL): the table of the fuzz cases
  (FALSE never warns; TRUE warns for every other method or estimator).
- BUG-meta-18: RR leaves out only the studies without events in both groups. The studies with all events: R's seTE
  0.0976 (10/10 against 10/10, incr 0.5), 0.0494 (20/20), 0.1348 and 0.0690 (incr 1) of probe 3 of the check are
  sqrt(1/n1 - 1/(n1 + incr) + 1/n2 - 1/(n2 + incr)) to all digits, and so are the 13 such studies of the fuzz (incr 0.1,
  0.5, 1); the studies with all events in one group only keep the old formula (1718: 89/90 against 90/90 agrees).
- BUG-meta-19 (the seTE Inf of an OR study left out): done first (seTE Inf for OR by MH or the inverse variance, NaN for
  Peto without allstudies: the table of the fuzz), but test/fixtures/meta.json stores R's Inf as null (jsonlite
  `na = "null"`), so test/meta.test.ts ("metabin > zero") failed with Inf against NaN. Changing test/meta.test.ts is
  outside the files of the task (the edit was refused), so the fix was taken back; the fuzz test keeps it as
  BUG-meta-19 (6 cases).
- BUG-meta-20: MH with DL and Q.Cochrane: lower and upper tau2 and tau NaN.
- BUG-meta-21: Thompson's meta-regression with the fit's methodTau.
- BUG-meta-22: the variance of Kendall's S corrected for ties in both rankings (Kendall's formula): metabias#2491
  85.823462215565897 (R's) and metabias.bin#2601 53.282267219028881 to all digits.

### Harbord with sm RR (BUG-meta-24): two experiments, unresolved

- Experiment 1 (on the R values of the fuzz, no R run): the efficient score of the log risk ratio, Z = (ad - bc) /
  (b + d), with V = n1 n2 m1 / (N m2) and with N - 1: t 0.834 and 0.841 against R's 0.859 (2595), 0.690 against 0.293
  (2596), -0.040 / 0.021 against -0.005 (2597), -0.886 against -1.344 (2613), 1.593 against 2.165 (2620).
- Experiment 2: the same and the OR's score with the hypergeometric-like V on the cells with the increment 0.5 for the
  studies with a zero cell: none near R's (2595: 2.29 to 2.37 against 0.859).
- Not followed further (the brief's two experiments).

## 5. Speed (BUG-meta-25)

- Timing of every meta call of the fuzz (a script in the job's tmp): metainf#2755 9.9 s, metagen#1564 8.5 s, #1585 7.1 s,
  metacum#2803 3.0 s; metagen 23.5 s, metainf 18.1 s, metacum 8.6 s in all.
- pWeightedChisq's series (O(K^2) for K terms) up to K = 20000: lowered to 2000 (above, Imhof's integral). The J and BJ
  intervals of the 376 fuzz calls changed by at most 2.2e-10 relative; 29.8 s became 8.5 s. 500 instead of 2000: no
  faster (8.3 s), 1.5e-9.
- genqInterval's bisection to 1e-15 (about 50 cdf evaluations per bound) replaced by regula falsi with the Illinois
  modification and a bisection step where a step does not halve the bracket: 4.9 s, at most 4.2e-9 relative.
- The slowest left (metagen#1594, two studies, 1 s) had the weights of the generalised Q spread over 1e14: M = S^(1/2)
  (A - a a' / sum a) S^(1/2) has rank k - 1, and its zero eigenvalue came out as a rounding residue above the cut of
  pWeightedChisq. The smallest eigenvalue is now left out: 3.9 s for the 376 calls, slowest 0.19 s. #1594's upper bound
  moved from 1945.18243 to 1945.12320, the closed form of two studies (Q_a = h (y1 - y2)^2 is h (v1 + v2 + 2 tau2)
  chi2_1, h = a1 a2 / (a1 + a2)) 1945.12320000515 (R gives its search end 100, NEW-meta-5): the old value was wrong by
  3e-5.
- metainf and metacum: the steps do not report a tau2 interval, so metaCore skips it there (internal `noTauCi`).
  metainf 18.1 s -> 0.43 s, metacum 8.6 s -> 0.47 s.
- The fuzz test: 70 s -> 17 s (9 s once the R results are cached by the OS); the 400 s timeout is gone.

## 6. The fuzz test and the regression tests

- test/fuzz135-meta.test.ts: the KNOWN of the fixed errors removed (and their now unused helpers); added or changed:
  NEW-meta-3 (R2 of EE fits, before NEW-meta-4 so that it is not caught there), BUG-meta-19, D0668 for two confint lower
  bounds at the scale 1e-8 (R's uniroot at the control's tol 1e-12, absolute: 8e-14 and 2e-13), the D0806 entries with
  the likelihood check above, the metaprop/metamean/metarate entry is now NEW-meta-5 only. The confint cases of SJ and
  HSk with moderators whose upper bound R caps at 10 tau2 (752, 891) fall under NEW-meta-5. Passes:
  `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-meta.test.ts`.
- `experiments/check135-fixmeta-oracle.R` / `.json`: R's values of 27 fuzz cases (data copied in by a generator in the
  job's tmp), of probe 3's all-events tables and of probe 1's null.effect calls; test/fix135-meta.test.ts (20 tests)
  compares with them (tol 1e-8, 1e-6 where R's uniroot or the meta control is in the way, said in the test).
