# Differences from R: status

Generated from the database in this directory by `node scripts/differences.mjs render`; do not edit. How the database works: [README.md](README.md). The documents: [docs/differences-from-r.md](../docs/differences-from-r.md), [viewer](../docs/differences/index.html).

1745 entries (1300 list items, 445 table rows) and 137 reports.

## By class

| Class | Entries | Meaning |
|---|---|---|
| `r-inaccurate` | 282 | R's value is numerically inaccurate; rStats.js is closer to the truth (checked against a high-precision reference) |
| `r-fails` | 424 | R stops, returns NA/NaN/Inf or hangs where a value exists; rStats.js returns it |
| `r-bug` | 190 | R (or the package) gives a wrong result: a suspected or confirmed bug; rStats.js does not imitate it |
| `design-choice` | 707 | rStats.js deliberately differs (interface, defaults, conventions, scope, an exact method instead of an approximation) |
| `matched` | 68 | rStats.js deliberately matches R, including R's quirks |
| `unsupported` | 35 | a feature of R that rStats.js does not offer |
| `note` | 39 | background or context, not a difference by itself |

## Bugs in R: the verdicts

| Verdict | Entries | Meaning |
|---|---|---|
| `n/a` | 1534 | not a question of a bug in R |
| `suspected` | 142 | an error in R is suspected (from the output; not yet confirmed) |
| `confirmed` | 62 | an error in R confirmed (by reading R's source outside the clean room, by the maintainer, or by a fix in R) |
| `not-a-bug` | 7 | R's behaviour is intended or defensible |
| `undecided` | 0 | under investigation |

## Review

1745 reviewed, 0 not yet (the classes and verdicts set at the import are guesses from the sections and keywords until reviewed).

## By original section (of the documents before the tables)

| Section | Entries | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` | `note` |
|---|---|---|---|---|---|---|---|---|
| Where R is inaccurate and rStats.js is closer to the truth | 217 | 162 | 32 | 19 | 3 |  |  | 1 |
| Where R fails and rStats.js returns a value | 265 | 10 | 232 | 14 | 9 |  |  |  |
| Deliberate differences | 356 | 24 | 35 | 31 | 247 | 6 | 2 | 11 |
| Behaviour matched to R | 38 |  |  |  |  | 38 |  |  |
| Not supported | 32 |  |  | 3 | 16 | 1 | 12 |  |
| Competing risks | 15 | 1 | 3 | 1 | 10 |  |  |  |
| Parametric survival regression | 11 |  |  |  | 10 |  |  | 1 |
| Sample size and power for trial designs | 35 | 6 | 5 | 10 | 14 |  |  |  |
| Meta-analysis | 5 | 1 |  |  | 3 | 1 |  |  |
| Mixed models: confint and simulate | 21 | 4 | 7 | 3 | 7 |  |  |  |
| Small tests: Tamhane's T2, Page's test and Grubbs' test | 15 |  | 2 | 4 | 8 | 1 |  |  |
| Multivariate analysis: manova, lda and cancor | 12 |  | 2 | 3 | 4 |  |  | 3 |
| Cluster analysis and classical scaling: dist, hclust, kmeans and cmdscale | 33 | 4 | 7 | 9 | 12 | 1 |  |  |
| Autocorrelation, correspondence analysis and non-metric scaling (1.11.0) | 36 |  | 4 | 7 | 21 | 1 | 1 | 2 |
| Propensity score matching and conditional logistic regression (1.12.0) | 14 | 1 | 2 |  | 11 |  |  |  |
| Inverse probability of treatment weighting (1.13.0) | 23 |  |  | 1 | 19 |  | 2 | 1 |
| Multinomial logistic regression (1.14.0) | 8 |  |  |  | 8 |  |  |  |
| Stepwise model selection (1.15.0) | 9 |  |  |  | 7 | 2 |  |  |
| Mediation and moderation (1.16.0) | 14 |  | 2 | 1 | 11 |  |  |  |
| Tobit, beta regression and log-linear models (1.17.0) | 48 | 8 | 9 | 5 | 22 | 4 |  |  |
| Control charts and paired comparisons (1.18.0) | 39 | 1 | 9 | 4 | 21 | 2 |  | 2 |
| Time-dependent ROC (1.19.0) | 20 |  | 4 | 1 | 13 | 1 |  | 1 |
| Time series and meta-analysis (1.20.0) | 93 | 18 | 8 | 19 | 37 | 3 | 1 | 7 |
| Plot data (1.21.0) | 14 | 1 |  |  | 12 |  | 1 |  |
| Model formulas (1.22.0) | 9 |  | 2 | 1 | 3 | 1 | 2 |  |
| Estimated marginal means (1.23.0) | 35 | 4 | 6 | 2 | 18 |  | 4 | 1 |
| Estimated marginal means, continued (1.24.0) | 20 |  | 4 | 2 | 12 |  | 1 | 1 |
| Ordinal models (1.25.0) | 41 | 11 | 10 | 1 | 18 |  | 1 |  |
| Survival, continued (1.26.0) | 33 | 2 | 7 | 5 | 17 |  | 1 | 1 |
| Meta-analysis, continued (1.27.0) | 60 | 11 | 11 | 2 | 29 | 4 | 1 | 2 |
| Tests, the rest (1.28.0) | 33 | 5 | 5 | 10 | 12 |  | 1 |  |
| R's own statistics, small and much used (1.29.0) | 10 |  |  | 3 | 5 |  | 1 | 1 |
| Smoothing (1.30.0) | 28 | 1 | 2 | 9 | 14 |  | 1 | 1 |
| Optimisation and likelihood (1.31.0) | 35 | 4 | 5 | 9 | 12 | 2 | 1 | 2 |
| Spectra, kernels and state-space models (1.32.0) | 17 | 1 | 1 | 6 | 8 |  | 1 |  |
| Splines, ANOVA helpers, free1way, medpolish and line (1.33.0) | 29 | 2 | 7 | 4 | 14 |  | 1 | 1 |
| Reading data files (1.36.0, 1.37.0) | 22 |  | 1 | 1 | 20 |  |  |  |

## By area

Every entry has one or more `area:` tags: the API category of the functions it names (see [README.md](README.md#tags)).

| Area | Entries | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` | `note` |
|---|---|---|---|---|---|---|---|---|
| Distributions (`distributions`) | 209 | 87 | 63 | 7 | 43 | 7 | 1 | 1 |
| Random numbers (`random-numbers`) | 46 |  | 15 |  | 27 |  | 3 | 1 |
| Special functions (`special-functions`) | 33 | 11 | 16 |  | 2 | 4 |  |  |
| Descriptive statistics (`descriptive-statistics`) | 71 | 9 | 21 | 5 | 29 | 5 | 1 | 1 |
| Data frames (`data-frames`) | 15 |  |  | 1 | 12 |  | 2 |  |
| Data files (`data-files`) | 22 |  | 1 | 1 | 20 |  |  |  |
| Hypothesis tests (`hypothesis-tests`) | 213 | 47 | 48 | 31 | 73 | 10 | 2 | 2 |
| Multiple comparisons (`multiple-comparisons`) | 36 | 5 | 7 | 4 | 18 | 1 | 1 |  |
| Effect sizes, power and sample size (`effect-sizes-and-power`) | 64 | 11 | 21 | 10 | 22 |  |  |  |
| Agreement, reliability and factor analysis (`agreement-reliability-and-factor-analysis`) | 40 | 9 | 7 | 4 | 18 |  | 1 | 1 |
| Linear models and ANOVA (`linear-models-and-anova`) | 83 | 10 | 25 | 7 | 37 | 1 | 2 | 1 |
| Generalized linear models (`generalized-linear-models`) | 97 | 15 | 30 | 8 | 33 | 7 | 1 | 3 |
| Model selection (`model-selection`) | 10 |  |  |  | 8 | 1 | 1 |  |
| Regression (`regression`) | 159 | 20 | 34 | 6 | 83 | 7 | 1 | 8 |
| Mixed models (`mixed-models`) | 108 | 18 | 24 | 12 | 48 |  | 3 | 3 |
| Survival analysis (`survival-analysis`) | 129 | 7 | 31 | 13 | 71 | 1 | 4 | 2 |
| Meta-analysis (`meta-analysis`) | 95 | 17 | 15 | 6 | 46 | 6 | 2 | 3 |
| Estimated marginal means (`estimated-marginal-means`) | 56 | 7 | 11 | 5 | 27 |  | 5 | 1 |
| Causal inference (`causal-inference`) | 49 | 1 | 3 | 2 | 40 |  | 2 | 1 |
| Multivariate analysis (`multivariate-analysis`) | 79 | 5 | 15 | 18 | 32 | 3 | 1 | 5 |
| Time series (`time-series`) | 107 | 18 | 9 | 27 | 41 | 4 |  | 8 |
| Smoothing (`smoothing`) | 49 | 3 | 6 | 14 | 23 |  | 1 | 2 |
| Plot data (`plot-data`) | 22 |  | 2 | 1 | 17 |  | 2 |  |
| Linear algebra (`linear-algebra`) | 64 | 6 | 22 | 2 | 22 | 8 | 2 | 2 |
| Numerical methods (`numerical-methods`) | 78 | 4 | 34 | 15 | 14 | 8 | 2 | 1 |
| Model formulas (`formulas`) | 6 |  | 1 |  | 3 | 1 | 1 |  |
| General (the whole library) (`general`) | 11 |  |  |  | 7 |  | 4 |  |

## By R package

The `pkg:` tags: the package whose behaviour is compared (`base-r` for R's base and stats).

| Package | Entries | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` | `note` |
|---|---|---|---|---|---|---|---|---|
| `base-r` | 499 | 75 | 116 | 48 | 231 | 13 | 8 | 8 |
| `lme4` | 70 | 11 | 13 | 8 | 33 |  | 3 | 2 |
| `metafor` | 53 | 12 | 11 | 3 | 21 | 6 |  |  |
| `emmeans` | 49 | 8 | 11 | 4 | 20 |  | 4 | 2 |
| `MASS` | 41 | 5 | 12 | 6 | 14 | 2 | 1 | 1 |
| `forecast` | 32 | 5 | 1 | 10 | 11 | 3 |  | 2 |
| `survival` | 32 | 3 | 10 | 6 | 10 |  | 2 | 1 |
| `meta` | 30 | 3 | 6 | 2 | 18 | 1 |  |  |
| `pROC` | 27 | 5 | 2 | 7 | 12 |  | 1 |  |
| `qcc` | 26 |  | 7 | 4 | 12 | 2 |  | 1 |
| `DescTools` | 20 | 8 | 3 | 3 | 5 |  | 1 |  |
| `PMCMRplus` | 20 | 1 | 5 | 5 | 7 | 1 | 1 |  |
| `ordinal` | 19 | 4 | 4 | 3 | 6 |  | 1 | 1 |
| `epiR` | 18 | 6 | 1 | 5 | 6 |  |  |  |
| `lmerTest` | 17 | 2 | 5 | 3 | 6 |  | 1 |  |
| `mvtnorm` | 17 | 6 | 5 |  | 6 |  |  |  |
| `pwr` | 16 | 3 | 9 | 1 | 3 |  |  |  |
| `TOSTER` | 16 | 2 | 4 | 4 | 6 |  |  |  |
| `geepack` | 15 | 1 | 3 | 2 | 6 | 3 |  |  |
| `psych` | 15 | 4 | 1 | 2 | 7 |  |  | 1 |
| `haven` | 14 |  | 1 | 1 | 12 |  |  |  |
| `ca` | 13 |  | 3 | 6 | 2 |  | 1 | 1 |
| `car` | 13 | 1 | 7 |  | 4 | 1 |  |  |
| `coxme` | 13 | 3 | 3 | 1 | 5 |  |  | 1 |
| `sandwich` | 13 | 1 |  | 2 | 10 |  |  |  |
| `extraDistr` | 12 | 4 | 6 |  | 2 |  |  |  |
| `stats4` | 12 | 2 | 6 |  | 4 |  |  |  |
| `exact2x2` | 11 | 2 | 1 | 2 | 6 |  |  |  |
| `classInt` | 10 | 2 | 3 | 3 | 1 | 1 |  |  |
| `e1071` | 10 | 2 | 2 | 3 | 2 | 1 |  |  |
| `effectsize` | 10 | 2 | 4 |  | 4 |  |  |  |
| `netmeta` | 10 |  |  |  | 10 |  |  |  |
| `afex` | 9 |  | 4 | 1 | 4 |  |  |  |
| `glmnet` | 9 | 2 |  | 1 | 5 |  |  | 1 |
| `mcr` | 9 | 2 | 1 | 2 | 4 |  |  |  |
| `pracma` | 9 | 2 | 6 |  | 1 |  |  |  |
| `splines` | 9 |  | 1 | 3 | 5 |  |  |  |
| `irr` | 8 | 2 | 2 |  | 4 |  |  |  |
| `numDeriv` | 8 |  | 3 |  | 4 |  | 1 |  |
| `betareg` | 7 |  | 2 |  | 4 |  | 1 |  |
| `clinfun` | 7 | 4 | 1 | 1 | 1 |  |  |  |
| `Exact` | 7 | 2 |  | 1 | 1 | 3 |  |  |
| `timeROC` | 7 |  | 1 |  | 6 |  |  |  |
| `cmprsk` | 6 | 1 | 1 | 1 | 3 |  |  |  |
| `expm` | 6 | 1 | 3 | 1 | 1 |  |  |  |
| `nnet` | 6 | 1 | 1 |  | 4 |  |  |  |
| `survivalROC` | 6 |  | 1 | 1 | 4 |  |  |  |
| `TrialSize` | 6 |  | 4 |  | 2 |  |  |  |
| `Ckmeans.1d.dp` | 5 | 1 | 2 | 2 |  |  |  |  |
| `nortest` | 5 |  | 1 | 1 | 3 |  |  |  |
| `quantreg` | 5 | 1 |  |  | 1 | 1 |  | 2 |
| `WeightIt` | 5 |  |  | 1 | 3 |  | 1 |  |
| `deSolve` | 4 |  | 2 |  |  | 1 | 1 |  |
| `dunn.test` | 4 |  | 1 | 1 | 2 |  |  |  |
| `epitools` | 4 | 2 | 1 |  | 1 |  |  |  |
| `equivalence` | 4 |  | 1 | 1 | 2 |  |  |  |
| `lawstat` | 4 | 1 |  |  | 3 |  |  |  |
| `outliers` | 4 | 1 |  | 2 | 1 |  |  |  |
| `polycor` | 4 | 1 | 3 |  |  |  |  |  |
| `powerSurvEpi` | 4 | 1 | 1 | 1 | 1 |  |  |  |
| `qvcalc` | 4 | 1 | 2 |  |  |  |  | 1 |
| `WebPower` | 4 | 1 | 1 | 1 | 1 |  |  |  |
| `BSDA` | 3 | 1 | 1 |  | 1 |  |  |  |
| `cobalt` | 3 |  |  |  | 3 |  |  |  |
| `Matrix` | 3 |  |  |  | 3 |  |  |  |
| `multcomp` | 3 | 1 |  | 1 | 1 |  |  |  |
| `readxl` | 3 |  |  |  | 3 |  |  |  |
| `tseries` | 3 |  |  | 1 | 1 | 1 |  |  |
| `AER` | 2 |  | 1 |  |  |  |  | 1 |
| `BlandAltmanLeh` | 2 |  |  |  | 2 |  |  |  |
| `BradleyTerry2` | 2 |  | 1 |  | 1 |  |  |  |
| `coin` | 2 | 1 |  |  | 1 |  |  |  |
| `interactions` | 2 |  |  |  | 2 |  |  |  |
| `mediation` | 2 |  |  | 1 | 1 |  |  |  |
| `survey` | 2 |  |  |  | 1 | 1 |  |  |
| `tidyr` | 2 |  |  |  | 2 |  |  |  |
| `free1way` | 1 |  |  |  |  |  |  | 1 |
| `imputeTS` | 1 |  |  |  |  |  |  | 1 |
| `lmtest` | 1 |  |  |  | 1 |  |  |  |
| `parallel` | 1 |  |  |  |  |  |  | 1 |
| `survRM2` | 1 |  |  | 1 |  |  |  |  |
| `tableone` | 1 |  |  |  | 1 |  |  |  |

## By topic

The `topic:` tags: properties across areas, from fixed patterns on the text and edited by hand where they miss.

| Topic | Entries | Meaning | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` | `note` |
|---|---|---|---|---|---|---|---|---|---|
| `tail` | 108 | extreme tails and tiny probabilities | 56 | 25 | 7 | 19 |  | 1 |  |
| `cancellation` | 96 | digits lost by subtraction or near-equal values | 41 | 17 | 7 | 21 | 3 |  | 7 |
| `overflow` | 329 | overflow and underflow beyond the double range | 52 | 197 | 7 | 67 | 2 |  | 4 |
| `scale` | 190 | invariance under the units: data scaled by powers of ten or two, a large common value | 32 | 104 | 3 | 49 |  |  | 2 |
| `ties` | 81 | ties and tied ranks | 5 | 12 | 12 | 40 | 6 | 3 | 3 |
| `degenerate` | 276 | degenerate input: zero variance, constant data, perfect fits, singular matrices, a single group or observation, empty input | 25 | 68 | 27 | 126 | 13 | 1 | 16 |
| `missing` | 177 | missing values (NA, NaN in data) | 3 | 60 | 19 | 82 | 11 |  | 2 |
| `infinite-input` | 18 | infinite values in the data |  | 3 |  | 14 | 1 |  |  |
| `validation` | 239 | checking of the input: what is an error in one and accepted in the other | 6 | 29 | 16 | 172 | 10 | 4 | 2 |
| `convergence` | 274 | iterations and optimisers: where they stop, maxima, starting values | 66 | 55 | 18 | 104 | 11 | 4 | 16 |
| `random` | 158 | random numbers: R's streams, randomised algorithms, simulations, bootstraps, permutations | 21 | 20 | 20 | 83 | 3 | 8 | 3 |
| `exact` | 54 | exact computation where the other side approximates (exact distributions, rationals, double-double) | 21 | 8 | 3 | 15 | 4 | 2 | 1 |
| `large` | 78 | large sizes: performance, memory, limits on sizes | 10 | 13 | 11 | 42 | 1 |  | 1 |
| `interface` | 128 | the interface: names, arguments, options, the shape of results | 1 | 22 | 8 | 83 | 5 | 9 |  |
| `output` | 256 | messages, warnings, printing and labels | 10 | 46 | 24 | 151 | 10 | 5 | 10 |
| `intervals` | 172 | confidence and prediction intervals | 19 | 39 | 27 | 70 | 9 | 6 | 2 |
| `p-values` | 108 | p-values and test statistics | 20 | 15 | 17 | 50 | 6 |  |  |
| `r-version` | 87 | depends on the version of R or of the package | 29 | 12 | 23 | 17 | 4 |  | 2 |
| `platform` | 9 | depends on the platform (FMA, libm, x86_64 against arm64, BLAS) |  |  | 1 | 6 | 1 |  | 1 |
| `lookup-table` | 1 | tables of constants or critical values |  |  |  | 1 |  |  |  |
| `weights` | 183 | weights (case, frequency, sampling) | 13 | 40 | 23 | 86 | 11 | 7 | 3 |
| `dates-calendar` | 7 | dates and calendars | 1 | 2 | 1 | 2 |  |  | 1 |

## By version

| Version | Entries | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` | `note` |
|---|---|---|---|---|---|---|---|---|
| 1.11.0 | 17 |  |  |  | 16 | 1 |  |  |
| 1.12.0 | 12 |  | 1 |  | 11 |  |  |  |
| 1.13.0 | 16 |  |  |  | 15 |  | 1 |  |
| 1.14.0 | 8 |  |  |  | 8 |  |  |  |
| 1.15.0 | 6 |  |  |  | 5 | 1 |  |  |
| 1.16.0 | 8 |  | 1 |  | 7 |  |  |  |
| 1.17.0 | 12 |  | 1 |  | 8 | 3 |  |  |
| 1.18.0 | 15 | 1 | 3 |  | 11 |  |  |  |
| 1.19.0 | 11 |  | 2 |  | 8 | 1 |  |  |
| 1.20.0 | 18 | 2 |  | 7 | 7 | 1 | 1 |  |
| 1.21.0 | 13 | 1 |  |  | 11 |  | 1 |  |
| 1.22.0 | 6 |  | 1 |  | 3 | 1 | 1 |  |
| 1.23.0 | 8 |  | 1 |  | 7 |  |  |  |
| 1.24.0 | 7 |  | 1 | 1 | 5 |  |  |  |
| 1.25.0 | 11 |  |  |  | 11 |  |  |  |
| 1.26.0 | 11 | 2 | 2 | 1 | 6 |  |  |  |
| 1.27.0 | 11 | 1 | 1 |  | 8 |  | 1 |  |
| 1.28.0 | 7 | 1 | 1 |  | 4 |  | 1 |  |
| 1.29.0 | 9 |  |  | 2 | 5 |  | 1 | 1 |
| 1.30.0 | 11 |  |  | 3 | 6 |  | 1 | 1 |
| 1.31.0 | 10 |  | 1 | 3 | 5 |  | 1 |  |
| 1.32.0 | 14 |  | 1 | 5 | 7 |  | 1 |  |
| 1.33.0 | 13 | 1 | 1 | 3 | 7 |  | 1 |  |
| 1.34.0 | 52 | 6 | 9 | 3 | 26 | 2 |  | 6 |
| 1.34.1 | 40 | 16 | 14 | 4 | 4 | 1 | 1 |  |
| 1.35.0 | 47 | 14 | 8 | 10 | 15 |  |  |  |
| 1.35.1 | 299 | 43 | 89 | 35 | 107 |  | 5 | 20 |
| 1.36.0 | 13 |  |  |  | 13 |  |  |  |
| 1.37.0 | 5 |  | 1 | 1 | 3 |  |  |  |
| 1.38.0 | 14 | 4 | 4 | 4 | 1 | 1 |  |  |
| 1.38.1 | 1 | 1 |  |  |  |  |  |  |
| 1.41.1 | 1 |  |  |  |  |  |  | 1 |
| 1.42.0 | 14 | 2 | 3 | 4 | 4 | 1 |  |  |
| 1.42.1 | 1 |  |  |  | 1 |  |  |  |
| 1.43.0 | 3 |  |  | 1 |  | 2 |  |  |
| 1.44.0 | 6 | 1 | 3 |  | 2 |  |  |  |
| 1.44.1 | 1 |  |  |  | 1 |  |  |  |
| 1.44.3 | 14 |  | 1 |  | 13 |  |  |  |
| 1.44.4 | 2 |  | 1 | 1 |  |  |  |  |
| 1.44.5 | 1 |  |  |  | 1 |  |  |  |
| 1.44.6 | 1 |  |  |  | 1 |  |  |  |
| 1.45.0 | 6 |  | 2 | 2 | 2 |  |  |  |
| 1.45.1 | 7 |  | 2 | 1 | 2 | 2 |  |  |
| 1.46.0 | 7 |  | 1 |  | 5 |  | 1 |  |
| 1.47.0 | 82 | 9 | 17 | 20 | 21 | 9 | 1 | 5 |
| 1.48.0 | 26 | 4 | 1 | 4 | 6 | 2 | 8 | 1 |
| 1.49.2 | 109 | 16 | 7 | 38 | 45 | 1 |  | 2 |
| 1.49.3 | 4 |  |  | 1 | 3 |  |  |  |
| 1.50.0 | 7 | 4 |  | 2 | 1 |  |  |  |
| 1.52.0 | 6 | 6 |  |  |  |  |  |  |
| 1.52.1 | 28 | 17 | 7 | 4 |  |  |  |  |

## Reports to R and package authors

| Id | Package | Title | Status | Sent | Last checked | Entries |
|---|---|---|---|---|---|---|
| [R001](https://bugs.r-project.org/show_bug.cgi?id=19369) | R (stats) | Incorrect coefficient indexing for prediction intervals in multiplicative seasonal models | sent | 2026-11-27 | 2026-12-15 | D0799 |
| [R002](https://bugs.r-project.org/show_bug.cgi?id=19370) | R (stats) | Incorrect median calculation in robustness weights for even-length series due to consecutive psort calls | sent | 2026-11-27 | 2026-12-15 | D0800, D1444 |
| [R003](https://github.com/rvlenth/emmeans/issues/598) | emmeans | mvt adjustment for equivalence tests (delta > 0, side 0) uses the wrong correlation of the statistics | fixed | 2026-11-29 | 2026-12-15 | D0845 |
| R004 | coxme | The penalized df of a correlated first term with sparse levels does not follow from coxme's own variance matrix | sent | 2026-11-29 | 2026-12-15 | D0866 |
| R005 | pROC | var(method = "obuchowski") omits the A-B covariance term (var(r) != cov(r, r)) | wont-fix | 2026-11-30 | 2026-12-15 | D0890 |
| R006 | urca | ur.pp builds the statistic with y_t instead of y_{t-1} (and a 1:0 loop with use.lag = 0) | sent | 2026-11-27 | 2026-12-15 | D0804 |
| R007 | forecast | ocsb.test compares lags 1..maxlag on a common sample and reports and uses one lag less (off by one) | withdrawn |  | 2026-12-21 | D0804 |
| [R008](https://github.com/robjhyndman/forecast/issues/1339) | forecast | Bug in forecast.ets: Damping parameter phi is delayed by one step for analytical forecasts in Class 3 models (ETS(M,Ad,M)) | fixed | 2026-11-27 | 2026-12-21 | D0801 |
| R009 | forecast | croston() forecasts from the state before the last observation | withdrawn |  | 2026-12-21 | D0805 |
| R010 | R (stats) | ansari.test(conf.int = TRUE) with ties and an exact test: error "object 'cint' not found" | draft |  | 2026-11-30 | D0242, D0244 |
| [R011](https://bugs.r-project.org/show_bug.cgi?id=19388) | R (stats) | The third derivative divides by h once instead of h^2 | sent | 2026-12-01 | 2026-12-15 | D0574 |
| R012 | MASS | predict.polr ignores the offset of newdata | sent | 2026-11-20 | 2026-12-15 |  |
| R013 | forecast | auto.arima skips the neighbours without the constant after ARIMA(0,d,0) without one | withdrawn |  | 2026-12-01 | D0803 |
| R014 | forecast | meanf with missing values uses the length instead of the number of observed values | withdrawn |  | 2026-12-21 | D0807 |
| R015 | DescTools | JonckheereTerpstraTest: two-sided p-values above 1 and negative exact p-values on R 4.6 | draft |  | 2026-11-30 | D0262, D0263 |
| R016 | epiR | epi.2by2 (OR.strata.score): The score interval of the odds ratio is searched in steps from 1.1 times the estimate | draft |  | 2026-11-30 | D0068 |
| R017 | Exact | exact.test(method = "boschloo"), two-sided "square": The rejection region is completed by Barnard's convexity | draft |  | 2026-11-30 | D0071 |
| [R018](https://bugs.r-project.org/show_bug.cgi?id=19404) | R (stats) | wilcox.test: exact conditional interval with ties reports conf.level 1 when a limit is the smallest or largest difference | fixed | 2026-12-06 | 2026-12-14 | D0079 |
| R019 | R (stats) | mcnemar.test (continuity correction): With fractional counts whose discordant cells differ by less than 1 | withdrawn |  | 2026-11-30 | D0081 |
| R020 | dunn.test | step-wise adjustments (holm, hs, hochberg, bh, by): Tied p-values are ranked in the order of the comparisons | draft |  | 2026-11-30 | D0086 |
| [R021](https://bugs.r-project.org/show_bug.cgi?id=19403) | R (stats) | binomial glm with large prior weights reports converged = TRUE at coefficients of 1e15 (no separation): the default start depends on the weights | sent | 2026-12-06 | 2026-12-15 | D0087 |
| [R022](https://bugs.r-project.org/show_bug.cgi?id=16008) | R (stats) | gaussian()$aic with prior weights 0: The gaussian family's aic takes log | withdrawn |  | 2026-11-30 | D0101 |
| R023 | R (stats) | residuals.glm (type = "deviance") without residual df: The deviance residuals are 0 for every row when there are no resi | draft |  | 2026-11-30 | D0102 |
| R024 | R (stats) | optim(method = "CG") (cgmin): cgmin overwrites the start's value with the accepted one before fitting the parabola | draft |  | 2026-11-30 | D0106 |
| R025 | nortest | pearson.test: A value whose pnorm rounds to 1 falls in class k + 1 | draft |  | 2026-11-30 | D0134 |
| R026 | psych | fa (minres gradient), smc (for alpha's G6): fa passes L-BFGS-B the gradient of an objective with the diagonal | draft |  | 2026-11-30 | D0135, D0136 |
| R027 | R (stats) | qbinom with log.p = TRUE and a deep log p: qbinom | draft |  | 2026-11-30 | D0192 |
| R028 | R (stats) | qhyper near p = 1: qhyper | draft |  | 2026-11-30 | D0220 |
| R029 | R (base) | besselY for large x and fractional order: besselY | withdrawn |  | 2026-11-30 | D0231 |
| R030 | R (base) | isSymmetric (used by eigen): isSymmetric compares absolutely when mean \|a\| <= 100 eps | withdrawn |  | 2026-11-30 | D0260 |
| R031 | R (base) | merge on several keys: The keys of several columns are pasted with "\r" | draft |  | 2026-11-30 | D0261 |
| R032 | R (stats) | quade.test with a missing value: A block with a missing value is dropped but still counted in b | draft |  | 2026-11-30 | D0280 |
| R033 | expm | expm(method = "Pade" \| "Taylor" \| ..., order = 0): order = 0 silently returns the identity matrix instead of an error or | draft |  | 2026-11-30 | D0286 |
| R034 | R (base) | qr.solve of a LAPACK QR: A LAPACK QR always reports rank min | withdrawn |  | 2026-11-30 | D0289 |
| R035 | R (stats) | mauchly.test with one tested dimension: With one tested dimension W = 1 and p = 1 whatever the data | withdrawn |  | 2026-11-30 | D0346 |
| R036 | R (stats) | pbeta and qbeta with a shape 0 or Inf: the point masses are checked before q <= 0, and qbeta(lower.tail = FALSE) at shapes 0, 0 gives the lower tail | draft |  | 2026-11-30 | D0359, D0989 |
| R037 | R (stats) | integrate over reversed infinite ranges: integrate | draft |  | 2026-11-30 | D0374 |
| R038 | epiR | epi.ssequb, epi.ssequc, epi.sssupb: Sample size and power for trial designs | draft |  | 2026-11-30 | D0658, D0660, D0661 |
| R039 | exact2x2 | power of the paired 2 x 2 test with errbound = 0: The power at errbound = 0 is not the exact power | draft |  | 2026-11-30 | D0663 |
| R040 | forecast | easter(easter.mon = TRUE) misplaces the Easter shares depending on the start of the series | withdrawn |  | 2026-12-21 | D0805 |
| R041 | forecast | hw(initial = "simple"): the intervals put the Holt-Winters beta* into the ets variance as beta | draft |  | 2026-12-01 | D0805 |
| R042 | forecast | thetaf with a seasonal adjustment: the interval width is not reseasonalised | draft |  | 2026-12-01 | D0805 |
| [R043](https://bugs.r-project.org/show_bug.cgi?id=19293) | R (stats) | fisher.test: 2x2 confidence limits and conditional MLE are inaccurate because uniroot() is called with its default tolerance | fixed | 2026-11-09 | 2026-12-07 | D0061 |
| [R044](https://github.com/robjhyndman/forecast/issues/1340) | forecast | Bug in forecast.ets: Seasonal variance term enters one step too early for non-trend additive-seasonal models (ETS(A,N,A) and ETS(M,N,A)) | fixed | 2026-11-27 | 2026-12-21 | D0801 |
| R045 | R (stats) | lm.influence: sigma(i) of a row with hat value 1 is sqrt(d/(d-1)) s instead of s | draft |  |  | D0893 |
| R046 | R (stats) | psmirnov(log.p = TRUE) replaces the whole result by a Monte Carlo approximation when one probability is 0 | draft |  |  | D0898 |
| R047 | R (stats) | loess: for span > 1 the neighbourhood is the largest distance times sqrt(span) for every number of predictors, not span^(1/p) | draft |  |  | D0904 |
| R048 | R (stats) | smooth: the 'changed' flag of the S step is sometimes FALSE after S changed values, so 3RS3R skips its last stage | draft |  |  | D0907 |
| [R049](https://bugs.r-project.org/show_bug.cgi?id=19300) | R (stats) | runmed(na.action = "na.omit"): the end rule is applied after the NAs are put back (the uninitialised value was PR#19300, fixed in r90890) | sent | 2026-12-06 | 2026-12-15 | D0908 |
| R050 | R (stats) | nlm and nlminb return the start as a converged solution when the objective is NaN or Inf there | draft |  |  | D0913 |
| R051 | R (stats) | nlminb reports "false convergence (8)" at the optimum of an exactly quadratic function | draft |  |  | D0915 |
| R052 | R (stats) | constrOptim reports convergence 7 when the outer test holds at the last allowed outer iteration | draft |  |  | D0917 |
| R053 | R (stats) | nextn: a non-integer n is truncated (nextn(10.5) is 10 < n) and non-coprime factors give a product that is not the smallest | draft |  |  | D0923 |
| R054 | R (stats) | convolve(type = "filter") drops values when y has length 1 and returns an empty vector when n = m = 1 | draft |  |  | D0924 |
| R055 | R (stats) | StructTS: with missing values loglik multiplies the Gaussian part by n/N | draft |  |  | D0929 |
| R056 | R (stats) | makeARIMA accepts a non-stationary phi (negative or infinite Pn) and an unknown SSinit without an error | draft |  |  | D0931 |
| [R057](https://bugs.r-project.org/show_bug.cgi?id=19400) | R (stats) | ARMAacf(0.8, lag.max = 0, pacf = TRUE) crashes R (segfault); lag.max = 0 gives two values | fixed | 2026-12-06 | 2026-12-29 | D0933 |
| R058 | R (stats) | acf2AR accepts a sequence that is not an autocorrelation (not positive definite) and returns meaningless coefficients | draft |  |  | D0933 |
| R059 | R (splines) | splineDesign silently treats a negative derivs as 0 | draft |  |  | D0936 |
| R060 | R (splines) | interpSpline fails for x scaled by 1e8 or 1e-8; its 'period' is ignored and 'ord' other than 4 fails | draft |  |  | D0937 |
| R061 | R (splines) | backSpline of a decreasing interpolation spline returns a meaningless inverse | draft |  |  | D0938 |
| R062 | R (stats) | free1way: the permutation statistic depends on options(contrasts) (halved under Helmert contrasts) | draft |  |  | D0943 |
| R063 | PMCMRplus | dunnettTest and williamsTest fail with two groups | draft |  |  | D0990 |
| R064 | meta | ROM and MLN with a mean of 0: the study is left out of Q and tau2 but counted in k | draft |  |  | D0962 |
| R065 | R (stats4) | stats4: profile() of an mle fit with 'which' given by name fails with "subscript out of bounds" (a request: accept names, as confint does, or give a clear error) | draft |  |  | D0968 |
| R066 | forecast | tsoutliers: the first pass is not monotone with adjacent outliers | withdrawn |  |  |  |
| R067 | TOSTER | boot_t_TOST: each resample's variance is taken about the null-shifted mean, not its own mean (p-values depend on the location) | candidate |  |  | D1082 |
| [R068](https://bugs.r-project.org/show_bug.cgi?id=19401) | R (stats) | kmeans(algorithm = "MacQueen") corrupts R's memory when squared distances overflow | sent | 2026-12-06 | 2026-12-15 | D1199 |
| [R069](https://bugs.r-project.org/show_bug.cgi?id=19402) | R (splines) | splines: predict() of a periodicSpline with deriv = -1 crashes R | fixed | 2026-12-06 | 2026-12-07 | D1224 |
| R070 | e1071 | bclust() on data near 1e300 corrupts R's memory (a later gc() segfaults) | draft |  |  | D1400 |
| R071 | MASS | theta.ml() keeps Newton steps that leave the maximum of the likelihood and returns far from it without a warning | draft |  |  | D1406 |
| R072 | MASS | theta.ml(), theta.md() and theta.mm() ignore the prior weights of a weighted glm fit | draft |  |  | D1407 |
| R073 | MASS | theta.md() returns 0 when the deviance stays below dfr (no root), the opposite end | draft |  |  | D1408 |
| R074 | MASS | theta.ml(limit = 1) fails with "object 'i' not found" | draft |  |  | D1406 |
| R075 | MASS | The negative binomial deviance takes y log(max(1, y)/mu): not a deviance for 0 < y < 1 | draft |  |  | D1409 |
| R076 | MASS | lda on a matrix with na.action = na.omit or na.exclude stops with non-conformable arrays | draft |  |  | D1449 |
| R077 | R (stats) | smooth(x, kind = "3") on three values: the left end does not follow Tukey's end-point rule and does not shift with the data | draft |  |  | D1219 |
| R078 | R (stats) | cpgram drops the last ordinate when their number is even, not the Nyquist ordinate when the length is even; the band's m follows | draft |  |  | D1472 |
| [R079](https://github.com/therneau/survival/issues/353) | survival | coxph: Wald test silently drops a covariate measured in large units, but still reports df = k | acknowledged | 2026-11-15 | 2026-12-15 | D0274 |
| R080 | emmeans | emtrends of a clm with a scale model: latent and linear.predictor trends leave out the scale | candidate |  |  | D1548 |
| R081 | emmeans | emtrends of a clm with a scale model in mode mean.class: wrong trends, one row, the trend variable named as averaged | candidate |  |  | D1548 |
| R082 | emmeans | ordinal modes of a clm stop with 'Argument eta must be a nonempty numeric vector' when no row of the grid is estimable | candidate |  |  | D1554 |
| R083 | emmeans | Documentation: the scale on which emmeans()'s offset is added when regrid is given | candidate |  |  | D1549 |
| R084 | outliers | grubbs.test(two.sided = TRUE): a one-sided p-value above 0.5 is reflected, so a sample without outliers gets p = 0 | draft |  |  | D1564 |
| R085 | R (stats) | poisson.test(): the "expected count1" of the two-sample test is wrong when r != 1 | draft |  | 2026-12-23 | D0387, D1657 |
| R086 | R (stats) | glm, lm, qr (rank with several nearly equal columns): an exactly dependent column can be kept | candidate |  |  | D1670 |
| R087 | R (stats) | mauchly.test: the third term of the p-value expansion has 3 times the number of measurements where the dimension tested belongs; the same hypothesis tested on the contrasts gives another p | candidate |  |  | D1697 |
| R088 | R (stats) | prop.test (two groups with p given): the continuity correction is used although it exceeds the difference | candidate |  |  | D1656 |
| R089 | R (stats) | factanal (promax, scores = "regression"): the scores leave out the correlations of the rotated factors | candidate |  |  | D1677 |
| R090 | R (stats) | predict.HoltWinters (multiplicative, prediction interval): the first psi weight is not 1 | candidate |  |  | D1659 |
| [R091](https://bugs.r-project.org/show_bug.cgi?id=19344) | R (stats) | splinefun (method = "monoH.FC"): not monotone for the data 0, 13, 15, 15 | withdrawn |  |  | D1624 |
| R092 | R (stats) | optim (method = "CG", value and par): the value returned is not that of par when it stops early (par 0, value 3.24, f(par) 9). See also R024 | candidate |  |  | D0106 |
| R093 | R (stats) | loess (weights, one.delta and two.delta): with unequal weights the deltas are those of the unweighted residual operator, so s and the standard errors are off (1.0447 for 1.0549) | candidate |  |  | D1671 |
| R094 | R (stats) | loess (family = "symmetric" with a gross outlier): a point whose neighbours all have robustness weight 0 is fitted as 0, up to 0.29 from the clean fit | candidate |  |  | D1672 |
| R095 | R (stats) | fligner.test, quade.test (ties): ranks of computed deviations and ranges are split by rounding | candidate |  |  | D1650 |
| R096 | R (stats) | quade.test (all values tied): a table in which every block is tied gives p 9.9e-08 instead of no test | candidate |  |  | D1596 |
| R097 | R (stats) | quantile (types 1 to 3): the fuzz is absolute | candidate |  |  | D1680 |
| R098 | R (stats) | predict.lm, predict.glm (non-estimable predictions): the check is absolute | candidate |  |  | D1700 |
| R099 | R (stats) | psmirnov (missing z): a missing value gives a number (0.2) | candidate |  |  | D1676 |
| R100 | survival | summary.survfit (se(rmean) of a robust curve): the standard error of the restricted mean is not robust | candidate |  |  | D1696 |
| R101 | survival | survfit (stype 1 with ctype 2, robust: std.err and logse): std.err is on the survival scale while logse is TRUE | withdrawn |  |  | D0633 |
| R102 | PMCMRplus | manyOneUTest (sign of the statistic), pageTest (continuity correction): manyOneUTest | candidate |  |  | D1596 |
| R103 | PMCMRplus | dunnettTest (two-sided p): p is twice the one-sided probability, not that of the largest \|T\| | candidate |  |  | D1628 |
| R104 | PMCMRplus | shirleyWilliamsTest (two-sided permutation test): only the upward statistic is used | candidate |  |  | D1658 |
| R105 | pROC | roc.test (method = "venkatraman") with ties: tied values are ranked in the order of the rows, so the test depends on that order; size at 5 % up to 35.5 % (paired) and 24.5 % (unpaired) | candidate |  |  | D1645 |
| R106 | TOSTER | smd intervals of Glass's delta (nct, goulet): the interval can miss the estimate | candidate |  |  | D1655 |
| R107 | mvtnorm | pmvt, pmvnorm (a singular correlation matrix rounded to 3 or 6 digits): gives 0 where the probability is 0.94378 | withdrawn |  |  | D1623 |
| R108 | qcc | qcc (type "np", newdata of another size): the calibration centre 6 is used for groups whose centre is 12 | candidate |  |  | D1679 |
| R109 | qcc | process.capability (Cpm interval): the degrees of freedom lack a square | candidate |  |  | D1678 |
| R110 | tseries | terasvirta.test, white.test (type "F"): the residual degrees of freedom are n - lag - df instead of n - 2 lag - 1 - df | candidate |  |  | D1665 |
| R111 | ca | mjca (lambda = "indicator" with supcol): the coordinates of supplementary categories are multiplied by the singular value once too often | candidate |  |  | D1668 |
| R112 | e1071 | predict.naiveBayes (densities that underflow): an underflowing density is replaced by 0.001, more than the density in nearer classes | candidate |  |  | D1666 |
| R113 | Ckmeans.1d.dp | Ckmeans.1d.dp (weights of 0 and the choice of k): values of weight 0 count in the choice | candidate |  |  | D1667 |
| R114 | classInt | classIntervals (style "fixed"): fixedBreaks are thrown away when the default number of classes reaches the number of distinct values | candidate |  |  | D1636 |
| R115 | ordinal | clm (scale covariate far from 0): stops at log-likelihood -320.875 where the maximum is -318.613 (z + 2000) | withdrawn |  |  | D1640 |
| R116 | ordinal | clm (nominal covariate) and clmm (random slope), origin of a covariate: the thresholds are judged at the value 0 only ("fit is invalid" for z - 50); clmm fails to converge at t + 200 | candidate |  |  | D1641 |
| R117 | lme4 | isSingular (units of a random slope): theta is compared with 1e-4 in the units of the data | candidate |  |  | D0544 |
| R118 | lme4 | glmer (rows of weight 0): sigma, BIC and nobs count them | candidate |  |  | D1643 |
| R119 | lmerTest | anova, contest (joint F of coefficients in very different units): a degree of freedom is lost | candidate |  |  | D1644 |
| R120 | geepack | anova.geeglm (std.err "jack", "j1s", "fij"): anova(fit) uses the san.se covariance, anova(a, b) the fit's own | candidate |  |  | D1648 |
| R121 | MASS | rlm (wt.method = "inv", weights of 0): residuals of rows of weight 0 enter the scale as 0 | candidate |  |  | D1647 |
| R122 | metafor | rma (ML, REML with two maxima): the maximum next to the start is returned | withdrawn |  |  | D1687 |
| R123 | metafor | rma (intercept = FALSE, equal estimates); predict (dropped moderators): QE 0 with p 1 where the residual sum is 1.6667; a row of newmods with values for all moderators is taken as the model's columns | candidate |  |  | D1518, D1690, D1691 |
| R124 | interactions | sim_slopes (weighted fit): the sd of the moderator divides by sum(w) - 1 of the weights as given, so it depends on their scale | candidate |  |  | D1612 |
| R125 | mcr | mcreg (Passing-Bablok, decimals): slopes are compared exactly, so the slope and its interval change with the unit | candidate |  |  | D1681 |
| R126 | readxl | read_excel (escapes in formula text, quotes in a sheet name of range): "a_x000D_b" is left in the text of a formula; the range "'John''s'!A1 | candidate |  |  | D1685 |
| R127 | pwr | pwr.r.test (one-sided, sig.level above 0.5): power 0.1016 at r = 0 (n 20) with sig.level 0.9, where it must be the level | candidate |  |  | D1606 |
| R128 | R (stats) | wilcox.test (conf.int = TRUE, normal approximation): the limits depend on the unit of the data | candidate |  |  | D1651 |
| R129 | afex | aov_ez: the generalized eta squared leaves out one of two equal error sums of squares (0.0667 for 0.0345) | candidate |  |  | D1722 |
| R130 | R (stats) | cor.test (method = "kendall"): the statistic and the ties in its variance follow different rules for values that differ only by rounding (z 1.2874; 1.2945 by the formula) | candidate |  |  | D1723 |
| R131 | forecast | ets: a multiplicative-error fit with one-step means below 0 is returned, with a log-likelihood that is not comparable | candidate |  |  | D1730 |
| R132 | metafor | print of an rma.mv fit (struct = "UN") whose inner factor has one level stops: replacement has length zero | candidate |  |  | D1731 |
| R133 | survival | survfit of a stratified coxph fit without events: subscript out of bounds | candidate |  |  | D1735 |
| R134 | R (stats) | aov with Error() and missing values stops: 'qr' and 'y' must have the same number of rows | candidate |  |  | D1736 |
| R135 | forecast | auto.arima: the mean of a series near 1e14 is left out; it is there for the same series divided by 1e14 | candidate |  |  | D1744 |
| R136 | ordinal | clm (link = "cauchit"): the log-likelihood reported is not that of its estimates (-50.1192 for -50.1150) | candidate |  |  | D1726 |
| R137 | nnet | multinom with a covariate near 1e-4: standard errors of 3.7e-5 for 24722, and a search that stops at a deviance of 77.949 for 77.002 | candidate |  |  | D1741 |

## Entries with a suspected or confirmed bug in R

| Id | Verdict | Package | Reports | Text |
|---|---|---|---|---|
| D1431 | confirmed | DescTools |  | DescTools' JonckheereTerpstraTest with a missing value (jonckheereTest, 1.43.0): DescTools leaves out an … |
| D1440 | suspected | base-r |  | runmed with na.action "na.omit" (runmed, 1.43.0): R's documentation says the missing values are omitted, the … |
| D1441 | suspected | base-r |  | fft of data with a missing value (fft, 1.43.0): R's fft gives finite values at some frequencies (two of 48 … |
| D1442 | confirmed | forecast |  | dm.test with a missing error at an end (dmTest, 1.43.0): forecast's dm.test leaves the missing difference out … |
| D1445 | suspected |  |  | cor of a matrix with a variable that is missing, under use "everything" (cor, 1.43.0): R puts 1 on the … |
| D1121 | suspected | base-r |  | pbirthday with a non-integer number of classes and more people than classes (pbirthday, 1.35.1): R's product … |
| D0061 | confirmed | base-r | R043 | fisher.test (2 x 2) and mantelhaen.test(exact = TRUE): the conditional MLE and the confidence limits — … |
| D0068 | confirmed | epiR | R016 | epiR's score interval of the odds ratio (OR.strata.score of epi.2by2) — steps of 0.1% from 1.1 times (or … |
| D0071 | confirmed | Exact | R017 | Exact's two-sided "square" Boschloo test — the region is completed by Barnard's convexity, which the … |
| D0078 | confirmed | base-r |  | wilcox.test(x, conf.int = TRUE) (one sample or paired), exact with ties or zeros (the conditional interval of … |
| D0079 | confirmed | base-r | R018 | wilcox.test(x, y, conf.int = TRUE) and the one-sample wilcox.test(x, conf.int = TRUE), exact with ties or … |
| D0086 | confirmed | dunn.test | R020 | dunn.test's step-wise adjustments (holm, hs, hochberg, bh, by) with tied p-values — ties ranked in the order … |
| D0087 | confirmed |  | R021 | glm where an IRLS step increases the deviance (binomial y ~ x with all weights 1000) — glm.fit accepts the … |
| D0101 | confirmed |  | R022 | AIC of a gaussian glm with rows of weight 0 — Inf: the family's aic takes log(0) of their weights and counts … |
| D0102 | confirmed | base-r | R023 | residuals(glm, "deviance") without residual degrees of freedom — 0 for every row, also for a fit that has not … |
| D0106 | confirmed | base-r | R024, R092 | optim(method = "CG") — cgmin overwrites the start's value with the accepted one before fitting the parabola … |
| D1025 | confirmed | base-r |  | rma(yi, vi, mods = x, intercept = FALSE) — QE is not the sum of the model's squared Pearson residuals: 0.2368 … |
| D0134 | confirmed | nortest | R025 | nortest's pearson.test with a value whose pnorm rounds to 1 (an outlier about 8.3 sd or more above the mean) … |
| D0135 | confirmed | psych | R026 | psych's omega (minres) with a uniqueness at the lower bound 0.005 (a Heywood case) — fa passes L-BFGS-B the … |
| D0136 | confirmed | psych | R026 | psych's alpha with a singular item correlation matrix (a repeated item, an item that is the sum of others, or … |
| D0192 | confirmed |  | R027 | qbinom(-1e10, 1e5, 0.01, log.p = TRUE) — 37 (search stops early) — 0 (F(0) ≈ e^-1005 exceeds e^-1e10) |
| D0220 | confirmed |  | R028 | qhyper(1 - 1e-15, 1e4, 1e5, 5000) — 5000 — 617 (by definition) |
| D0242 | confirmed | base-r | R010 | ansari.test(conf.int = TRUE) with ties and exact unset (or TRUE) — error "object 'cint' not found" (with both … |
| D0244 | confirmed | base-r | R010 | ansari.test(c(1, 2, 3), c(-1, -2, -4), conf.int = TRUE) (exact, no ratio x / y >= 0 of the samples: all x on … |
| D0261 | confirmed |  | R031 | merge() on several keys whose values contain "\r", or NA against the text "NA" — rows with different keys … |
| D0262 | confirmed | DescTools | R015 | JonckheereTerpstraTest (DescTools) two-sided — can exceed 1 — at most 1 |
| D0263 | confirmed | DescTools, clinfun | R015 | JonckheereTerpstraTest (DescTools 0.99.60) exact p-value on R 4.6 — negative: -1.727 for three groups of six … |
| D0280 | confirmed | base-r | R032 | quade.test(y) where a block (row) has a missing value, e.g. y <- rbind(c(10,12,15), c(11,14,16), c(12,NA,17) … |
| D0286 | confirmed | expm | R033 | expm's expm(matrix(c(0, 0, 1, 0), 2), method = "Pade", order = 0) (also "Taylor", "PadeO", "TaylorO") — the … |
| D1702 | suspected | base-r |  | mauchly.test on contrasts that are the same for every subject up to rounding (m <- outer(c(5.1, 0.3, 7.7 … |
| D0359 | confirmed |  | R036 | pbeta(-1, 0, 2), pbeta(-1, 0, 0) (and an infinite shape) — 1, 0.5: the point masses are checked before q <= … |
| D0374 | confirmed |  | R037 | integrate(f, 0, -Inf), integrate(f, Inf, 1), integrate(f, Inf, -Inf), integrate(f, Inf, Inf) — the integral … |
| D1010 | suspected | survival |  | coxph(Surv(t, s) ~ x1 + x2) with x2 constant (or without information in the risk sets) when the fit runs out … |
| D1014 | suspected | survival |  | summary(coxph(Surv(t, s) ~ x1 + f + offset(x2), robust = TRUE))'s robust score test — without the offset in … |
| D1444 | confirmed | base-r, forecast, outliers | R002 | na.interp with missing values on series of even length (naInterp, tsclean, tsoutliers, nsdiffs; 1.43.0 … |
| D1449 | suspected | MASS | R076 | MASS's lda on a matrix with na.omit or na.exclude (lda, 1.43.0): lda(x, grouping, na.action = na.omit) and … |
| D1735 | suspected | survival | R133 | The curves of a stratified Cox fit without events (survfit of a coxph fit): survival 3.8-12 stops with … |
| D1731 | suspected | metafor | R132 | Printing an rma.mv fit whose inner factor has one level (rmaMv with struct "UN"): metafor 5.2.1 makes the … |
| D0989 | confirmed | base-r | R036 | qbeta(p, 0, 0, lower.tail = FALSE) (Beta(0, 0): mass 1/2 at 0 and at 1): R gives the lower-tail answer (0 for … |
| D1429 | suspected | base-r |  | ksmooth with a missing value (ksmooth; 1.43.0, revised in 1.47.0): R's ksmooth gives NA at the evaluation … |
| D1479 | suspected | base-r |  | uniroot with a fractional maxiter (1.45.0 check): R's uniroot(function(x) x^2 - 2, c(0, 2), maxiter = 1.5) … |
| D1656 | suspected | base-r | R088 | The continuity correction of propTest for two groups with given p (1.49.2): it does not exceed the distance … |
| D1657 | suspected | base-r | R085 | The expected count of a comparison of two rates (poissonTest with two counts and r other than 1, 1.49.2) … |
| D1697 | suspected |  | R087 | The p-value of Mauchly's test (mauchlyTest, aovEz, 1.49.2): the third term of the expansion has 3p, p the … |
| D1722 | suspected | afex | R129 | The generalized eta squared of one within-subject factor with two equal error sums of squares (aovEz): the … |
| D1082 | suspected | TOSTER | R067 | bootTTOST (TOSTER's boot_t_TOST, 1.35.0) studentizes each resample by its own standard error (Efron and … |
| D1087 | confirmed | mcr |  | mcreg with "TS" and slopes in the thousands: mcr's default quasilinear algorithm (methodlarge = TRUE) can … |
| D1069 | suspected | mcr |  | mcreg with "PaBaLarge" and too few points (1.35.0): where Passing-Bablok's rank interval is not defined … |
| D1514 | suspected | TOSTER |  | boot_t_TOST's SMD bounds with glass (bootTTOST; 1.47.0): TOSTER's boot_t_TOST converts bounds given on the … |
| D1655 | suspected | TOSTER | R106 | Intervals of Glass's delta (tTOST, tsumTOST with smdCi "nct" or "goulet", 1.49.2): TOSTER scales the … |
| D1317 | suspected | TOSTER |  | Paired summary statistics with n1 ≠ n2 (the TOSTER-style tests, 1.35.1): TOSTER's t test uses the smaller n … |
| D1647 | suspected | MASS | R121 | rlm with wtMethod: "inv" and rows of weight 0 (1.49.2): the rows are left out. MASS counts their residuals as … |
| D1648 | suspected | geepack, sandwich | R120 | geeAnova of a fit with jackknife standard errors (stdErr "jack", "j1s", "fij", 1.49.2): every row uses the … |
| D1263 | suspected | geepack |  | geeglm with scaleFix true (geeglm, 1.35.1): geepack's scale.fix = TRUE holds the scale at the starting glm's … |
| D1274 | suspected | glmnet |  | glmnet with coefficient limits of 0, and cv.glmnet on short fold paths (glmnet, cvGlmnet; 1.35.1): with a … |
| D1296 | suspected |  |  | rq's rho with weights (rq, 1.35.1): R reports the unweighted sum of the check losses at its solution, not the … |
| D1567 | confirmed | lme4 |  | lmer with a prior weight of 0 (lmer; 1.48.0): a row of weight 0 has infinite residual variance and no … |
| D1568 | confirmed | lme4 |  | simulate of a weighted lmer (simulateLmer; 1.48.0): rStats.js draws the residual of row i with standard … |
| D1569 | confirmed | lme4 |  | The profile of a weighted lmer (confintLmer, method profile; 1.48.0): lme4 2.0.6's profile intervals of the … |
| D1570 | suspected | emmeans, lmerTest |  | Kenward-Roger of a weighted lmer (lmerSummary, lmerAnova and lmerContest with ddf: "Kenward-Roger" … |
| D1573 | confirmed | lme4 |  | The semiparametric bootstrap of a weighted lmer (bootMerLmer with type: "semiparametric"; 1.48.0): rStats.js … |
| D1576 | suspected | lmerTest |  | lmerTest's Type II test of a covariate in an interaction (lmerAnova with type: "II" of y ~ x * A + (1 — S) … |
| D1580 | suspected | lme4 |  | predict of the random part with se.fit, without newdata (lmerPredict with randomOnly: true and seFit: true of … |
| D1093 | suspected | lmerTest |  | lmerTest's contest with a rank-deficient L and a right-hand side not 0 (lmerContest, 1.35.1): lmerTest … |
| D0574 | suspected |  | R011 | Third derivative of a cubic Hermite spline (splinefunH, and splinefun with method: "monoH.FC", deriv = 3) … |
| D1624 | suspected | splines | R091 | Monotone Hermite splines with a flat interval after a steep one (splinefun, method: "monoH.FC", 1.49.2): R … |
| D1505 | suspected | base-r |  | integrate's message where QUADPACK stops early (integrate; 1.47.0): with the same subintervals, value, error … |
| D1610 | suspected |  |  | Weighted deviance residuals of coxph (coxphResiduals, type: "deviance", weighted: true, 1.49.2): rStats.js … |
| D0631 | confirmed | survival |  | Split points with id and survival before 3.8-12: with counting-process data and id, a row that ends where the … |
| D0633 | suspected | survival | R101 | Robust Fleming–Harrington confidence limits: ctype does not change a stype: 1 curve, so with a robust … |
| D0644 | suspected | cmprsk |  | crr with cengroup, the variance (1.35.0; before it cengroup was refused): cmprsk's censoring term of a … |
| D0658 | confirmed | epiR | R038 | Equivalence power (epiSsequb, epiSsequc): epiR's power can be negative (epi.ssequc(0.3, 0.3, sigma = 0.25 … |
| D0660 | confirmed | epiR | R038 | Equality power for means (epiSsequc, type: "equality"): epiR stops with an internal error (object 'n.treat' … |
| D0661 | confirmed | epiR | R038 | Superiority power for proportions with unequal allocation (epiSssupb): epiR's value follows no formula found … |
| D1599 | suspected | epiR |  | Sample sizes for a true difference on the side of the null (epiSssupb, epiSssupc, epiSsequb, epiSsequc … |
| D0663 | confirmed | exact2x2 | R039 | powerPaired2x2 with errbound = 0: exact2x2's value is not the exact power (for pb = 0.5, pc = 0.3, npairs = … |
| D1598 | suspected | exact2x2 |  | powerPaired2x2 with a null odds ratio other than 1 (1.49.2): exact2x2 takes the tail by the order of pb and … |
| D1076 | suspected | powerSurvEpi |  | powerCT and ssizeCT with pilot data (1.35.0): powerSurvEpi's lambda at the control group's first time counts … |
| D1597 | suspected | WebPower |  | WebPower's wp.correlation with a negative r (wpCorrelation, 1.49.2): it takes \|r\|, so with rho0 other than 0 … |
| D1606 | suspected | pwr | R127 | pwr.r.test, one-sided, with sig.level above 0.5 (pwrRTest, 1.49.2): pwr takes the critical correlation as a … |
| D1683 | suspected | base-r |  | An unknown proportion of powerPropTest (1.49.2): a root in [0, 1], on the usual side of the known proportion … |
| D1590 | confirmed | base-r, lme4 |  | A profile endpoint of a random-effect sd near the boundary (confintLmer, sig01, 1.48.0): lme4 interpolates a … |
| D1051 | suspected | lme4 |  | The bootstrap's standard deviations for families with a dispersion (confintGlmer with method: "boot" … |
| D1053 | suspected | lme4 |  | simulate with newdata for a binomial cbind() response (simulateGlmer, 1.35.0): lme4 takes the numbers of … |
| D1105 | suspected | lme4 |  | simulate and bootMer with re.form keeping the first of two random terms (simulateLmer, bootMerLmer; 1.35.1) … |
| D1564 | confirmed | outliers | R084 | Grubbs' test: the two-sided p-value (grubbsTest, twoSided: true; 1.48.0, rStats Studio's feedback on 1.47.0) … |
| D1328 | suspected | PMCMRplus |  | The permutation p-value of the first dose in the step-down trend tests (1.35.1): PMCMRplus takes min(1, 2 P(Z … |
| D1596 | suspected | PMCMRplus | R096, R102 | manyOneUTest, pageTest, quadeTest where PMCMRplus is wrong (1.49.2): with unequal group sizes PMCMRplus's … |
| D1658 | suspected | PMCMRplus | R104 | The two-sided permutation test of shirleyWilliamsTest (method: "boot", 1.49.2): the larger of the statistics … |
| D1677 | suspected |  | R089 | Regression scores of a promax rotation (factanal, 1.49.2): Thomson's scores with the correlations of the … |
| D1208 | suspected | base-r |  | manova of a response constant within groups on an offset of 1e8 (manova, 1.35.1): R's decision of the … |
| D1209 | suspected |  |  | lda with a declared level that is empty and a prior for every level (lda, 1.35.1): R keeps the other levels' … |
| D1198 | suspected | base-r |  | cutree with several k and h also given (cutree, 1.35.1): R's help says k overrides h, but R names the columns … |
| D1199 | suspected | base-r | R068 | kmeans with algorithm "MacQueen" where squared distances overflow (kmeans, 1.35.1): with ties, an outlier and … |
| D1390 | confirmed | Ckmeans.1d.dp |  | Ckmeans.1d.dp on equal values with unequal weights (ckmeans, 1.38.0): when every value is the same, the size … |
| D1667 | suspected | Ckmeans.1d.dp | R113 | Weights of 0 and ties in ckmeans (1.49.2): over a range of k, values of weight 0 have no influence … |
| D1391 | confirmed | e1071 |  | naiveBayes with a character predictor and laplace (naiveBayes, 1.38.0): e1071 1.7.17 smooths a predictor's … |
| D1666 | suspected | e1071 | R112 | Densities that underflow in naiveBayes's predict (naiveBayesPredict, 1.49.2): log densities are used where a … |
| D1392 | confirmed | classInt |  | classInt's jenks on values with a large common part (classIntervals, 1.38.0): with values such as 95.3674404 … |
| D1393 | confirmed | classInt |  | classInt's fisher with breaks outside the data (classIntervals, 1.38.0): on small values (near 1e-5, with … |
| D1636 | suspected | classInt | R114 | fixedBreaks in classInt (classIntervals with style: "fixed", 1.49.2): the breaks given are used whatever n … |
| D1400 | confirmed | classInt, e1071 | R070 | classInt's bclust near 1e300 and 1e-300 (classIntervals, 1.38.0): near 1e300 its hclust stops twice on … |
| D1233 | suspected |  |  | The cross-correlation of one observation (ccf, acf; 1.35.1): NaN (0/0) in rStats.js; R leaves the cross term … |
| D1211 | suspected | ca |  | ca with nd in [0, 1) and caCoord of one dimension (ca, caCoord; 1.35.1): R's ca keeps one dimension (its 1:nd … |
| D1616 | suspected | ca |  | Distances and inertias of the rows in mjca (rowdist, rowinertia, 1.49.2): rStats.js gives the chi-square … |
| D1558 | suspected | ca |  | mjca's indicator analysis of a subset of categories (mjca with lambda "indicator" and subsetcat; 1.48.0): the … |
| D1559 | suspected | ca |  | mjca's Burt analysis of a subset of categories: the rows (mjca with lambda "Burt" and subsetcat; 1.48.0): the … |
| D1529 | suspected | ca |  | mjca's supplementary variables before an active one (mjca with supcol and lambda "adjusted" or "Burt" … |
| D1668 | suspected | ca | R111 | mjca's supplementary categories with lambda "indicator" (mjca, 1.49.2): their principal coordinates and … |
| D1708 | confirmed | WeightIt |  | The standard errors of coxphWeightit (coxphWeightit): vcov: "asympt" is that of WeightIt::coxph_weightit() … |
| D1594 | suspected | mediation |  | Terms computed from the treatment or the mediator in mediate (mediate, 1.49.2): rStats.js recomputes I(M^2) … |
| D1406 | suspected | MASS | R071, R074 | theta.ml's Newton steps leave the maximum of the likelihood (thetaMl, glmNb, 1.42.0): MASS's theta.ml starts … |
| D1407 | suspected | MASS | R072 | theta.ml, theta.md and theta.mm of a weighted glm fit use weights 1 (thetaMl, thetaMd, thetaMm, 1.42.0) … |
| D1408 | suspected | MASS | R073 | theta.md returns 0 where the deviance stays below dfr (thetaMd, 1.42.0): with no overdispersion (the deviance … |
| D1409 | suspected | MASS | R075 | The negative binomial deviance of responses between 0 and 1 (negativeBinomial, glmNb, 1.42.0): MASS's … |
| D1723 | suspected | base-r | R130 | Kendall's test with values that differ only by rounding (corTest): rStats.js ranks the values as they are … |
| D1513 | suspected | qcc |  | qcc.options set inside a function (qcc with runLength; 1.47.0): qcc.options(run.length = 16) called inside a … |
| D1678 | suspected | qcc | R109 | The interval of Cpm (processCapability, 1.49.2): its degrees of freedom are n (1 + d²)² / (1 + 2 d²), d the … |
| D1679 | suspected | qcc | R108 | An np chart with new groups of another size (qcc, 1.49.2): each group is centred on its size times the … |
| D1190 | suspected | qcc |  | OC curves of attribute charts with a lower limit that is not an integer (ocCurves, 1.35.1): qcc's beta is P(X … |
| D1525 | suspected | survival, survivalROC |  | survivalROC with a prediction time before every observed time (survivalROC with method: "KM"; 1.47.0) … |
| D0799 | confirmed |  | R001 | predictHoltWinters, multiplicative intervals: the seasonal factors are taken cyclically (R reads them at … |
| D1659 | suspected | base-r | R090 | predictHoltWinters, multiplicative intervals (1.49.2): the error of the step itself has the weight 1. R gives … |
| D1660 | suspected | forecast |  | ets with missing values (1.49.2): sigma2 divides by the number of observed values less the parameters … |
| D0800 | confirmed |  | R002 | stl with robustness weights: 6 times the true median of \|R\| (R takes a wrong order statistic for some even … |
| D0801 | confirmed | forecast | R008, R044 | forecastEts: the damped trend of class 3 models at h = 1, and the seasonal term of the ANA / MNA interval … |
| D0803 | confirmed | forecast | R013 | autoArima's stepwise search continues from the best model's own neighbours (R skips the neighbours without … |
| D1556 | suspected | forecast |  | auto.arima's candidate fits that stop at a saddle point (autoArima; 1.48.0, forecast 9.1.0): on LakeHuron … |
| D1593 | suspected | forecast |  | autoArima on a constant series with a missing value after its first observed value (autoArima; 1.48.0 … |
| D0804 | confirmed | forecast | R006, R007 | ndiffs(test = "pp") uses Phillips and Perron's statistic with the lagged level (urca's ur.pp uses the current … |
| D1555 | suspected | forecast |  | nsdiffs and ocsb.test lag selection on a short series (nsdiffs, ocsbTest; 1.48.0, forecast 9.1.0): resolved … |
| D0805 | confirmed | forecast | R009, R040, R041, R042 | croston forecasts from the state after the last observation; easter(easterMon = true) on quarterly data gives … |
| D1518 | suspected | metafor | R123 | rma without intercept: Q_E and τ² as if yi were centred (rma with intercept: false; 1.47.0): metafor's rma … |
| D1691 | suspected | metafor | R123 | Equal estimates in a regression through the origin (rma with intercept: false, 1.49.2): Q_E is the residual … |
| D0807 | confirmed | forecast | R014 | meanf with a missing value: the interval uses the number of observed values (R uses the length). forecast … |
| D1248 | suspected | base-r |  | Calendars of the years before 1000 (easter, bizdays; 1.35.1): R's dates of those years do not parse … |
| D1613 | suspected | forecast |  | New York closings of 2018-12-05 and 2025-01-09 (bizdays, 1.49.2): the exchange was closed on both days; R's … |
| D1249 | suspected | base-r |  | cvLm on one observation or on a constant response (cvLm, 1.35.1): of one observation the adjusted R² is NaN … |
| D1251 | suspected | base-r |  | fourier with h below 1 (fourier, 1.35.1): an error in rStats.js; R's rows n + 1 to n + h count down (h = 0 … |
| D1252 | suspected |  |  | invBoxCox's bias adjustment where lambda·z + 1 < 0 (invBoxCox, 1.35.1): rStats.js's b (1 + fvar (1 − lambda) … |
| D1665 | suspected | tseries | R110 | The residual degrees of freedom of terasvirtaTest and whiteTest with type "F" (1.49.2): n − 2 lag − 1 − df … |
| D1705 | suspected |  |  | arima with method "CSS", an MA part and missing values: R leaves out every observation after the first … |
| D1744 | suspected | forecast | R135 | auto.arima leaves out the mean of a series in large units (autoArima): for 24 values from 9.9e13 to 1.4e14 … |
| D1730 | suspected | forecast | R131 | Multiplicative errors with a mean below 0 (ets): such a model needs one-step means above 0. forecast's ets … |
| D0962 | confirmed | meta | R064 | metacont with sm: "ROM" and metamean with sm: "MLN" at a mean of 0: meta gives the study TE -Inf and no … |
| D1696 | suspected | survival | R100 | se(rmean) of a robust curve (survfit, 1.49.2): the standard error of the restricted mean is that of the … |
| D1538 | suspected | emmeans |  | emtrends with emmeans' offset argument (emtrends; 1.47.0): emmeans adds the value of offset to the trends … |
| D1548 | suspected | emmeans, ordinal | R080, R081 | emtrends of a clm with a scale model (emtrends; 1.47.0): emmeans' trends in the latent, linear.predictor and … |
| D0845 | confirmed | equivalence | R003 | mvt for equivalence tests uses the correlation of the statistics (R's error not imitated). With delta and … |
| D1515 | suspected | emmeans |  | emmip with a nesting argument (emmipData; 1.47.0): emmeans' emmip stops ("invalid argument type") whenever … |
| D1560 | suspected | emmeans, ordinal |  | emmeans' bias adjustment with regrid in the same call (emmeans, refGrid, emmipData with regrid, biasAdjust … |
| D1096 | suspected | ordinal |  | ordinal's clmm with one scalar random term swaps the loglog and cloglog links (clmm, 1.35.1): at a standard … |
| D1736 | suspected | base-r | R134 | aov with Error() and missing values: R stops with "'qr' and 'y' must have the same number of rows" on 54 … |
| D0866 | confirmed | coxme | R004 | coxme's sparse approximation is R's by default (sparse: [50, 0.02]): in the first random term with at least … |
| D1357 | suspected | base-r |  | survSplit's event of a row with a missing time (survSplit, 1.35.1): R's event there is 0 or the row's status … |
| D1482 | suspected | survRM2 |  | rmst2's default tau with a 1/2-coded status (rmst2, 1.45.1): survRM2 reads each arm's status as Surv() does … |
| D1360 | suspected | base-r |  | tmerge's cumevent and options (tmerge, 1.35.1): R's cumevent counts the events at or before a subject's … |
| D1609 | suspected | sandwich |  | Robust variance of coxph with tt() (coxph, 1.49.2): with robust: true, or weights that are not integers, and … |
| D1064 | suspected | metafor |  | AIC of rma.mv with one GEN column (rmaMv, 1.35.0): rmaMv counts the estimated parameters; metafor counts one … |
| D1066 | suspected | Matrix, metafor |  | rma.mv's R, dist and sparse (rmaMv, 1.35.0): the matrices of R and dist have one set of names ({ names … |
| D1496 | suspected | meta |  | meta's Mantel-Haenszel estimate with a missing event count (metabin, metainc; 1.47.0): meta's Mantel-Haenszel … |
| D1600 | suspected | pROC |  | kappa in power.roc.test for two curves (powerRocTest, DeLong's method on full AUCs, 1.49.2): pROC uses kappa … |
| D1601 | suspected | pROC |  | Obuchowski's variance with unequal standard deviations and partial areas (varRoc, covRoc, rocTest … |
| D1595 | suspected | base-r |  | offset() in aov with Error() (aov, 1.49.2): rStats.js subtracts the offset from the response, as without … |
| D1067 | suspected | pROC |  | roc.test's unpaired Venkatraman test (rocTest with method: "venkatraman", 1.35.0): pROC pools the proportion … |
| D1645 | suspected | pROC | R105 | Venkatraman's tests with tied values (rocTest with method: "venkatraman", 1.49.2): pROC ranks tied values of … |
| D1068 | suspected | pROC |  | ci.coords at the best threshold (ciCoords, 1.35.0): with best.policy = "omit" pROC misaligns the replicates … |
| D0990 | confirmed | PMCMRplus | R063 | dunnettTest and williamsTest with two groups (one comparison): PMCMRplus fails with "subscript out of … |
| D1602 | suspected | pROC |  | Covariance of two ROC curves of opposite directions (covRoc, powerRocTest with method: "obuchowski", 1.49.2) … |
| D1628 | suspected | PMCMRplus, multcomp | R103 | Two-sided p-values of dunnettTest (1.49.2): PMCMRplus gives min(1, 2 P(max T ≥ \|t\|)). rStats.js gives P(max … |
| D1353 | suspected | pROC |  | The power of two ROC curves with the bootstrap (powerRocTest, 1.35.1): pROC draws one bootstrap only (its … |
| D0893 | suspected | base-r | R045 | A row with leverage 1 (a factor level with one observation): its sigma(i) is s in rStats.js. R gives sqrt(d / … |
| D0898 | suspected |  | R046 | psmirnov with log.p: rStats.js gives the log of the exact probabilities (-Inf where one is 0). R replaces the … |
| D1003 | suspected | base-r |  | psmirnov(exact = FALSE, lower.tail = FALSE): R gives 0 from z = √(m n / (m + n)) q = 2.4 on (Kolmogorov's … |
| D0904 | suspected | base-r | R047 | loess with span > 1: the neighbourhood radius is the largest distance times span^(1/p), as R's help page … |
| D1671 | suspected | base-r | R093 | loess with unequal prior weights (1.49.2): one.delta and two.delta, and with them s, the standard errors and … |
| D0907 | suspected | base-r | R048 | smooth (tukeySmooth): R's flag of a changed S step is wrong in some cases and then skips the stages after it … |
| D0908 | suspected |  | R049 | runmed with na.action = "na.omit": R 4.6.2 returns shifted values and uninitialised memory; rStats.js gives … |
| D1511 | suspected | base-r |  | The periodic super smoother on fewer than 5 points (supsmu with periodic: true; 1.47.0): the running lines' … |
| D1709 | confirmed |  |  | smooth.spline chooses a false minimum of GCV where the curve goes through nearly all points: the residuals … |
| D1219 | suspected | base-r | R077 | smooth's kind "3" on three values (tukeySmooth, 1.35.1): R's Tukey end rule reads beyond the vector … |
| D1220 | suspected | base-r |  | loess.smooth with evaluation in (0, 1) (loessSmooth, 1.35.1): R returns one x and no y; rStats.js the fit at … |
| D1476 | suspected | base-r |  | smoothSpline with a fractional nknots (1.45.0): R's smooth.spline(x, y, nknots = 4.5) warns "bvalue() mflag … |
| D0913 | suspected | base-r | R050 | nlm and nlminb at a non-finite start: R returns the start as the solution (nlm: the largest double as the … |
| D0915 | suspected |  | R051 | nlminb on an exactly quadratic objective: R reports "false convergence (8)" with convergence 1 although it is … |
| D0917 | suspected |  | R052 | constrOptim: convergence 0 when the outer test holds at the last allowed outer iteration (R reports 7 … |
| D1163 | suspected |  |  | nlminb of an objective of size 1e-20 or below (nlminb, 1.35.1, revised 1.49.2): R's PORT ends at the start … |
| D1164 | suspected | base-r |  | L-BFGS-B refusing its control (optim, structTS; 1.35.1): where R's L-BFGS-B stops before evaluating the … |
| D1167 | suspected | base-r |  | Nelder-Mead and CG with maxit 0 or negative (optim, mle; 1.35.1): R's par is memory never set (1.36e-312 … |
| D1168 | suspected | base-r |  | L-BFGS-B with gradients above 1e154 (optim, 1.35.1): R's line search ends after another number of evaluations … |
| D1169 | suspected |  |  | SANN with a negative maxit (optim, 1.35.1): R makes no evaluation but reports maxit (−1) as its count … |
| D1506 | suspected | base-r |  | constrOptim's counts (constrOptim; 1.47.0): R's help page says the counts are "the sum of all … |
| D0923 | suspected |  | R053 | nextn: R truncates a non-integer n (nextn(10.5) is 10, smaller than n), returns 1 for negative n and, with … |
| D0924 | suspected | base-r | R054 | convolve "filter": R drops values for a y of length 1 (convolve(1:4, 2, type = "f") is (4, 6), not (2, 4, 6 … |
| D1472 | suspected | base-r | R078 | cpgram's ordinates (cpgram, 1.44.4): R's plot drops the last periodogram ordinate when the number of … |
| D0929 | suspected | base-r | R055 | structTS with missing values: R's loglik is -0.5 (n / N)(sum log F + sum v^2 / F) - 0.5 N log(2 pi), with the … |
| D0931 | suspected |  | R056 | Kalman functions and makeArima: R checks nothing (wrong sizes recycle or crash, nit >= 1 has no documented … |
| D0933 | suspected |  | R057, R058 | armaAcf and acf2Ar: R's ARMAacf does not check stationarity (ARMAacf(1.1) is 1.1^k, above 1), returns two … |
| D0936 | suspected | splines | R059 | splineDesign with a negative derivs: R silently uses 0; rStats.js: an error. Sparse output (R's sparse = … |
| D0938 | suspected | splines | R061 | backSpline of a decreasing spline: R's result is garbage (an NA row first, values like 76 for 3.4); rStats.js … |
| D0943 | suspected | base-r | R062 | R's free1way and options(contrasts): with Helmert contrasts set globally, R's permutation statistic is half … |
| D1224 | confirmed |  | R069 | predict of a periodic spline with deriv = −1 (1.35.1): R ends with "segfault from C stack overflow" (reported … |
| D1386 | confirmed | haven |  | readDta (1.37.0): %tC (milliseconds since 1960 counting UTC's leap seconds) has the leap seconds inserted … |
| D1388 | confirmed | haven |  | readDta (1.37.0): files haven 2.5.5 refuses are read: formats 120 and 121 (Stata 18's alias variables; an … |

## Needs attention

- R001 sent 2026-11-27: check for an answer (R (stats): Incorrect coefficient indexing for prediction intervals in multiplicative seasonal models)
- R002 sent 2026-11-27: check for an answer (R (stats): Incorrect median calculation in robustness weights for even-length series due to consecutive psort calls)
- R003 fixed in emmeans development version (GitHub main, merged 2026-12-01); not on CRAN: update rStats.js's documents and fixtures if they depend on the old behaviour
- R004 sent 2026-11-29: check for an answer (coxme: The penalized df of a correlated first term with sparse levels does not follow from coxme's own variance matrix)
- R006 sent 2026-11-27: check for an answer (urca: ur.pp builds the statistic with y_t instead of y_{t-1} (and a 1:0 loop with use.lag = 0))
- R008 fixed in forecast 9.1.0 on CRAN (2026-12-10); compared and agreeing on 2026-12-21 (experiments/w147/w3/c57-ets-f91.mts): update rStats.js's documents and fixtures if they depend on the old behaviour
- R010 draft: decide whether to send (R (stats): ansari.test(conf.int = TRUE) with ties and an exact test: error "object 'cint' not found")
- R011 sent 2026-12-01: check for an answer (R (stats): The third derivative divides by h once instead of h^2)
- R012 sent 2026-11-20: check for an answer (MASS: predict.polr ignores the offset of newdata)
- R015 draft: decide whether to send (DescTools: JonckheereTerpstraTest: two-sided p-values above 1 and negative exact p-values on R 4.6)
- R016 draft: decide whether to send (epiR: epi.2by2 (OR.strata.score): The score interval of the odds ratio is searched in steps from 1.1 times the estimate)
- R017 draft: decide whether to send (Exact: exact.test(method = "boschloo"), two-sided "square": The rejection region is completed by Barnard's convexity)
- R018 fixed in R-devel svn r91087 (2026-12-14); not yet in a release: update rStats.js's documents and fixtures if they depend on the old behaviour
- R020 draft: decide whether to send (dunn.test: step-wise adjustments (holm, hs, hochberg, bh, by): Tied p-values are ranked in the order of the comparisons)
- R021 sent 2026-12-06: check for an answer (R (stats): binomial glm with large prior weights reports converged = TRUE at coefficients of 1e15 (no separation): the default start depends on the weights)
- R023 draft: decide whether to send (R (stats): residuals.glm (type = "deviance") without residual df: The deviance residuals are 0 for every row when there are no resi)
- R024 draft: decide whether to send (R (stats): optim(method = "CG") (cgmin): cgmin overwrites the start's value with the accepted one before fitting the parabola)
- R025 draft: decide whether to send (nortest: pearson.test: A value whose pnorm rounds to 1 falls in class k + 1)
- R026 draft: decide whether to send (psych: fa (minres gradient), smc (for alpha's G6): fa passes L-BFGS-B the gradient of an objective with the diagonal)
- R027 draft: decide whether to send (R (stats): qbinom with log.p = TRUE and a deep log p: qbinom)
- R028 draft: decide whether to send (R (stats): qhyper near p = 1: qhyper)
- R031 draft: decide whether to send (R (base): merge on several keys: The keys of several columns are pasted with "\r")
- R032 draft: decide whether to send (R (stats): quade.test with a missing value: A block with a missing value is dropped but still counted in b)
- R033 draft: decide whether to send (expm: expm(method = "Pade" | "Taylor" | ..., order = 0): order = 0 silently returns the identity matrix instead of an error or)
- R036 draft: decide whether to send (R (stats): pbeta and qbeta with a shape 0 or Inf: the point masses are checked before q <= 0, and qbeta(lower.tail = FALSE) at shapes 0, 0 gives the lower tail)
- R037 draft: decide whether to send (R (stats): integrate over reversed infinite ranges: integrate)
- R038 draft: decide whether to send (epiR: epi.ssequb, epi.ssequc, epi.sssupb: Sample size and power for trial designs)
- R039 draft: decide whether to send (exact2x2: power of the paired 2 x 2 test with errbound = 0: The power at errbound = 0 is not the exact power)
- R041 draft: decide whether to send (forecast: hw(initial = "simple"): the intervals put the Holt-Winters beta* into the ets variance as beta)
- R042 draft: decide whether to send (forecast: thetaf with a seasonal adjustment: the interval width is not reseasonalised)
- R043 fixed in R-devel (Bug 19293 closed 2026-12-07); not yet in a release: update rStats.js's documents and fixtures if they depend on the old behaviour
- R044 fixed in forecast 9.1.0 on CRAN (2026-12-10); compared and agreeing on 2026-12-21 (experiments/w147/w3/c57-ets-f91.mts): update rStats.js's documents and fixtures if they depend on the old behaviour
- R045 draft: decide whether to send (R (stats): lm.influence: sigma(i) of a row with hat value 1 is sqrt(d/(d-1)) s instead of s)
- R046 draft: decide whether to send (R (stats): psmirnov(log.p = TRUE) replaces the whole result by a Monte Carlo approximation when one probability is 0)
- R047 draft: decide whether to send (R (stats): loess: for span > 1 the neighbourhood is the largest distance times sqrt(span) for every number of predictors, not span^(1/p))
- R048 draft: decide whether to send (R (stats): smooth: the 'changed' flag of the S step is sometimes FALSE after S changed values, so 3RS3R skips its last stage)
- R049 sent 2026-12-06: check for an answer (R (stats): runmed(na.action = "na.omit"): the end rule is applied after the NAs are put back (the uninitialised value was PR#19300, fixed in r90890))
- R050 draft: decide whether to send (R (stats): nlm and nlminb return the start as a converged solution when the objective is NaN or Inf there)
- R051 draft: decide whether to send (R (stats): nlminb reports "false convergence (8)" at the optimum of an exactly quadratic function)
- R052 draft: decide whether to send (R (stats): constrOptim reports convergence 7 when the outer test holds at the last allowed outer iteration)
- R053 draft: decide whether to send (R (stats): nextn: a non-integer n is truncated (nextn(10.5) is 10 < n) and non-coprime factors give a product that is not the smallest)
- R054 draft: decide whether to send (R (stats): convolve(type = "filter") drops values when y has length 1 and returns an empty vector when n = m = 1)
- R055 draft: decide whether to send (R (stats): StructTS: with missing values loglik multiplies the Gaussian part by n/N)
- R056 draft: decide whether to send (R (stats): makeARIMA accepts a non-stationary phi (negative or infinite Pn) and an unknown SSinit without an error)
- R057 fixed in R-devel svn r91184 (2026-12-29); not yet in a release: update rStats.js's documents and fixtures if they depend on the old behaviour
- R058 draft: decide whether to send (R (stats): acf2AR accepts a sequence that is not an autocorrelation (not positive definite) and returns meaningless coefficients)
- R059 draft: decide whether to send (R (splines): splineDesign silently treats a negative derivs as 0)
- R060 draft: decide whether to send (R (splines): interpSpline fails for x scaled by 1e8 or 1e-8; its 'period' is ignored and 'ord' other than 4 fails)
- R061 draft: decide whether to send (R (splines): backSpline of a decreasing interpolation spline returns a meaningless inverse)
- R062 draft: decide whether to send (R (stats): free1way: the permutation statistic depends on options(contrasts) (halved under Helmert contrasts))
- R063 draft: decide whether to send (PMCMRplus: dunnettTest and williamsTest fail with two groups)
- R064 draft: decide whether to send (meta: ROM and MLN with a mean of 0: the study is left out of Q and tau2 but counted in k)
- R065 draft: decide whether to send (R (stats4): stats4: profile() of an mle fit with 'which' given by name fails with "subscript out of bounds" (a request: accept names, as confint does, or give a clear error))
- R067 candidate: decide whether to send (TOSTER: boot_t_TOST: each resample's variance is taken about the null-shifted mean, not its own mean (p-values depend on the location))
- R068 sent 2026-12-06: check for an answer (R (stats): kmeans(algorithm = "MacQueen") corrupts R's memory when squared distances overflow)
- R069 fixed in R-devel svn r91041 (2026-12-07); backport to R-patched planned: update rStats.js's documents and fixtures if they depend on the old behaviour
- R070 draft: decide whether to send (e1071: bclust() on data near 1e300 corrupts R's memory (a later gc() segfaults))
- R071 draft: decide whether to send (MASS: theta.ml() keeps Newton steps that leave the maximum of the likelihood and returns far from it without a warning)
- R072 draft: decide whether to send (MASS: theta.ml(), theta.md() and theta.mm() ignore the prior weights of a weighted glm fit)
- R073 draft: decide whether to send (MASS: theta.md() returns 0 when the deviance stays below dfr (no root), the opposite end)
- R074 draft: decide whether to send (MASS: theta.ml(limit = 1) fails with "object 'i' not found")
- R075 draft: decide whether to send (MASS: The negative binomial deviance takes y log(max(1, y)/mu): not a deviance for 0 < y < 1)
- R076 draft: decide whether to send (MASS: lda on a matrix with na.action = na.omit or na.exclude stops with non-conformable arrays)
- R077 draft: decide whether to send (R (stats): smooth(x, kind = "3") on three values: the left end does not follow Tukey's end-point rule and does not shift with the data)
- R078 draft: decide whether to send (R (stats): cpgram drops the last ordinate when their number is even, not the Nyquist ordinate when the length is even; the band's m follows)
- R079 acknowledged: check whether it is fixed (survival: coxph: Wald test silently drops a covariate measured in large units, but still reports df = k)
- R080 candidate: decide whether to send (emmeans: emtrends of a clm with a scale model: latent and linear.predictor trends leave out the scale)
- R081 candidate: decide whether to send (emmeans: emtrends of a clm with a scale model in mode mean.class: wrong trends, one row, the trend variable named as averaged)
- R082 candidate: decide whether to send (emmeans: ordinal modes of a clm stop with 'Argument eta must be a nonempty numeric vector' when no row of the grid is estimable)
- R083 candidate: decide whether to send (emmeans: Documentation: the scale on which emmeans()'s offset is added when regrid is given)
- R084 draft: decide whether to send (outliers: grubbs.test(two.sided = TRUE): a one-sided p-value above 0.5 is reflected, so a sample without outliers gets p = 0)
- R085 draft: decide whether to send (R (stats): poisson.test(): the "expected count1" of the two-sample test is wrong when r != 1)
- R086 candidate: decide whether to send (R (stats): glm, lm, qr (rank with several nearly equal columns): an exactly dependent column can be kept)
- R087 candidate: decide whether to send (R (stats): mauchly.test: the third term of the p-value expansion has 3 times the number of measurements where the dimension tested belongs; the same hypothesis tested on the contrasts gives another p)
- R088 candidate: decide whether to send (R (stats): prop.test (two groups with p given): the continuity correction is used although it exceeds the difference)
- R089 candidate: decide whether to send (R (stats): factanal (promax, scores = "regression"): the scores leave out the correlations of the rotated factors)
- R090 candidate: decide whether to send (R (stats): predict.HoltWinters (multiplicative, prediction interval): the first psi weight is not 1)
- R092 candidate: decide whether to send (R (stats): optim (method = "CG", value and par): the value returned is not that of par when it stops early (par 0, value 3.24, f(par) 9). See also R024)
- R093 candidate: decide whether to send (R (stats): loess (weights, one.delta and two.delta): with unequal weights the deltas are those of the unweighted residual operator, so s and the standard errors are off (1.0447 for 1.0549))
- R094 candidate: decide whether to send (R (stats): loess (family = "symmetric" with a gross outlier): a point whose neighbours all have robustness weight 0 is fitted as 0, up to 0.29 from the clean fit)
- R095 candidate: decide whether to send (R (stats): fligner.test, quade.test (ties): ranks of computed deviations and ranges are split by rounding)
- R096 candidate: decide whether to send (R (stats): quade.test (all values tied): a table in which every block is tied gives p 9.9e-08 instead of no test)
- R097 candidate: decide whether to send (R (stats): quantile (types 1 to 3): the fuzz is absolute)
- R098 candidate: decide whether to send (R (stats): predict.lm, predict.glm (non-estimable predictions): the check is absolute)
- R099 candidate: decide whether to send (R (stats): psmirnov (missing z): a missing value gives a number (0.2))
- R100 candidate: decide whether to send (survival: summary.survfit (se(rmean) of a robust curve): the standard error of the restricted mean is not robust)
- R102 candidate: decide whether to send (PMCMRplus: manyOneUTest (sign of the statistic), pageTest (continuity correction): manyOneUTest)
- R103 candidate: decide whether to send (PMCMRplus: dunnettTest (two-sided p): p is twice the one-sided probability, not that of the largest |T|)
- R104 candidate: decide whether to send (PMCMRplus: shirleyWilliamsTest (two-sided permutation test): only the upward statistic is used)
- R105 candidate: decide whether to send (pROC: roc.test (method = "venkatraman") with ties: tied values are ranked in the order of the rows, so the test depends on that order; size at 5 % up to 35.5 % (paired) and 24.5 % (unpaired))
- R106 candidate: decide whether to send (TOSTER: smd intervals of Glass's delta (nct, goulet): the interval can miss the estimate)
- R108 candidate: decide whether to send (qcc: qcc (type "np", newdata of another size): the calibration centre 6 is used for groups whose centre is 12)
- R109 candidate: decide whether to send (qcc: process.capability (Cpm interval): the degrees of freedom lack a square)
- R110 candidate: decide whether to send (tseries: terasvirta.test, white.test (type "F"): the residual degrees of freedom are n - lag - df instead of n - 2 lag - 1 - df)
- R111 candidate: decide whether to send (ca: mjca (lambda = "indicator" with supcol): the coordinates of supplementary categories are multiplied by the singular value once too often)
- R112 candidate: decide whether to send (e1071: predict.naiveBayes (densities that underflow): an underflowing density is replaced by 0.001, more than the density in nearer classes)
- R113 candidate: decide whether to send (Ckmeans.1d.dp: Ckmeans.1d.dp (weights of 0 and the choice of k): values of weight 0 count in the choice)
- R114 candidate: decide whether to send (classInt: classIntervals (style "fixed"): fixedBreaks are thrown away when the default number of classes reaches the number of distinct values)
- R116 candidate: decide whether to send (ordinal: clm (nominal covariate) and clmm (random slope), origin of a covariate: the thresholds are judged at the value 0 only ("fit is invalid" for z - 50); clmm fails to converge at t + 200)
- R117 candidate: decide whether to send (lme4: isSingular (units of a random slope): theta is compared with 1e-4 in the units of the data)
- R118 candidate: decide whether to send (lme4: glmer (rows of weight 0): sigma, BIC and nobs count them)
- R119 candidate: decide whether to send (lmerTest: anova, contest (joint F of coefficients in very different units): a degree of freedom is lost)
- R120 candidate: decide whether to send (geepack: anova.geeglm (std.err "jack", "j1s", "fij"): anova(fit) uses the san.se covariance, anova(a, b) the fit's own)
- R121 candidate: decide whether to send (MASS: rlm (wt.method = "inv", weights of 0): residuals of rows of weight 0 enter the scale as 0)
- R123 candidate: decide whether to send (metafor: rma (intercept = FALSE, equal estimates); predict (dropped moderators): QE 0 with p 1 where the residual sum is 1.6667; a row of newmods with values for all moderators is taken as the model's columns)
- R124 candidate: decide whether to send (interactions: sim_slopes (weighted fit): the sd of the moderator divides by sum(w) - 1 of the weights as given, so it depends on their scale)
- R125 candidate: decide whether to send (mcr: mcreg (Passing-Bablok, decimals): slopes are compared exactly, so the slope and its interval change with the unit)
- R126 candidate: decide whether to send (readxl: read_excel (escapes in formula text, quotes in a sheet name of range): "a_x000D_b" is left in the text of a formula; the range "'John''s'!A1)
- R127 candidate: decide whether to send (pwr: pwr.r.test (one-sided, sig.level above 0.5): power 0.1016 at r = 0 (n 20) with sig.level 0.9, where it must be the level)
- R128 candidate: decide whether to send (R (stats): wilcox.test (conf.int = TRUE, normal approximation): the limits depend on the unit of the data)
- R129 candidate: decide whether to send (afex: aov_ez: the generalized eta squared leaves out one of two equal error sums of squares (0.0667 for 0.0345))
- R130 candidate: decide whether to send (R (stats): cor.test (method = "kendall"): the statistic and the ties in its variance follow different rules for values that differ only by rounding (z 1.2874; 1.2945 by the formula))
- R131 candidate: decide whether to send (forecast: ets: a multiplicative-error fit with one-step means below 0 is returned, with a log-likelihood that is not comparable)
- R132 candidate: decide whether to send (metafor: print of an rma.mv fit (struct = "UN") whose inner factor has one level stops: replacement has length zero)
- R133 candidate: decide whether to send (survival: survfit of a stratified coxph fit without events: subscript out of bounds)
- R134 candidate: decide whether to send (R (stats): aov with Error() and missing values stops: 'qr' and 'y' must have the same number of rows)
- R135 candidate: decide whether to send (forecast: auto.arima: the mean of a series near 1e14 is left out; it is there for the same series divided by 1e14)
- R136 candidate: decide whether to send (ordinal: clm (link = "cauchit"): the log-likelihood reported is not that of its estimates (-50.1192 for -50.1150))
- R137 candidate: decide whether to send (nnet: multinom with a covariate near 1e-4: standard errors of 3.7e-5 for 24722, and a search that stops at a deviance of 77.949 for 77.002)
- D1431 r-bug (confirmed) without a report: - **DescTools' JonckheereTerpstraTest with a missing value** (`jonckheereTest`, 
- D1440 r-bug (suspected) without a report: - **runmed with na.action "na.omit"** (`runmed`, 1.43.0): R's documentation says
- D1441 r-bug (suspected) without a report: - **fft of data with a missing value** (`fft`, 1.43.0): R's `fft` gives finite v
- D1442 r-bug (confirmed) without a report: - **dm.test with a missing error at an end** (`dmTest`, 1.43.0): forecast's `dm.
- D1445 r-bug (suspected) without a report: - **cor of a matrix with a variable that is missing, under use "everything"** (`
- D1121 r-bug (suspected) without a report: - **pbirthday with a non-integer number of classes and more people than classes*
- D0078 r-bug (confirmed) without a report: | `wilcox.test(x, conf.int = TRUE)` (one sample or paired), exact with ties or z
- D1025 r-bug (confirmed) without a report: | `rma(yi, vi, mods = x, intercept = FALSE)` | QE is not the sum of the model's 
- D1702 r-bug (suspected) without a report: | `mauchly.test` on contrasts that are the same for every subject up to rounding
- D1010 r-bug (suspected) without a report: | `coxph(Surv(t, s) ~ x1 + x2)` with x2 constant (or without information in the 
- D1014 r-bug (suspected) without a report: | `summary(coxph(Surv(t, s) ~ x1 + f + offset(x2), robust = TRUE))`'s robust sco
- D1429 r-bug (suspected) without a report: - **ksmooth with a missing value** (`ksmooth`; 1.43.0, revised in 1.47.0): R's `
- D1479 r-bug (suspected) without a report: - **uniroot with a fractional `maxiter`** (1.45.0 check): R's `uniroot(function(
- D1087 r-bug (confirmed) without a report: - **mcreg with "TS" and slopes in the thousands:** mcr's default quasilinear alg
- D1069 r-bug (suspected) without a report: - **mcreg with "PaBaLarge" and too few points** (1.35.0): where Passing-Bablok's
- D1514 r-bug (suspected) without a report: - **boot_t_TOST's SMD bounds with glass** (`bootTTOST`; 1.47.0): TOSTER's boot_t
- D1317 r-bug (suspected) without a report: - **Paired summary statistics with n1 ≠ n2** (the TOSTER-style tests, 1.35.1): T
- D1263 r-bug (suspected) without a report: - **geeglm with scaleFix true** (`geeglm`, 1.35.1): geepack's scale.fix = TRUE h
- D1274 r-bug (suspected) without a report: - **glmnet with coefficient limits of 0, and cv.glmnet on short fold paths** (`g
- D1296 r-bug (suspected) without a report: - **rq's rho with weights** (`rq`, 1.35.1): R reports the unweighted sum of the 
- D1567 r-bug (confirmed) without a report: - **lmer with a prior weight of 0** (`lmer`; 1.48.0): a row of weight 0 has infi
- D1568 r-bug (confirmed) without a report: - **simulate of a weighted lmer** (`simulateLmer`; 1.48.0): rStats.js draws the 
- D1569 r-bug (confirmed) without a report: - **The profile of a weighted lmer** (`confintLmer`, method profile; 1.48.0): lm
- D1570 r-bug (suspected) without a report: - **Kenward-Roger of a weighted lmer** (`lmerSummary`, `lmerAnova` and `lmerCont
- D1573 r-bug (confirmed) without a report: - **The semiparametric bootstrap of a weighted lmer** (`bootMerLmer` with `type:
- D1576 r-bug (suspected) without a report: - **lmerTest's Type II test of a covariate in an interaction** (`lmerAnova` with
- D1580 r-bug (suspected) without a report: - **predict of the random part with se.fit, without newdata** (`lmerPredict` wit
- D1093 r-bug (suspected) without a report: - **lmerTest's contest with a rank-deficient L and a right-hand side not 0** (`l
- D1505 r-bug (suspected) without a report: - **integrate's message where QUADPACK stops early** (`integrate`; 1.47.0): with
- D1610 r-bug (suspected) without a report: - **Weighted deviance residuals of `coxph`** (`coxphResiduals`, `type: "deviance
- D0631 r-bug (confirmed) without a report: - **Split points with `id` and survival before 3.8-12:** with counting-process d
- D0644 r-bug (suspected) without a report: - **crr with cengroup, the variance** (1.35.0; before it `cengroup` was refused)
- D1599 r-bug (suspected) without a report: - **Sample sizes for a true difference on the side of the null** (`epiSssupb`, `
- D1598 r-bug (suspected) without a report: - **`powerPaired2x2` with a null odds ratio other than 1** (1.49.2): exact2x2 ta
- D1076 r-bug (suspected) without a report: - **powerCT and ssizeCT with pilot data** (1.35.0): powerSurvEpi's lambda at the
- D1597 r-bug (suspected) without a report: - **WebPower's `wp.correlation` with a negative r** (`wpCorrelation`, 1.49.2): i
- D1683 r-bug (suspected) without a report: - **An unknown proportion of `powerPropTest`** (1.49.2): a root in [0, 1], on th
- D1051 r-bug (suspected) without a report: - **The bootstrap's standard deviations for families with a dispersion** (`confi
- D1053 r-bug (suspected) without a report: - **simulate with newdata for a binomial cbind() response** (`simulateGlmer`, 1.
- D1105 r-bug (suspected) without a report: - **simulate and bootMer with re.form keeping the first of two random terms** (`
- D1328 r-bug (suspected) without a report: - **The permutation p-value of the first dose in the step-down trend tests** (1.
- D1208 r-bug (suspected) without a report: - **manova of a response constant within groups on an offset of 1e8** (`manova`,
- D1209 r-bug (suspected) without a report: - **lda with a declared level that is empty and a prior for every level** (`lda`
- D1198 r-bug (suspected) without a report: - **cutree with several k and h also given** (`cutree`, 1.35.1): R's help says k
- D1390 r-bug (confirmed) without a report: - **Ckmeans.1d.dp on equal values with unequal weights** (`ckmeans`, 1.38.0): wh
- D1391 r-bug (confirmed) without a report: - **naiveBayes with a character predictor and laplace** (`naiveBayes`, 1.38.0): 
- D1393 r-bug (confirmed) without a report: - **classInt's fisher with breaks outside the data** (`classIntervals`, 1.38.0):
- D1233 r-bug (suspected) without a report: - **The cross-correlation of one observation** (`ccf`, `acf`; 1.35.1): NaN (0/0)
- D1211 r-bug (suspected) without a report: - **ca with nd in [0, 1) and caCoord of one dimension** (`ca`, `caCoord`; 1.35.1
- D1616 r-bug (suspected) without a report: - **Distances and inertias of the rows in `mjca`** (`rowdist`, `rowinertia`, 1.4
- D1558 r-bug (suspected) without a report: - **mjca's indicator analysis of a subset of categories** (`mjca` with `lambda` 
- D1559 r-bug (suspected) without a report: - **mjca's Burt analysis of a subset of categories: the rows** (`mjca` with `lam
- D1529 r-bug (suspected) without a report: - **mjca's supplementary variables before an active one** (`mjca` with `supcol` 
- D1708 r-bug (confirmed) without a report: - **The standard errors of `coxphWeightit`** (`coxphWeightit`): `vcov: "asympt"`
- D1594 r-bug (suspected) without a report: - **Terms computed from the treatment or the mediator in `mediate`** (`mediate`,
- D1513 r-bug (suspected) without a report: - **qcc.options set inside a function** (`qcc` with `runLength`; 1.47.0): qcc.op
- D1190 r-bug (suspected) without a report: - **OC curves of attribute charts with a lower limit that is not an integer** (`
- D1525 r-bug (suspected) without a report: - **survivalROC with a prediction time before every observed time** (`survivalRO
- D1660 r-bug (suspected) without a report: - `ets` with missing values (1.49.2): sigma2 divides by the number of observed v
- D1249 r-bug (suspected) without a report: - **cvLm on one observation or on a constant response** (`cvLm`, 1.35.1): of one
- D1251 r-bug (suspected) without a report: - **fourier with h below 1** (`fourier`, 1.35.1): an error in rStats.js; R's row
- D1252 r-bug (suspected) without a report: - **invBoxCox's bias adjustment where lambda·z + 1 < 0** (`invBoxCox`, 1.35.1): 
- D1705 r-bug (suspected) without a report: - **`arima` with method "CSS", an MA part and missing values**: R leaves out eve
- D1538 r-bug (suspected) without a report: - **emtrends with emmeans' offset argument** (`emtrends`; 1.47.0): emmeans adds 
- D1560 r-bug (suspected) without a report: - **emmeans' bias adjustment with regrid in the same call** (`emmeans`, `refGrid
- D1096 r-bug (suspected) without a report: - **ordinal's clmm with one scalar random term swaps the loglog and cloglog link
- D1357 r-bug (suspected) without a report: - **survSplit's event of a row with a missing time** (`survSplit`, 1.35.1): R's 
- D1482 r-bug (suspected) without a report: - **rmst2's default tau with a 1/2-coded status** (`rmst2`, 1.45.1): survRM2 rea
- D1360 r-bug (suspected) without a report: - **tmerge's cumevent and options** (`tmerge`, 1.35.1): R's cumevent counts the 
- D1609 r-bug (suspected) without a report: - **Robust variance of `coxph` with `tt()`** (`coxph`, 1.49.2): with `robust: tr
- D1064 r-bug (suspected) without a report: - **AIC of rma.mv with one GEN column** (`rmaMv`, 1.35.0): rmaMv counts the esti
- D1496 r-bug (suspected) without a report: - **meta's Mantel-Haenszel estimate with a missing event count** (`metabin`, `me
- D1600 r-bug (suspected) without a report: - **`kappa` in `power.roc.test` for two curves** (`powerRocTest`, DeLong's metho
- D1601 r-bug (suspected) without a report: - **Obuchowski's variance with unequal standard deviations and partial areas** (
- D1595 r-bug (suspected) without a report: - **`offset()` in `aov` with `Error()`** (`aov`, 1.49.2): rStats.js subtracts th
- D1067 r-bug (suspected) without a report: - **roc.test's unpaired Venkatraman test** (`rocTest` with `method: "venkatraman
- D1068 r-bug (suspected) without a report: - **ci.coords at the best threshold** (`ciCoords`, 1.35.0): with best.policy = "
- D1602 r-bug (suspected) without a report: - **Covariance of two ROC curves of opposite directions** (`covRoc`, `powerRocTe
- D1353 r-bug (suspected) without a report: - **The power of two ROC curves with the bootstrap** (`powerRocTest`, 1.35.1): p
- D1003 r-bug (suspected) without a report: - **psmirnov(exact = FALSE, lower.tail = FALSE)**: R gives 0 from z = √(m n / (m
- D1511 r-bug (suspected) without a report: - **The periodic super smoother on fewer than 5 points** (`supsmu` with `periodi
- D1709 r-bug (confirmed) without a report: - **smooth.spline chooses a false minimum of GCV where the curve goes through ne
- D1220 r-bug (suspected) without a report: - **loess.smooth with evaluation in (0, 1)** (`loessSmooth`, 1.35.1): R returns 
- D1476 r-bug (suspected) without a report: - **smoothSpline with a fractional `nknots`** (1.45.0): R's `smooth.spline(x, y,
- D1163 r-bug (suspected) without a report: - **nlminb of an objective of size 1e-20 or below** (`nlminb`, 1.35.1, revised 1
- D1164 r-bug (suspected) without a report: - **L-BFGS-B refusing its control** (`optim`, `structTS`; 1.35.1): where R's L-B
- D1167 r-bug (suspected) without a report: - **Nelder-Mead and CG with maxit 0 or negative** (`optim`, `mle`; 1.35.1): R's 
- D1168 r-bug (suspected) without a report: - **L-BFGS-B with gradients above 1e154** (`optim`, 1.35.1): R's line search end
- D1169 r-bug (suspected) without a report: - **SANN with a negative maxit** (`optim`, 1.35.1): R makes no evaluation but re
- D1506 r-bug (suspected) without a report: - **constrOptim's counts** (`constrOptim`; 1.47.0): R's help page says the count
- D1386 r-bug (confirmed) without a report: - **readDta** (1.37.0): `%tC` (milliseconds since 1960 counting UTC's leap secon
