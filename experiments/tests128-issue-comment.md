Experiments of 1.28.0 (clean room: help pages read as text (and as LaTeX for the formulas the text omits), the
exported functions' output, no source of R or of the packages; R 4.6.2 x86_64 in `rstats-oracle-amd64:4.6.2`,
PMCMRplus 1.9.12, irr 0.85, DescTools 0.99.60, pROC 1.19.1, qcc 2.7, BlandAltmanLeh 0.3.1; every script checked with
`scripts/r-experiment-check.mjs` (irr, DescTools, pROC and BlandAltmanLeh added), run with `experiments/rx.sh`). The log
in time order, the failed attempts too: `experiments/tests128-log.md`; the specification with the Choices:
`oracle/tests128-behaviour.md`; the fixtures `test/fixtures/tests128.json` (`oracle/tests128.R`, copies of the
experiments) and `test/fixtures/guide06.json` (`oracle/guide06.R`).

- Experiment 0: the help pages of the PMCMRplus tests, irr's kendall, DescTools's ScheffeTest, pROC's ci.auc, roc.test,
  var, cov, power.roc.test, smooth and coords, qcc's charts, BlandAltmanLeh.
- Experiment 1 (`tests128-mc1`): Conover (S² (N − 1 − H) is the within-group sum of squares of the ranks), Nemenyi
  (Tukey and Chisquare), the Friedman type (single-step with ptukey(k, ∞)), Scheffé (F = t²/(k − 1)): all digits; the
  Williams statistic from PAVA over the control and the doses (found from the ratio to a first candidate).
- Experiments 2 and 3 (`tests128-will1`, `-will2`): Williams's critical values read from designs whose values depend
  only on df and n₀/nᵢ: the rows (df 5..120, ∞ as 1e6), the columns (doses 7 and 9 interpolated), β and the
  correction T − 0.01 β (1 − nᵢ/n₀): all digits.
- Experiment 4 (`tests128-shw1`): Shirley-Williams's permutations: one `sample(x)` of all the data per replicate
  (two other schemes failed).
- Experiment 5 (`tests128-kw1`): kendall (with and without the tie correction, missing values), ScheffeTest's
  pairs, contrasts and names: all digits.
- Experiment 6 (`tests128-mc2`): the edges (two groups, groups of one, constant data, missing and infinite values,
  unsorted data, factor levels) and R's errors.
- Experiments 7 to 11 (`tests128-roc1` to `-roc5`): partial-AUC bootstrap (McClish's correction as a linear map),
  ci.auc's median, the specificity and sensitivity tests; Obuchowski's variance from pROC's binormal fit
  lm(qnorm(sp) ~ qnorm(se)) without the A-B covariance term, its covariance with C(B₁, B₂) = B₁B₂ (ra² + rn²/R)/2 and
  Pearson's correlations, the partial forms (over the specificity limits for roc objects, the FPR limits for lists),
  power.roc.test's three forms (V0 = 2 v₁ − 2 c): all digits.
- Experiment 12 (`tests128-examples`): the API reference's examples.
- Section 13: the edge-case checks on rStats.js's side (scales 1e±300, a shift of 1e8, large designs, the table's
  ends, pROC's limits); the many-to-one p-values on finite df take about 1 s per comparison (documented).

The sixteen Choices are in `oracle/tests128-behaviour.md`, confirmed one by one: 1 to 15 as recommended; 16 changed:
Obuchowski's variance includes the delta method's A-B covariance term, which pROC's var leaves out (pROC's cov(r, r)
keeps it, so that pROC's var and cov disagree); log section 14.
