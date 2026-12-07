# 1.35.1 P3: afex's aov_ez (fuzz1351-tests-Baovez) — recorded and sorted (2026-12-05, session 57)

New experiment of the tests area's group B (aovEz was left until the owner allowed afex: decided 2026-12-05; afex
1.5.1 is in the oracle images; scripts/r-experiment-check.mjs allows the package and lists its 22 exported functions,
lmer already there; every existing experiment still passes the check unchanged). x86_64 R by standard input,
black-box only.

## Experiment

- Long data of 4-5 (smallN) or 8-14 subjects: design default (one within factor W, 3 levels), between (G, 2
  levels, alternating), mixed (G and W), two (W and V, 3 x 2); y = 10 + subject effect + effects + noise (normal, heavy
  or skew), the axes on y (na, ties, outlier, constant, then the scales and offset). Options set by the maker (all
  custom): type 2 or 3, correction GG / HF / none and es ges / pes / both in anova_table, observed the design's first
  factor or all of them. Recorded: afex's anova_table, and for within designs car's pval.adjustments (the rows with
  epsilons). Seeds 1353501-1353503 (21, 21, 25 rows, every one of the 669 tuples), each level alone from 1353531:
  90 cases, R under a minute. A trial run in arm64 R first found nothing to fix.

## Sorting: 14 kinds, all known (newBySet 0 / 0 / 0); the test is on

- afex's warning for subjects removed for a missing response prints their rows after "Below the first few rows (in
  wide format) of the removed cases with missing data." (R's print of a data frame); rStats.js's warning stops before:
  the test cuts R's message there (NEW-Baovez-1, design).
- D0457: an error SSP matrix of 0 (a constant response, or constant within subjects): rStats.js's warning, no
  corrections, F 0 / 0 NaN; car's values are those of the rounding residue (F 0, p 1, eps 1).
- NEW-Baovez-2 (R's failure / tolerance): the response far from 1: R fails at 1e300 ("infinite or missing values in
  'x'"), and both directions of "residual sum of squares is 0 (within rounding error)" appear only there; at 2^-20
  (pow2, an exact scaling) R's GG-corrected df is 2 for rStats.js's 1.53 (case 6), and scaleTiny gives R's F NaN:
  absolute tolerances. rStats.js agrees with R on every case of a usual scale.

Nothing to fix in rStats.js. Proposed entries (P6): NEW-Baovez-1 (the shorter warning), NEW-Baovez-2.
