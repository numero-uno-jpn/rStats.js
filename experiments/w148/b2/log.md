# B2 (tests and ROC) log, 1.48.0

## Decisions and results
- Item 1 (pROC): ciSe, ciSp, ciThresholds, coords/ciCoords input, smoothRoc fitdistr done and compared with R (fixture rocCi, oracle/rocci.R, 61 cases;
  experiments 01-06). logcondens not done (a log-concave MLE: days). fitdistr's grid is seq(min, max, n) of all the values, the densities cumulated as the
  kernel ones (found from n = 3, 4 and a ratio fit).
- Item 2 (D0614): digitsRank done (p-values, asymptotic interval; exact interval stops: 3 experiments did not give the rule, 08); Kendall O(n log n) done
  (exact integers, test/kendallFast.test.ts); Fisher hybrid not done.
- Item 3: ScheffeTest with several terms not done (needs a formula and data API and unbalanced designs; experiment 09 has R's balanced output);
  power.williams.test not found/not done.
- Item 4 (D0615): kappa invZ done (experiment 07).
- Item 5: boot_log_TOST not done (experiment 10 has R's output; bootTTOST differs from TOSTER by design); the epiR families, powerSurvEpi, survivalROC NNE
  were already in (oracle/episimpleest.R, powersurvepi2.R, survivalrocnne.R).
- found.md B2 items (mcr Theil-Sen ties, free1way mu, R018): not started.

## 判断待ち
- fitdistr tolerance 5e-4 for the four optimizer fits (R's own fit is 5e-4 off the optimum: 06). Other choice: copy R's optim; not done.
- digitsRank with confInt and an exact test is an error (the other choice: ignore the digits in the interval, wrong numbers).

## 残り
- Fisher hybrid (the network algorithm's hybrid, days), ScheffeTest several terms (half a day), power.williams.test (unknown function), logcondens (days),
  boot_log_TOST (a day), the three found.md items (R018 needs the R-devel image), digitsRank's exact interval (rule not found).
- ja: the demo title of roc-ci-bootstrap, docs/ja/r-functions.json (3), D0614, D0615, D0891, D1584, D1585 carry [ja-todo].
- api-ja: docs/ja/api not regenerated (reverted); CS contracts, warning catalogue, format dictionaries (no new table labels).
- oracle/rocci.R does not pass scripts/r-experiment-check.mjs (call_with, unclass: as the other oracle files); the experiments 01-10 do.
