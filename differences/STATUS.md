# Differences from R: status

Generated from the database in this directory by `node scripts/differences.mjs render`; do not edit. How the database works: [README.md](README.md). The documents: [docs/differences-from-r.md](../docs/differences-from-r.md), [viewer](../docs/differences/index.html).

891 entries (489 list items, 402 table rows) and 15 reports.

## By class

| Class | Entries | Meaning |
|---|---|---|
| `r-inaccurate` | 157 | R's value is numerically inaccurate; rStats.js is closer to the truth (checked against a high-precision reference) |
| `r-fails` | 270 | R stops, returns NA/NaN/Inf or hangs where a value exists; rStats.js returns it |
| `r-bug` | 11 | R (or the package) gives a wrong result: a suspected or confirmed bug; rStats.js does not imitate it |
| `design-choice` | 377 | rStats.js deliberately differs (interface, defaults, conventions, scope, an exact method instead of an approximation) |
| `matched` | 42 | rStats.js deliberately matches R, including R's quirks |
| `unsupported` | 34 | a feature of R that rStats.js does not offer |
| `note` | 0 | background or context, not a difference by itself |

## Bugs in R: the verdicts

| Verdict | Entries | Meaning |
|---|---|---|
| `n/a` | 877 | not a question of a bug in R |
| `suspected` | 9 | an error in R is suspected (from the output; not yet confirmed) |
| `confirmed` | 5 | an error in R confirmed (by reading R's source outside the clean room, by the maintainer, or by a fix in R) |
| `not-a-bug` | 0 | R's behaviour is intended or defensible |
| `undecided` | 0 | under investigation |

## Review

18 reviewed, 873 not yet (the classes and verdicts set at the import are guesses from the sections and keywords until reviewed).

## By section

| Section | Entries | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` |
|---|---|---|---|---|---|---|---|
| Where R is inaccurate and rStats.js is closer to the truth | 151 | 151 |  |  |  |  |  |
| Where R fails and rStats.js returns a value | 244 |  | 244 |  |  |  |  |
| Deliberate differences | 179 |  |  | 1 | 178 |  |  |
| Behaviour matched to R | 37 |  |  |  |  | 37 |  |
| Not supported | 27 |  |  |  |  |  | 27 |
| Competing risks | 11 |  |  |  | 11 |  |  |
| Parametric survival regression | 8 |  |  |  | 8 |  |  |
| Sample size and power for trial designs | 8 |  | 1 |  | 7 |  |  |
| Meta-analysis | 5 |  |  |  | 5 |  |  |
| Mixed models: confint and simulate | 5 | 1 |  |  | 4 |  |  |
| Small tests: Tamhane's T2, Page's test and Grubbs' test | 6 |  |  |  | 6 |  |  |
| Multivariate analysis: manova, lda and cancor | 2 |  |  |  | 2 |  |  |
| Cluster analysis and classical scaling: dist, hclust, kmeans and cmdscale | 10 |  |  |  | 10 |  |  |
| Autocorrelation, correspondence analysis and non-metric scaling (1.11.0) | 17 |  | 1 |  | 16 |  |  |
| Propensity score matching and conditional logistic regression (1.12.0) | 12 |  | 1 |  | 11 |  |  |
| Inverse probability of treatment weighting (1.13.0) | 16 |  | 1 |  | 15 |  |  |
| Multinomial logistic regression (1.14.0) | 7 |  | 1 |  | 6 |  |  |
| Stepwise model selection (1.15.0) | 6 |  |  |  | 6 |  |  |
| Mediation and moderation (1.16.0) | 9 |  | 3 |  | 6 |  |  |
| Tobit, beta regression and log-linear models (1.17.0) | 14 |  | 4 |  | 7 | 3 |  |
| Control charts and paired comparisons (1.18.0) | 12 |  | 1 |  | 11 |  |  |
| Time-dependent ROC (1.19.0) | 12 |  | 2 |  | 9 | 1 |  |
| Time series and meta-analysis (1.20.0) | 18 | 2 | 2 | 7 | 6 |  | 1 |
| Plot data (1.21.0) | 13 |  | 1 |  | 11 |  | 1 |
| Model formulas (1.22.0) | 6 |  | 1 |  | 3 | 1 | 1 |
| Estimated marginal means (1.23.0) | 9 |  | 1 |  | 7 |  | 1 |
| Estimated marginal means, continued (1.24.0) | 7 |  | 1 | 1 | 5 |  |  |
| Ordinal models (1.25.0) | 12 |  |  |  | 11 |  | 1 |
| Survival, continued (1.26.0) | 10 | 1 | 2 | 1 | 6 |  |  |
| Meta-analysis, continued (1.27.0) | 11 | 1 | 1 |  | 8 |  | 1 |
| Tests, the rest (1.28.0) | 7 | 1 | 2 | 1 | 2 |  | 1 |

## By version

| Version | Entries | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` |
|---|---|---|---|---|---|---|---|
| 1.11.0 | 17 |  | 1 |  | 16 |  |  |
| 1.12.0 | 12 |  | 1 |  | 11 |  |  |
| 1.13.0 | 16 |  | 1 |  | 15 |  |  |
| 1.14.0 | 7 |  | 1 |  | 6 |  |  |
| 1.15.0 | 6 |  |  |  | 6 |  |  |
| 1.16.0 | 8 |  | 2 |  | 6 |  |  |
| 1.17.0 | 12 |  | 2 |  | 7 | 3 |  |
| 1.18.0 | 15 |  | 4 |  | 11 |  |  |
| 1.19.0 | 12 |  | 2 |  | 9 | 1 |  |
| 1.20.0 | 18 | 2 | 2 | 7 | 6 |  | 1 |
| 1.21.0 | 13 |  | 1 |  | 11 |  | 1 |
| 1.22.0 | 6 |  | 1 |  | 3 | 1 | 1 |
| 1.23.0 | 9 |  | 1 |  | 7 |  | 1 |
| 1.24.0 | 7 |  | 1 | 1 | 5 |  |  |
| 1.25.0 | 12 |  |  |  | 11 |  | 1 |
| 1.26.0 | 10 | 1 | 2 | 1 | 6 |  |  |
| 1.27.0 | 11 | 1 | 1 |  | 8 |  | 1 |
| 1.28.0 | 7 | 1 | 2 | 1 | 2 |  | 1 |

## Reports to R and package authors

| Id | Package | Title | Status | Sent | Last checked | Entries |
|---|---|---|---|---|---|---|
| [R001](https://bugs.r-project.org/show_bug.cgi?id=19369) | R (stats) | Incorrect coefficient indexing for prediction intervals in multiplicative seasonal models | sent | 2026-11-27 |  | D0799 |
| [R002](https://bugs.r-project.org/show_bug.cgi?id=19370) | R (stats) | Incorrect median calculation in robustness weights for even-length series due to consecutive psort calls | sent | 2026-11-27 |  | D0800 |
| [R003](https://github.com/rvlenth/emmeans/issues/598) | emmeans | mvt adjustment for equivalence tests (delta > 0, side 0) uses the wrong correlation of the statistics | sent | 2026-11-29 |  | D0845 |
| R004 | coxme | The penalized df of a correlated first term with sparse levels does not follow from coxme's own variance matrix | unknown |  |  | D0866 |
| R005 | pROC | var(method = "obuchowski") omits the A-B covariance term (var(r) != cov(r, r)) | sent | 2026-11-30 |  | D0890 |
| R006 | urca | ur.pp builds the statistic with y_t instead of y_{t-1} (and a 1:0 loop with use.lag = 0) | unknown |  |  | D0804 |
| R007 | forecast | ocsb.test compares lags 1..maxlag on a common sample and reports and uses one lag less (off by one) | unknown |  |  | D0804 |
| R008 | forecast | ets: the damped trend of class 3 models at h = 1, and the seasonal index of the ANA/MNA interval coefficients one step early | candidate |  |  | D0801 |
| R009 | forecast | croston's last state, easter() on quarterly data, hw(simple)'s interval beta, thetaf's seasonal adjustment of the bounds | candidate |  |  | D0805 |
| R010 | R (stats) | ansari.test(conf.int = TRUE) with ties and an exact test: error "object 'cint' not found" | candidate |  |  | D0242 |
| R011 | R (stats) | The third derivative divides by h once instead of h^2 | unknown |  |  | D0574 |
| R012 | MASS | predict.polr ignores the offset of newdata | candidate |  |  |  |
| R013 | forecast | auto.arima skips the neighbours without the constant after ARIMA(0,d,0) without one | candidate |  |  | D0803 |
| R014 | forecast | meanf with missing values uses the length instead of the number of observed values | candidate |  |  | D0807 |
| R015 | DescTools | JonckheereTerpstraTest: two-sided p-values above 1 and negative exact p-values on R 4.6 | candidate |  |  | D0262, D0263 |

## Entries with a suspected or confirmed bug in R

| Id | Verdict | Reports | Text |
|---|---|---|---|
| D0242 | suspected | R010 | `ansari.test(conf.int = TRUE)` with ties and `exact` unset (or `TRUE`) \| error "object 'cint' not found" (with… |
| D0262 | suspected | R015 | `JonckheereTerpstraTest` (DescTools) two-sided \| can exceed 1 \| at most 1 \| |
| D0263 | suspected | R015 | `JonckheereTerpstraTest` (DescTools 0.99.60) exact p-value on R 4.6 \| negative: -1.727 for three groups of six… |
| D0574 | suspected | R011 | **Third derivative of a cubic Hermite spline** (`splinefunH`, and `splinefun` with `method: "monoH.FC"`, `deri… |
| D0799 | confirmed | R001 | `predictHoltWinters`, multiplicative intervals: the seasonal factors are taken cyclically (R reads them at fix… |
| D0800 | confirmed | R002 | `stl` with robustness weights: 6 times the true median of \|R\| (R takes a wrong order statistic for some even l… |
| D0801 | suspected | R008 | `forecastEts`: the damped trend of class 3 models at h = 1, and the seasonal term of the ANA / MNA interval co… |
| D0803 | suspected | R013 | `autoArima`'s stepwise search continues from the best model's own neighbours (R skips the neighbours without t… |
| D0804 | confirmed | R006, R007 | `ndiffs(test = "pp")` uses Phillips and Perron's statistic with the lagged level (urca's ur.pp uses the curren… |
| D0805 | suspected | R009 | `croston` forecasts from the state after the last observation; `easter(easterMon = true)` on quarterly data gi… |
| D0807 | suspected | R014 | `meanf` with a missing value: the interval uses the number of observed values (R uses the length). |
| D0845 | suspected | R003 | **mvt for equivalence tests uses the correlation of the statistics** (R's error not imitated). With `delta` an… |
| D0866 | confirmed | R004 | **coxme's sparse approximation is R's by default** (`sparse: [50, 0.02]`): in the first random term with at le… |
| D0890 | confirmed | R005 | **pROC**: the partial AUC's bootstrap uses McClish's correction as a linear map of every replicate (as R), and… |

## Needs attention

- R001 sent 2026-11-27: check for an answer (R (stats): Incorrect coefficient indexing for prediction intervals in multiplicative seasonal models)
- R002 sent 2026-11-27: check for an answer (R (stats): Incorrect median calculation in robustness weights for even-length series due to consecutive psort calls)
- R003 sent 2026-11-29: check for an answer (emmeans: mvt adjustment for equivalence tests (delta > 0, side 0) uses the wrong correlation of the statistics)
- R004 unknown state: confirm with the user (coxme: The penalized df of a correlated first term with sparse levels does not follow from coxme's own variance matrix)
- R005 sent 2026-11-30: check for an answer (pROC: var(method = "obuchowski") omits the A-B covariance term (var(r) != cov(r, r)))
- R006 unknown state: confirm with the user (urca: ur.pp builds the statistic with y_t instead of y_{t-1} (and a 1:0 loop with use.lag = 0))
- R007 unknown state: confirm with the user (forecast: ocsb.test compares lags 1..maxlag on a common sample and reports and uses one lag less (off by one))
- R008 candidate: decide whether to send (forecast: ets: the damped trend of class 3 models at h = 1, and the seasonal index of the ANA/MNA interval coefficients one step early)
- R009 candidate: decide whether to send (forecast: croston's last state, easter() on quarterly data, hw(simple)'s interval beta, thetaf's seasonal adjustment of the bounds)
- R010 candidate: decide whether to send (R (stats): ansari.test(conf.int = TRUE) with ties and an exact test: error "object 'cint' not found")
- R011 unknown state: confirm with the user (R (stats): The third derivative divides by h once instead of h^2)
- R012 candidate: decide whether to send (MASS: predict.polr ignores the offset of newdata)
- R013 candidate: decide whether to send (forecast: auto.arima skips the neighbours without the constant after ARIMA(0,d,0) without one)
- R014 candidate: decide whether to send (forecast: meanf with missing values uses the length instead of the number of observed values)
- R015 candidate: decide whether to send (DescTools: JonckheereTerpstraTest: two-sided p-values above 1 and negative exact p-values on R 4.6)
