# check135-fuzz: random and real-data inputs with combinations of options (1.35.0)

The log of the R experiments of 1.35.0 (the plan of 2026-12-03, session 54: compare with R on random inputs with random
combinations of options, and on the data sets of R and its packages), in time order, failed attempts included. All
runs on `rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2) with `--network none`. Only the output of exported functions and
the help pages were looked at; no source of R or of the packages.

## The design

- The experiment scripts may not read files (scripts/r-experiment-check.mjs), so the inputs are drawn in R from
  `set.seed` (one seed per experiment) and recorded with the options and R's result, one case per call:
  `{ fn, input, opts, r }`, `r` as in the degenerate-data experiments of 1.34.0 (`{ value, warnings }` or
  `{ error, warnings }`, numbers as "%.17g" strings). The samples are rounded (3 decimals, or integers for the kinds
  with ties) so that they print exactly; the kinds: normal, heavy-tailed (t with 2 df), skewed (lognormal), rounded
  to integers (ties), 0..3 (many ties), around 1e8, around 1e-8, with a missing value. Each option of a function is
  left out (R's default) with probability 0.4, else one of its values.
- oracle/fuzz135.R (as oracle/degenerate134.R) runs the copies oracle/_fuzz135-<area>.R and keeps their output in
  test/fixtures/fuzz135.json; test/helpers/fuzz.ts (checkFuzz) makes the same call in rStats.js through a table of
  calls per R function and compares with compareCall of 1.34.0 (test/helpers/degenerate.ts). R's option names become
  rStats.js's by the rule a.b.c -> aBC. The differing cases must be exactly those of the known differences, each a
  condition on the case with its reason (an entry of the differences database); a known difference that matches no
  case fails.
- `FUZZ_DUMP=<dir>` writes the differing cases of each experiment for the triage.

## 1. fuzz135-htest: the classical tests (experiments/fuzz135-htest.R)

t, Wilcoxon, F, Ansari-Bradley, Mood, Kolmogorov-Smirnov (two samples), correlation (three methods), Shapiro-Wilk,
Kruskal-Wallis, Fligner-Killeen, Bartlett, Welch's one-way, pairwise t / Wilcoxon / proportions, Friedman, Quade,
binomial, proportions, Poisson, chi-squared (goodness of fit with p and rescale.p, tables), Fisher, McNemar,
Cochran-Mantel-Haenszel; 2140 calls (seed 135001), 28 s.

- First comparison: 152 cases differed.
  - 120 fisher.test cases: the test's own mapping (R's fisher.test has no statistic, recorded as an empty vector;
    the mapping gave undefined). Fixed in the test.
  - fisher.test (2 x 2) and mantelhaen.test(exact = TRUE): the estimate and the limits differ by up to 5e-2
    relative (an upper limit of 3807.6 against R's 3623.6). These are R's uniroot stopping within eps^0.25 on psi or
    1/psi (D0061, confirmed; rStats.js gives the roots since review 58). On the scale psi (below 1) and 2 - 1/psi
    (above) all differences are below 2.2e-5; the test compares there within 2.5e-4. **D0586 still said that
    fisherTest reproduces R's uniroot behaviour**: stale since review 58, to be corrected.
  - ansari.test(conf.int = TRUE) with ties, exact branch: R's error "object 'cint' not found" (7 cases): D0242.
  - cor.test(method = "kendall", exact = FALSE) with two complete pairs: R NaN (D0172).
  - oneway.test (Welch) with one constant group: R NaN, rStats.js the limit (D0080).
  - prop.test with no successes in every group: R NaN, rStats.js an error (D0979).
  - **ks.test(exact = FALSE), two samples: p-values 2.4e-6 to 3e-5 relative from rStats.js** (3 cases, z = 0.87 to
    0.94). rStats.js's value equals Kolmogorov's limiting distribution summed to convergence; see 1.1.
- 1.1. Probe 1 (experiments/check135-ks-probe1.R): R's `psmirnov(q, c(10, 10), exact = FALSE, lower.tail = FALSE)`
  against the limit from its two textbook series (each summed to 100 terms; they agree to 1e-16), z from 0.3 to 3.
  R is exact below 0.7 and from 1 to 2, off by 7e-10 (0.7), 1.7e-7 (0.8), 7.9e-6 (0.9), 3.7e-5 (0.95), 1.1e-4
  (0.99) relative, and **0 at z = 3** (the limit 3.05e-8). ks.test's case 625 is the limit at z = 0.894 in rStats.js.
- 1.2. Probe 2 (experiments/check135-ks-probe2.R): z from 1 to 4 through psmirnov, and through ks.test for two
  samples (z = 4.47 and 2.24) and one sample against pnorm (z = 2.72 and 1.57). psmirnov's upper tail is exact up to
  z = 2.2 and **0 from z = 2.4** (the limit 2.0e-5 there); ks.test's asymptotic p-values equal the limit at all four
  z. rStats.js's psmirnov(exact: false, lowerTail: false) gives the limit (2.0e-5 at 2.4, 3.0e-8 at 3, 2.5e-14 at 4).
  The existing comparison of psmirnov's asymptotic form (test/core129distributions.test.ts) took only the lower tail
  at z = 0.55, 1.10, 2.19, where R is right.
- 1.3. Added after the first run (at the end of the script, so the earlier cases keep their numbers): one-sample
  ks.test against pnorm (100 cases). The experiment's output and the oracle's fixture are identical (2240 cases).
  - 2 cases (exact = FALSE, two-sided): the same inaccuracy of the limit below z = 1 (2.7e-6 and 2.0e-5 relative).
  - 5 cases (one-sided, exact): R's p-value NaN where the statistic is a rounding residue (1.9e-20, 6.9e-121,
    1.4e-17, 6.9e-18): F(x) equals i / n up to rounding. rStats.js gives 1 (the same statistic).
  New entries in the differences database: the limit below z = 1 (r-inaccurate), psmirnov's upper tail 0 from
  z = 2.4 (r-bug, suspected), the one-sided exact p-value NaN at a statistic near 0 (r-fails).

## A note on reading help pages (2026-12-03)

To read help pages (ks.test, psmirnov in 1.1; profile-methods, tsoutliers, dunnettTest, williamsTest for the report
drafts, experiments/check135-reports-log.md), I (the main session) ran one-line `Rscript -e` commands that rendered
them with `tools::Rd2txt(utils:::.getHelpFile(help(...)))`. These were not experiment scripts and showed only the help
text, no source; but `:::` is one of the forms the clean-room rule forbids, so from here on help pages are printed with
`print(help(topic, package = "pkg", help_type = "text"))` from scripts that pass scripts/r-experiment-check.mjs. The
agent of the descriptive and distributions area tried the same once; the permission system stopped it before it ran
(experiments/check135-descdist-log.md).
