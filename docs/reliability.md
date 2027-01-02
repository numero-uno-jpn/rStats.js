# Reliability

English | [日本語](ja/reliability.md)

How far the results of rStats.js can be trusted, in numbers. The numbers between the marked comments are written by
`node scripts/reliability.mjs` from the files that hold them, at each release; the text around them is not.
How a single comparison with R passes is in [accuracy](accuracy.md); where rStats.js and R differ on purpose, and why,
is in [differences from R](differences-from-r.md).

## In short

<!-- reliability:summary -->
| | |
|---|---|
| Compared with | R 4.6.2 (x86_64), CRAN packages from a dated snapshot (oracle/Dockerfile*) |
| Functions compared with R | 848 (0 not on the covering arrays) |
| Cases of the covering arrays (compared with R) | 153,332 (126 experiments) |
| Tests | 22,390 |
| Line coverage of src/ | 98.6 % (136,637 lines) |
<!-- /reliability:summary -->

The tests are those of the CI run in which all passed (Linux, Node 22 and 24; 2026-12-31); the line coverage is that of the
last run of the whole suite with coverage (2026-12-24, for 1.49.2).

## How the results are checked

- **Against R.** Every exported function is compared with R on the inputs of its tests, and from 1.35.1 also on
  covering arrays: every pair of options with every pair of their values, and the triples of options that the source
  reads together, on random and real data, with missing values, ties, extreme scales and the other edges
  (`briefs/check-1.35.1/`). Where R itself is wrong, the reference is a high-precision computation (Rmpfr, gmp) and the
  difference is recorded.
- **Without R.** An invariance audit (shifting, scaling and reordering the data must change the results as the
  mathematics says) and a contract audit of every public function: inputs are not changed in place, the same call gives
  the same result, a missing row, a zero weight, a short or empty input and `null` against `NaN` behave as documented,
  errors are the library's and not the JavaScript engine's, and no call runs away.
- **Independent reviews.** From 1.44.1, reviewers without the history of the code read one area at a time (the
  model-fitting core, the readers of data files, emmeans, survival analysis, and the changes of each release) and must
  show every finding with a script that calls the library.
- **On two platforms.** The tests run on macOS (arm64) and Linux (x86_64), where the last digits of the math library
  differ.

## Random comparison with R

The same random data and options are given to rStats.js and to R, and the results are compared (differential testing).
The data have more often than real data do what faults were found with: values far from 0, very large and small units, ties, outliers, missing values, small and unequal
groups. The first run was made for 1.49.2 (2026-12-24); since then a machine has compared almost without a break, each time
the version under development. The numbers are the sum over all these versions, so no single version was tested on
all of the data, and faults that were repaired on the way are counted too.

<!-- reliability:random -->
| | |
|---|---|
| Data sets (all runs together) | 193,501,390 (62 runs up to 2027-01-02, of the versions from 1.49.2 to 1.52.3) |
| With results of both to compare | 175,835,578 |
| Functions or sets of functions | 59 |
| No unexplained difference | `chisqTest`, `fisherTest`, `prcomp`, `roc` |
| Kinds of differences | 890 (on R's side 530, neither better 255, faults of rStats.js 70, of the comparison itself 35, not judged yet 0) |
<!-- /reliability:random -->

A kind of difference is one quantity of one function that differs in the same way; it can hold one case or thousands. The kinds
are judged on a few cases each, not on every case.

Where the two differ, R is asked again with the same data in other units, in another order or from another origin, which
must not change the answer; what is left is judged by the likelihood at both answers, by the definition, or in
high-precision arithmetic. Most differences are R's rounding on such data, or a lower maximum of the likelihood in R
(for `wilcoxTest`, the exact interval with ties, where rStats.js inverts its own test and R does not always):
in one `lmer` fit of 72 rows with a response near 1e-5, R gives 243.7 degrees of freedom, and 67.8, as rStats.js does,
once the response is in larger units. The runs also found faults of rStats.js, which 1.49.2 repairs (`glm` with the
Gamma family stopping where there is a solution, `clm` returning NaN without a warning, the exact interval of
`wilcoxTest`), and later runs more; they are in [fixes](fixes.md) and in the CHANGELOG. The fits where R's is the
better one are under "Known weak points".

What this does not show: a fault that rStats.js and R share is not seen; the share of differences is that of the
generated data, not of real use; and the other functions are compared on designed cases only.

### What the random comparison found, release by release

The runs are grouped by the release that repaired what they found: those on 1.52.1, and on the versions under development
after it, led to 1.52.2. A serious fault is one marked "high" in the list of [fixes](fixes.md) (our own grading).

<!-- reliability:random-faults -->
| Repaired in | Runs from | Functions covered | What was added | Compared with R | Faults of rStats.js | Per million | In newly covered functions | Serious ones | Possible with ordinary data (wrong values) | Ordinary data, per million |
|---|---|--:|---|--:|--:|--:|--:|--:|--:|--:|
| 1.49.3 | 2026-12-24 | 98 | the start: common tests, regression, mixed models, survival, time series | 4,108,129 | 12 | 2.92 | – | 4 | 6 (3) | 1.46 |
| 1.50.0 | 2026-12-25 | 100 (+2) | exponential smoothing (`ets`), many covariates, a share of data without anything unusual | 50,888,222 | 15 | 0.29 | 0 | 6 | 8 (2) | 0.16 |
| 1.51.0 | 2026-12-27 | 100 | – | 20,561,611 | 5 | 0.24 | 0 | 0 | 2 (2) | 0.10 |
| 1.52.0 | 2026-12-28 | 100 | – | 5,902,858 | 2 | 0.34 | 0 | 0 | 0 | 0.00 |
| 1.52.1 | 2026-12-28 | 126 (+26) | models with a difficult search (`clmm`, `rmaMv`, `structTS`, `factanal`, …), options left at their defaults before | 53,680,998 | 23 | 0.43 | 8 | 5 | 8 (5) | 0.15 |
| 1.52.2 | 2026-12-31 | 789 (+663) | distributions to the far tails, many more tests, the documented examples with random data; 261 kinds of differences left from earlier runs judged | 19,658,041 | 22 | 1.12 | 2 | 1 | 2 (1) | 0.10 |
| 1.52.3 | 2027-01-01 | 854 (+65) | what follows a fit (tests, means, predictions), tables of counts, effect sizes, numerical tools | 19,625,775 | 11 | 0.56 | 7 | 1 | 2 (2) | 0.10 |
| (1.52.3 itself) | 2027-01-01 | 854 | – | 1,409,944 | 0 | 0.00 | 0 | 0 | 0 | 0.00 |
<!-- /reliability:random-faults -->

"Functions covered" counts the exported functions that the generated calls use at the end of those runs (in brackets: the new ones),
not every combination of their options. The mix of data stayed much the same throughout: in 74 to 79 % of the cases (without the
share of plain data) something is unusual, such as an outlier or extreme units.

"Possible with ordinary data" counts the faults that a user could meet in an ordinary analysis, by the rule of
["Wrong results with ordinary data and usage"](#wrong-results-with-ordinary-data-and-usage) below; in brackets those that gave a wrong value, while the others stopped with an
error, a needless warning or without an end. The others need special conditions: extreme values, separated or degenerate data, rare options. That is our own
judgement, and not a sharp line: groups that a predictor separates completely also occur in small real studies. Where the condition
of a fault is not known, it is counted as possible with ordinary data.

The rate is not a steady decline, and the rows are not equal tests. It fell by a factor of ten after the first runs. It was
higher again for 1.52.1, where 8 of the 23 faults were in newly covered functions, and for 1.52.2. There only 2 of the 22 were in
new functions, although 663 were added; many came from differences left from earlier runs, which were judged together then, so
that row also counts faults that the runs before it had met. For 1.52.3 it was 7 of the 11. The faults possible with
ordinary data fell from 1.46 per million to between 0 and 0.16 since 1.50.0; the last two releases had 2 each. The rate of serious faults is also much lower than at the start: 0.97 per million
in the first runs, 0.12 or less since, and 0.05 for the last two releases. Most of the later faults need special
data, such as groups that a predictor separates completely. The last row is the released 1.52.3, whose run is still short: no fault
found in it yet does not mean that there is none. A fault is counted once, however many data sets show it, and the rate is
that of this generated data, not of real use. 1.51.1 is not listed: it repaired nothing found in this way.

**Where the two differ, R is not therefore wrong.** Most kinds of differences on R's side are limits of
floating-point arithmetic or of an iterative search on extreme data, some of them documented or announced by a warning, and others
are a choice between two defensible definitions. Only what still looked like a fault after the
checks above became a candidate for a report. The candidates are then judged apart from this project, by a reader of R's
sources (which rStats.js is written without); "not a bug" there means by design, a known limit, or data that cannot be
estimated.

<!-- reliability:random-r -->
| Release | Functions covered | Compared with R | Candidates | Per million | Confirmed as bugs | Not bugs | Not judged yet |
|---|--:|--:|--:|--:|--:|--:|--:|
| up to 1.52.1 | 126 | 135,141,818 | 20 | 0.15 | 16 | 4 | 0 |
| 1.52.2 | 789 | 19,658,041 | 7 | 0.36 | 3 | 4 | 0 |
| 1.52.3 | 854 | 19,625,775 | 14 | 0.71 | 10 | 4 | 0 |
| **all** |  | 174,425,634 | 41 | 0.24 | 29 | 12 | 0 |
<!-- /reliability:random-r -->

"Confirmed" is that reader's verdict, not the authors' answer: most of these are not reported yet, and some are already
corrected in a development version. Most are in packages, not in R itself, and some are minor or need unusual data. The candidates were
collected from 1.52.1 on, so its row takes in the earlier runs as well. Each has a page under
[reports](../differences/reports/README.md).

## Known weak points

Found and not repaired as of 1.52.3; the counts are those of the version in which each was measured (1.50.0 where none is
named). The limits on size and time are in [performance](performance.md#limits).

- **A lower maximum of the likelihood.** `arima` with several MA terms: since 1.52.0 a search over the MA part looks for the higher
  maximum, and still ended on a lower one in 14 of 440 random series (R more often). `lmer` with two
  random-effect terms on 9 to 15 rows: 8 of 5,001 random sets. `arima` without a mean on values far from 0: where the
  maximum lies within 1e-16 of a unit root, the log-likelihood can be 0.1 to 0.3 too low (1.52.2). `clm` with `scale` on
  small data with two maxima: the lower one in some orders of the rows, in 1 of 6,532 random sets (1.52.3).
- **Profile intervals on very small samples.** `clmConfint` with 15 to 20 rows: with the cauchit link a limit 10 to 17 %
  too near in 2 of 300 sets; for a few sets NaN with a warning where the limit is infinite.
- **Fits that the data do not determine, without a warning.** `coxph` with a frailty term that diverges (1 of 2,000 small
  random sets); `rmaMv` with a variance component that the moderators already explain.
- **Slow in some cases.** `confintGlmer` for poisson with the square-root link (2 minutes in one case) and for data
  that a predictor separates completely (up to a minute, and some limits are NaN with a warning), `nlsConfint` of a
  curve that the data barely determine (up to 47 s), `clmConfint` with a scale model whose groups lack a category (up to
  87 s), `rmaMv` with a spatial structure on 300 places (about 14 s), a seasonal `arima` of a series with missing
  values (5 to 6 s; 1.52.2), `glmConfint` on separated data (1 to 3 s for 15 rows; 1.52.3).
- **An error where R gives a result.** `rqSummary` with `se: "rank"` where two rows are almost the same (1 random set).
- **An error on a fit that has a solution.** `lmer` with a random slope and a covariate value far from the others: "did not converge" in 1 of
  43,000 random sets.
- **Not the lowest GCV.** `smoothSpline` searches as R does and may end in another valley of the GCV than the lowest one, without
  a warning (39 of 600 random sets; R in 38).
- **A logistic `glm` with extreme predictors.** With a covariate near 1e10 beside ordinary values (the square of an outlier of
  1e5), or offsets with a standard deviation near 20, the fit can stop short of the maximum and still be reported as converged
  (R's too: deviance 57.84 for 20.64); `multinom` reaches it.
- **Numbers near the ends of the double range** (about 1e±300): some functions give NaN, 0 or Infinity
  ([D1405](differences-from-r.md)).

## Line coverage of the tests, by area

<!-- reliability:coverage -->
| Area | Lines | Covered | Functions never called |
|---|---:|---:|---:|
| causal | 1,787 | 98.5 % | 2 / 155 |
| descriptive | 3,829 | 99.5 % | 2 / 272 |
| distributions | 14,799 | 97.0 % | 18 / 1260 |
| emmeans | 3,214 | 98.6 % | 20 / 273 |
| format | 5,281 | 99.3 % | 0 / 232 |
| internal | 5,392 | 99.6 % | 0 / 99 |
| io | 6,180 | 95.3 % | 7 / 369 |
| linalg | 3,664 | 98.3 % | 2 / 199 |
| locales | 6,804 | 100.0 % | 0 / 6 |
| mixed | 5,720 | 98.8 % | 4 / 350 |
| multivariate | 3,894 | 99.0 % | 0 / 182 |
| numerics | 3,842 | 99.2 % | 0 / 187 |
| plot | 1,687 | 99.6 % | 1 / 77 |
| regression | 21,119 | 98.5 % | 12 / 1417 |
| smoothing | 2,435 | 99.9 % | 0 / 162 |
| special | 4,991 | 97.0 % | 4 / 227 |
| tests | 36,989 | 99.3 % | 9 / 2318 |
| timeseries | 5,010 | 99.3 % | 2 / 404 |
| **total** | 136,637 | 98.6 % | 83 / 8189 |
<!-- /reliability:coverage -->

## NIST Statistical Reference Datasets

The [StRD](https://www.itl.nist.gov/div898/strd/) are datasets with certified results to 15 digits, made to test
statistical software. The table gives the smallest log relative error (LRE: about the number of correct digits, at most
the digits NIST certifies) over each dataset's certified values: means, standard deviations and lag-1
autocorrelations (univariate), sums of squares, mean squares, F and R² (ANOVA), coefficients and their standard errors
(linear and nonlinear regression). The nonlinear problems are run from NIST's first
(farther) and second (nearer) starting values. Two cells hold a word in place of a number:

- **stopped**: the fit ended with an error and gave no result (not a wrong one). In R's column the reasons are: the start
  is too far, so that the search loses its direction ("singular gradient": Nelson and Rat42 from the first start, both
  solved from the second) or the model is not finite there; or the curve fits the data almost exactly, and R's default
  test of convergence cannot be met ("step factor reduced below minFactor": Lanczos1 to 3). For such data R's help
  advises `nls.control(scaleOffset = 1)`, with which R finishes the five Lanczos fits.
- **column dropped**: Filip, a polynomial of degree 10, loses a column to the rank check of the least-squares fit, in
  rStats.js as in R.

R's column is R 4.6.2 **with its default settings** (`nls`'s relative-offset tolerance 1e-5), the way most users run
it; R gets more digits on the nonlinear problems with a tighter tolerance. rStats.js iterates its fits to the
optimum, so it is not limited by such a tolerance.

<!-- reliability:nist -->
| Group | Dataset | rStats.js | R |
|---|---|---:|---:|
| univariate | PiDigits | 14.8 | 13.0 |
| univariate | Lottery | 14.9 | 15.0 |
| univariate | Lew | 14.8 | 15.0 |
| univariate | Mavro | 13.1 | 13.1 |
| univariate | Michelso | 13.4 | 13.4 |
| univariate | NumAcc1 | 15.0 | 15.0 |
| univariate | NumAcc2 | 15.0 | 14.4 |
| univariate | NumAcc3 | 9.5 | 9.5 |
| univariate | NumAcc4 | 8.3 | 8.3 |
| ANOVA | SiRstv | 13.1 | 12.7 |
| ANOVA | SmLs01 | 15.0 | 15.0 |
| ANOVA | SmLs02 | 15.0 | 14.8 |
| ANOVA | SmLs03 | 15.0 | 13.4 |
| ANOVA | AtmWtAg | 10.2 | 9.6 |
| ANOVA | SmLs04 | 10.1 | 9.6 |
| ANOVA | SmLs05 | 9.9 | 9.6 |
| ANOVA | SmLs06 | 9.9 | 9.6 |
| ANOVA | SmLs07 | 4.0 | 3.6 |
| ANOVA | SmLs08 | 3.9 | 3.5 |
| ANOVA | SmLs09 | 3.9 | 1.8 |
| linear regression | Norris | 13.9 | 12.6 |
| linear regression | Pontius | 13.5 | 11.9 |
| linear regression | NoInt1 | 14.7 | 14.4 |
| linear regression | NoInt2 | 14.9 | 15.0 |
| linear regression | Filip | column dropped | column dropped |
| linear regression | Longley | 14.5 | 12.8 |
| linear regression | Wampler1 | 15.0 | 9.1 |
| linear regression | Wampler2 | 13.2 | 12.9 |
| linear regression | Wampler3 | 13.5 | 9.5 |
| linear regression | Wampler4 | 13.5 | 7.9 |
| linear regression | Wampler5 | 13.5 | 5.9 |
| nonlinear regression | Misra1a start1 | 10.5 | 6.7 |
| nonlinear regression | Misra1a start2 | 10.5 | 7.4 |
| nonlinear regression | Chwirut2 start1 | 8.9 | 4.9 |
| nonlinear regression | Chwirut2 start2 | 8.6 | 5.9 |
| nonlinear regression | Chwirut1 start1 | 8.6 | 5.9 |
| nonlinear regression | Chwirut1 start2 | 10.0 | 5.9 |
| nonlinear regression | Lanczos3 start1 | 8.6 | 5.1 |
| nonlinear regression | Lanczos3 start2 | 8.7 | stopped |
| nonlinear regression | Gauss1 start1 | 10.6 | 6.8 |
| nonlinear regression | Gauss1 start2 | 10.6 | 6.6 |
| nonlinear regression | Gauss2 start1 | 9.9 | 6.2 |
| nonlinear regression | Gauss2 start2 | 9.9 | 6.3 |
| nonlinear regression | DanWood start1 | 11.0 | 7.4 |
| nonlinear regression | DanWood start2 | 10.7 | 6.6 |
| nonlinear regression | Misra1b start1 | 9.9 | 6.2 |
| nonlinear regression | Misra1b start2 | 9.0 | 6.2 |
| nonlinear regression | Kirby2 start1 | 10.1 | 6.3 |
| nonlinear regression | Kirby2 start2 | 9.0 | 5.8 |
| nonlinear regression | Hahn1 start1 | 10.2 | 6.1 |
| nonlinear regression | Hahn1 start2 | 9.8 | 5.2 |
| nonlinear regression | Nelson start1 | 8.8 | stopped |
| nonlinear regression | Nelson start2 | 8.9 | 5.3 |
| nonlinear regression | MGH17 start1 | stopped | stopped |
| nonlinear regression | MGH17 start2 | 9.9 | 5.2 |
| nonlinear regression | Lanczos1 start1 | 2.9 | stopped |
| nonlinear regression | Lanczos1 start2 | 2.8 | stopped |
| nonlinear regression | Lanczos2 start1 | 9.0 | stopped |
| nonlinear regression | Lanczos2 start2 | 8.5 | stopped |
| nonlinear regression | Gauss3 start1 | 10.3 | 5.9 |
| nonlinear regression | Gauss3 start2 | 10.5 | 5.9 |
| nonlinear regression | Misra1c start1 | 10.5 | 6.7 |
| nonlinear regression | Misra1c start2 | 10.6 | 6.7 |
| nonlinear regression | Misra1d start1 | 10.8 | 6.6 |
| nonlinear regression | Misra1d start2 | 10.9 | 7.6 |
| nonlinear regression | Roszman1 start1 | 10.2 | 5.5 |
| nonlinear regression | Roszman1 start2 | 8.7 | 5.4 |
| nonlinear regression | ENSO start1 | 8.7 | 4.1 |
| nonlinear regression | ENSO start2 | 8.6 | 4.0 |
| nonlinear regression | MGH09 start1 | stopped | stopped |
| nonlinear regression | MGH09 start2 | 8.7 | 4.9 |
| nonlinear regression | Thurber start1 | 8.4 | 4.8 |
| nonlinear regression | Thurber start2 | 8.3 | 4.9 |
| nonlinear regression | BoxBOD start1 | 8.4 | stopped |
| nonlinear regression | BoxBOD start2 | 9.1 | 5.7 |
| nonlinear regression | Rat42 start1 | 9.2 | stopped |
| nonlinear regression | Rat42 start2 | 9.2 | 6.8 |
| nonlinear regression | MGH10 start1 | stopped | stopped |
| nonlinear regression | MGH10 start2 | 8.6 | 5.5 |
| nonlinear regression | Eckerle4 start1 | stopped | stopped |
| nonlinear regression | Eckerle4 start2 | 10.4 | 7.0 |
| nonlinear regression | Rat43 start1 | stopped | stopped |
| nonlinear regression | Rat43 start2 | 9.0 | 5.7 |
| nonlinear regression | Bennett5 start1 | 6.8 | 4.3 |
| nonlinear regression | Bennett5 start2 | 6.4 | 5.1 |
<!-- /reliability:nist -->

## Differences from R

Every known difference from R is an entry of the [differences database](differences-from-r.md), with the reason and,
where R is at fault, the report sent to R's maintainers.

<!-- reliability:differences -->
| Classification | Entries |
|---|---:|
| design choice | 742 |
| R fails | 433 |
| R inaccurate | 310 |
| R bug | 179 |
| matched to R | 68 |
| note | 39 |
| unsupported | 35 |
| **total** | 1806 |
<!-- /reliability:differences -->

## Wrong results found in released versions

Every case known from 1.44.1 on in which a valid call returned a wrong number, or NaN, and not an error: found by the
project's own reviews and checks for the most part, and all repaired in the version named. Faults that touch no result
(messages, invalid arguments accepted, printing, reading files, speed) are with these in [all fixes](fixes.md).

<!-- reliability:wrong-summary -->
| Kind | Ordinary data and usage | Special conditions only | All |
|---|---:|---:|---:|
| formula or procedure | 41 | 53 | 94 |
| argument or setting lost or mixed up | 45 | 44 | 89 |
| missing values, weight 0 | 27 | 20 | 47 |
| lost digits, rounding | 33 | 59 | 92 |
| stopped at a worse solution | 18 | 31 | 49 |
| extreme or degenerate data | 2 | 70 | 72 |
| **all** | 166 | 277 | 443 |
<!-- /reliability:wrong-summary -->

The number shows how closely the versions were examined, not how often a user meets a fault: most were found by reviews
that looked for them on purpose, with data made to provoke them. "(R too)": R or the R package gives the same wrong
result. Look for the functions you use, and use the newest version.

## Wrong results with ordinary data and usage

These could be met in an ordinary analysis: covariates such as calendar years, decimal data with ties, missing values,
weights, offsets, or a documented option.

<!-- reliability:wrong-ordinary -->
### Many areas

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| many prediction functions | `""` in the new data | missing values, weight 0 | read as 0 | 1.49.2 | RV283 |
| `survfit`, `coxph`, `survreg`, `concordance`, `robustRma`, `tapply`, `aggregate` | `""` among numeric groups, clusters or strata | missing values, weight 0 | `""` became a group of its own | 1.49.2 | RV282 |
| `cusum`, `ewma`, `qcc`, `kappamFleiss`, `spectrum`, `balTab`, `weightit` | rows in typed arrays | argument or setting lost or mixed up | NaN or other results | 1.49.2 | RV262 |
| many functions | an empty string `""` in a numeric column | missing values, weight 0 | read as 0 | 1.49.2 | RV244 |
| many functions | a misspelt option string | argument or setting lost or mixed up | another method was used without a warning | 1.49.2 | RV242 |
| many functions | options given by position, not in an object (`pnorm(1, 5, 2)`) | argument or setting lost or mixed up | ignored: the defaults were used | 1.49.2 | RV241 |

### Descriptive statistics

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `omega` | factors that are nearly uncorrelated | stopped at a worse solution | omegaH 0.170 for 0.206 in one case (R too) | 1.52.1 | RV499 |
| `classIntervals` | `"maximum"` with decimal data | lost digits, rounding | the number of classes changed with the unit | 1.49.2 | RV446 |
| `quantile`, `boxplotStats`, `cut`, `mean`, `qcc`, `shewhartRules` | a value exactly on a boundary (the 0.07 quantile of 1 to 100, types 1 to 3) | lost digits, rounding | rounding put it on the other side (8 for 7) (R too) | 1.49.2 | RV418 |
| `processCapability` | a process off target | formula or procedure | the interval of Cpm was too wide (R too) | 1.49.2 | RV417 |
| `qcc` | np chart, new groups of another size | formula or procedure | the calibration centre was used: false runs (R too) | 1.49.2 | RV416 |
| `mqcc` | `newdata` with groups of another size | formula or procedure | evaluated with the original group size | 1.49.2 | RV186 |
| `ocCurves` | counts exactly on a limit | formula or procedure | the probabilities left them out | 1.49.2 | RV184 |
| `qcc` | groups of 25 | extreme or degenerate data | d2 and d3 were NaN: no control limits | 1.49.2 | RV183 |

### Distributions

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| the distribution functions | parameters in integer or 32-bit typed arrays | argument or setting lost or mixed up | wrong numbers or NaN | 1.49.2 | RV421 |
| the distribution functions | an `Int32Array` as argument | argument or setting lost or mixed up | the result was truncated to integers | 1.49.2 | RV263 |

### Tests, agreement, power

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `epiSsequb`, `epiSsninfb`, `epiSssupb` | an odd `n`, or `r` other than 1 | formula or procedure | a power of 0.5877 for 0.5856 | 1.52.2 | RV535 |
| `wilcoxTest` | the exact interval with ties or zeros | formula or procedure | could hold values that the test rejects | 1.49.2 | RV443 |
| `ciSe`, `ciSp` | the default points (0.3, 0.6, 0.7) | lost digits, rounding | rounding gave the value of the next point (R too) | 1.49.2 | RV370 |
| `rocTest` | `"venkatraman"`, data with ties | formula or procedure | rejected too often (up to 35 % at the 5 % level) (R too) | 1.49.2 | RV369 |
| `ICC`, `icc`, `kappa2` | missing ratings; perfect agreement | stopped at a worse solution | stopped at a worse solution, or NaN | 1.49.2 | RV363 |
| `poissonTest` | a ratio `r` other than 1 | formula or procedure | wrong expected counts (7.97 for 11.80) (R too) | 1.49.2 | RV352 |
| `mcreg` | bootstrap, integer data | lost digits, rounding | the interval could miss the estimate | 1.49.2 | RV350 |
| `mcreg` | Passing-Bablok, decimal data | lost digits, rounding | slope and interval changed with the unit | 1.49.2 | RV349 |
| `bootTTOST` | decimal data | lost digits, rounding | limits of 1e13 could occur | 1.49.2 | RV348 |
| `tTOST`, `tsumTOST` | Glass's delta, unequal standard deviations | formula or procedure | the interval did not hold the estimate (R too) | 1.49.2 | RV347 |
| `wilcoxTest`, `pairwiseWilcoxTest`, `wilcoxTOST`, `flignerTest`, `quadeTest`, `ansariTest` | decimal data (such as in steps of 0.1) | lost digits, rounding | ties were missed (p 0.0391 for 0.0313) (R too) | 1.49.2 | RV345 |
| `dunnettTest` | two-sided tests | formula or procedure | the p-value was twice the one-sided one, not the exact | 1.49.2 | RV264 |
| `tTOST`, `bootTTOST` | paired data | lost digits, rounding | the results changed with the unit | 1.49.2 | RV47 |
| `tTest`, `ksTest` | the name of an R function as `y` | argument or setting lost or mixed up | the text was taken as a sample | 1.49.2 | RV37 |
| `smoothRoc` | logistic and Cauchy fits | lost digits, rounding | the curve changed with the data's unit | 1.49.2 | RV35 |
| `ICC` | missing ratings | stopped at a worse solution | a variance component stuck at 0 | 1.49.2 | RV34 |
| `rocTest`, `covRoc`, `powerRocTest` | formula form with missing marker values | missing values, weight 0 | other subjects were paired | 1.49.2 | RV32 |
| `free1way` | permutation tests, one-sided or weighted | formula or procedure | wrong p-values | 1.49.2 | RV30 |
| `manyOneUTest` | groups of unequal size | formula or procedure | wrong sign or size of z | 1.49.2 | RV23 |
| `multiclassRoc` | `null` scores | missing values, weight 0 | used as 0 | 1.44.3 | TS13 |
| `free1way` | missing group, block or event | missing values, weight 0 | used as a level, or as censored | 1.44.3 | TS10 |
| `chisqTest`, `propTest`, `propTrendTest` | counts as strings (read from a file) | argument or setting lost or mixed up | concatenated as text: 328 for 1.456 | 1.44.3 | TS5 |
| `aov` | the form `aov(x, g)` | argument or setting lost or mixed up | residuals were in the order of the groups, not of the rows | 1.44.3 | TS1 |
| about 330 functions | `null` in numeric input | missing values, weight 0 | counted as 0 (`mean([1, null, 3])` was 4/3) | 1.44.1 | F7 |

### Regression

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `step`, `stepAIC` | no `scope` and no `direction` | argument or setting lost or mixed up | a dropped term could come back, and another model be chosen than in R | 1.52.1 | RV511 |
| `rlm` | a group of one row | stopped at a worse solution | stopped far from the solution without a warning (1.767 for 1.811) | 1.49.3 | RV456 |
| `multinomSummary` | counts given as weights | missing values, weight 0 | wrong pseudo-R² | 1.49.2 | RV445 |
| `clmm` | slopes or squares of a covariate far from 0 | lost digits, rounding | standard errors of NaN or about 1/50 | 1.49.2 | RV311 |
| `clmConfint` | scale models, covariates far from 0, small samples | stopped at a worse solution | wrong limits (2.61 for 5.95) | 1.49.2 | RV310 |
| `glmPredict` | fits with the offset as an array | argument or setting lost or mixed up | the offset of the new data was taken as 0 | 1.49.2 | RV305 |
| `nlsConfint` | profile intervals | lost digits, rounding | limits changed with the unit, or were too narrow | 1.49.2 | RV302 |
| `rqSummary` | `"rank"`, data with ties | lost digits, rounding | the limits changed with the order of the rows and the unit | 1.49.2 | RV300 |
| `rq`, `rqSummary`, `rqAnova`, `rqPredictInterval` | a calendar year, its square and products | stopped at a worse solution | could stop short of the minimum | 1.49.2 | RV299 |
| `mauchlyTest`, `aovEz` | 4 or more measurements | formula or procedure | the p-value of Mauchly's test was off by up to 1.7e-3 (R too) | 1.49.2 | RV297 |
| `vcovHC` | covariates far from 0 | lost digits, rounding | lost digits | 1.49.2 | RV296 |
| `aov` | `Error()` with a covariate such as a year | lost digits, rounding | the covariate was dropped: wrong F tests | 1.49.2 | RV292 |
| `glm` | exactly dependent columns (year, month, day and the date) | lost digits, rounding | coefficients of 1e10 and a wrong deviance (R too) | 1.49.2 | RV290 |
| `modelTables`, `proj` | fits without `Error()` | argument or setting lost or mixed up | means appeared under another group's name, by the order of the rows | 1.49.2 | RV246 |
| `cvGlmnet` | `"auc"` | formula or procedure | returned 1 − AUC | 1.49.2 | RV87 |
| `rq` | `"br"`, data with ties | stopped at a worse solution | stopped above the minimum | 1.49.2 | RV67 |
| `svyglm` | rows with missing values | missing values, weight 0 | dropped rows were counted: wrong standard errors | 1.49.2 | RV59 |
| `geeglm` | `"unstructured"` with `wave` | argument or setting lost or mixed up | `wave` was ignored | 1.49.2 | RV57 |
| functions with a formula | columns named `T` or `F` | argument or setting lost or mixed up | read as TRUE and FALSE | 1.49.2 | RV53 |
| `glmnetPredict` | fits with an offset | argument or setting lost or mixed up | the offset of the new data was taken as 0 | 1.49.2 | RV13 |
| `Anova` | `lm` with `offset()`, types II and III | argument or setting lost or mixed up | wrong sums of squares | 1.49.2 | RV6 |
| `drop1` | `lm` with `offset()` | argument or setting lost or mixed up | the deviances ignored the offset | 1.49.2 | RV5 |
| `step`, `stepAIC`, `add1` | `offset()` in the formula | argument or setting lost or mixed up | the offset was lost in the refits | 1.49.2 | RV4 |
| `dummyCoef` | contrasts such as `contr.sum` | argument or setting lost or mixed up | wrong values | 1.44.3 | RG9 |
| `loglm` | missing values in a factor | missing values, weight 0 | missing became a level: wrong degrees of freedom (6 for 7) | 1.44.3 | RG8 |
| `polr` | missing values in the `offset()` column | missing values, weight 0 | read as 0 | 1.44.3 | RG6 |
| `glm` | `intercept: false` | argument or setting lost or mixed up | ignored | 1.44.1 | M5 |
| `glm` | missing weights or offset with `scale()`, `poly()`, `ns()` | missing values, weight 0 | computed from fewer rows than `lm` | 1.44.1 | M1 |

### Mixed models

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `lsMeans` | a 0/1 dummy among the covariates | formula or procedure | the means, and with an interaction their differences, of a balanced dummy | 1.52.3 | RV542 |
| `clmm` | `link: "cauchit"` (about 9 % of random data sets) | stopped at a worse solution | a log-likelihood several units too high, estimates that depend on the order of the rows | 1.52.1 | RV501 |
| `lmer`, `glmer` | `subset` together with such a term | formula or procedure | coefficients on another basis than R's | 1.51.0 | RV492 |
| `coxme` | a random slope | lost digits, rounding | the fit changed with the covariate's unit and origin | 1.49.2 | RV336 |
| `glmer`, `lmerAnova` | rows of weight 0 | missing values, weight 0 | they entered sigma, BIC and the standard errors | 1.49.2 | RV333 |
| `lmerAnova` | a covariate with a large mean, types I and II | lost digits, rounding | another hypothesis was tested | 1.49.2 | RV330 |
| `confintLmer`, `confintGlmer` | singular fits; covariates far from 0 | stopped at a worse solution | intervals too narrow, or NaN | 1.49.2 | RV329 |
| `glmer` | a covariate far from 0 | lost digits, rounding | wrong standard errors, or no convergence | 1.49.2 | RV328 |
| `lmer` | a random slope on a covariate far from 0; small data | lost digits, rounding | wrong estimates, standard errors and degrees of freedom | 1.49.2 | RV326 |
| `simulateGlmer` | prior weights with Gamma or gaussian | argument or setting lost or mixed up | the weights were ignored | 1.49.2 | RV103 |
| `glmer` | a random slope | stopped at a worse solution | the estimates changed with the covariate's unit | 1.49.2 | RV100 |
| `lmerAnova` | a covariate with a large mean, type III | lost digits, rounding | wrong F | 1.49.2 | RV50 |
| `lmerAnova`, `clmAnova` | models without a marginal term (`y ~ x + f:x`), types II and III | formula or procedure | another F or chi-square | 1.44.3 | MX7 |
| `glmer`, `glmerPredict` | missing weights or offset with `scale()`, `poly()`, `ns()` | missing values, weight 0 | computed from fewer rows: other estimates | 1.44.3 | MX3 |
| `simulateLmer`, `simulateGlmer` | `useU: true` or `reForm: null` with `newparams` | formula or procedure | the random effects were added twice | 1.44.3 | MX1 |

### Estimated marginal means

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `contrast`, `pairs` | `simple`, `combine: true` and `adjust: "tukey"` | formula or procedure | p = 0.437 for 0.287 in one example | 1.51.0 | RV491 |
| `emmeans` | `weights: "cells"`, a combination without data, nothing averaged over | formula or procedure | the mean was NaN | 1.49.3 | RV462 |
| `emmeans` | a covariate far from 0 (such as a year) | lost digits, rounding | NaN, or errors of up to 25 % | 1.49.2 | RV322 |
| `emmeans` | Tukey's adjustment over several families (`by: null`) | formula or procedure | the size of one family was used | 1.49.2 | RV321 |
| `emmeans` | the `offset` option of `clm`, `clmm`, `polr` | argument or setting lost or mixed up | its sign was reversed, or it was ignored | 1.49.2 | RV320 |
| `emmeans` | rows of weight 0 and a covariate | missing values, weight 0 | they entered the covariate's mean (R too) | 1.49.2 | RV319 |
| `emmeans` | weighted `lmer`, `glmer`, `coxme` | argument or setting lost or mixed up | the weights did not enter the frequencies | 1.49.2 | RV318 |
| `emmeans`, `contrast` | a `log2` or `log10` response | formula or procedure | contrasts were back-transformed with exp | 1.49.2 | RV317 |
| `emmeans` | weighted `clm`, `clmm`, `polr`, `coxph` | argument or setting lost or mixed up | the weights were not used in the averages | 1.49.2 | RV64 |
| `contrast` | `ref` with `"trt.vs.ctrl1"` or `"trt.vs.ctrlk"` | argument or setting lost or mixed up | `ref` was ignored: the first or last level was the control | 1.45.1 | OR4 |
| `emtrends` | `regrid: "response"` with a variable such as `log(x)` | formula or procedure | the slope ignored the transformation | 1.44.1 | E14 |
| `emmConfint` | a misspelt `adjust` (such as `"Tukey"`) | argument or setting lost or mixed up | unadjusted intervals with a note that they were adjusted | 1.44.1 | E6 |
| `emtrends` | `regrid` other than `"response"` | argument or setting lost or mixed up | slopes on the link scale | 1.44.1 | E4 |
| `emmeans` | `glmer` with the offset as an array | argument or setting lost or mixed up | the offset was taken as 0 | 1.44.1 | E2 |
| `emmeans` | an order of `levels` given in the fit | argument or setting lost or mixed up | contrasts and rows in the wrong order | 1.44.1 | E1 |

### Survival

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `coxph`, `survreg`, `crr`, `clogit`, `survfitCoxph` | squares or products of such as a calendar year | lost digits, rounding | a column was dropped, or the standard errors were wrong | 1.49.2 | RV339 |
| `survreg`, `tobit` | the unit of a covariate | lost digits, rounding | scale, standard errors and log-likelihood could be wrong | 1.49.2 | RV337 |
| `coxph` | `tt()` with the robust variance | formula or procedure | the split rows were taken as independent (R too) | 1.49.2 | RV90 |
| `coxmeAnova` | missing values in a later term | missing values, weight 0 | models of different rows were compared: negative chi-square | 1.49.2 | RV85 |
| `coxmeAnova` | fits with `strata()` | argument or setting lost or mixed up | refitted without the strata | 1.49.2 | RV84 |
| `survregPredict` | robust or clustered fits | argument or setting lost or mixed up | the standard errors were not robust | 1.49.2 | RV76 |
| `concordance` | a missing status | missing values, weight 0 | counted as censored | 1.49.2 | RV71 |
| `coxme` | `offset()` in the formula | argument or setting lost or mixed up | ignored | 1.49.2 | RV12 |
| `survreg` | vector form with a `null` status | missing values, weight 0 | taken as censored | 1.44.1 | S3 |
| `coxph`, `survfitCoxph` | vector form with `null` times or covariates | missing values, weight 0 | read as 0 | 1.44.1 | S2 |
| `survdiff` | `null` times | missing values, weight 0 | counted as time 0 | 1.44.1 | S1 |

### Meta-analysis

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `predictRmaMv` | `struct` "HCS", "UN", ... and no levels given | argument or setting lost or mixed up | `NaN` prediction limits, and one row for all levels | 1.52.3 | RV549 |
| `metaSubgroup`, `metacont` | missing labels; groups of millions | missing values, weight 0 | missing became a subgroup; the SMD lost precision | 1.49.2 | RV388 |
| `trimfill` | `side` given | formula or procedure | the other side was filled | 1.49.2 | RV383 |
| `pWeightedChisq`, `rma` | many unequal weights | formula or procedure | probabilities too small (off by up to 1e-3 with few) | 1.49.2 | RV382 |
| `confintRmaMv`, `profileRmaMv` | profile limits of variance components | stopped at a worse solution | limits too near the estimate (0.651 for 2.694) | 1.49.2 | RV380 |
| `rmaMv`, `robustRma` | spatial structures, estimates with a trend | lost digits, rounding | coefficients and likelihood were rounding error | 1.49.2 | RV379 |
| `rmaMv` | `GEN`, `UN`, `HCS`, `HAR`, spatial structures | stopped at a worse solution | stopped short of the maximum (up to 6.5 in the log-likelihood) | 1.49.2 | RV377 |
| `predictRmaMv` | robust fits (CR2) | formula or procedure | the intercept's degrees of freedom for every prediction | 1.49.2 | RV376 |
| `predictRma`, `predictRmaMv`, `robustRma` | the cube of a calendar year | lost digits, rounding | standard errors off by 20 %, predictions by 8 % | 1.49.2 | RV375 |
| `rma`, `metagen` | ML and REML with two maxima, or effects in small units | stopped at a worse solution | could return the tau² of the lower maximum | 1.49.2 | RV374 |
| `predictRma` | a moderator with a large common value | lost digits, rounding | wrong standard errors | 1.49.2 | RV142 |
| `metagen`, `metaSubgroup`, `rma` | REML and ML, about 0.2 % of small data sets | stopped at a worse solution | a tau² that had not converged (p 5e-6 for 0.033) | 1.49.2 | RV141 |
| `confintRma` | EE and FE fits | argument or setting lost or mixed up | I² 0 and H² 1 were returned | 1.49.2 | RV139 |
| `vcalc`, `robustRma` | missing cluster labels | missing values, weight 0 | they became one cluster | 1.49.2 | RV134 |
| `metareg` | a fit with `levelMa` other than 95 % | argument or setting lost or mixed up | 95 % intervals were returned | 1.49.2 | RV133 |
| `metainf`, `metacum` | a `metapropGlmm` fit | formula or procedure | pooled by inverse variance, not by the GLMM | 1.49.2 | RV128 |
| `discomb`, `netcomb` | multi-arm studies | formula or procedure | wrong degrees of freedom and tau² | 1.49.2 | RV127 |
| `metaSubgroup` | `tauCommon` with options of the interval | argument or setting lost or mixed up | the random-effects interval was the classic 95 % one | 1.49.2 | RV125 |
| `metainf`, `metacum`, `trimfill` | proportions, rates, means, correlations | argument or setting lost or mixed up | the null value was lost: tests against 0 | 1.49.2 | RV124 |
| `regtest` | an `rma` fit with moderators | argument or setting lost or mixed up | the moderators were left out of the test | 1.44.3 | MT5 |
| `metaSubgroup` | `tauCommon: true` with an estimator other than REML | argument or setting lost or mixed up | the common tau² was the REML estimate | 1.44.3 | MT4 |
| `trimfill`, `metainf`, `metacum` | `levelMa` other than 95 % | argument or setting lost or mixed up | 95 % intervals were returned | 1.44.3 | MT3 |
| `rma`, `rmaMv`, `rmaGlmm`, `metareg` | a missing or infinite moderator value | missing values, weight 0 | the whole moderator was dropped | 1.44.3 | MT2 |
| `predictRma` | two or more moderators, `newmods` as a vector | formula or procedure | the intercept was added twice: wrong predictions | 1.44.3 | MT1 |

### Causal inference

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `simSlopes`, `johnsonNeyman` | rows of weight 0 | missing values, weight 0 | they entered the mean and the standard deviation | 1.49.2 | RV441 |
| `mediate` | contrasts given for the treatment | argument or setting lost or mixed up | the treatment's effect was in the units of the contrast | 1.49.2 | RV440 |
| `sobelTest`, `mediationMonteCarlo`, `moderatedMediation`, `simSlopes`, `johnsonNeyman` | another term that reads the mediator (`I(C - M)`, `offset()`) | formula or procedure | only M's coefficient was taken as the effect (0.739 for 0.951) | 1.49.2 | RV439 |
| `sobelTest`, `mediationMonteCarlo`, `moderatedMediation` | a treatment-mediator interaction or a curved term of the mediator | formula or procedure | the effect at one point was returned as the indirect effect | 1.49.2 | RV280 |
| `moderatedMediation` | rows of weight 0, default moderator values | missing values, weight 0 | the default values were computed from those rows too | 1.49.2 | RV255 |
| `simSlopes`, `johnsonNeyman` | an interaction among covariates | lost digits, rounding | the simple slopes changed with the covariate's origin | 1.49.2 | RV107 |
| `mediate` | `offset()` in the formula | argument or setting lost or mixed up | the offset was left out of the predictions: wrong effects | 1.49.2 | RV2 |
| `mediate` | terms computed from the treatment or the mediator (`I(M^2)`, `log(M)`, ...) | formula or procedure | the terms stayed at the observed values: wrong effects | 1.49.2 | RV1 |

### Multivariate

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `factanal` | promax rotation with regression scores | formula or procedure | the scores left out the factor correlations (R too) | 1.49.2 | RV408 |
| `ckmeans`, `classIntervals` | many equal decimals | lost digits, rounding | too many clusters (6 for 1) | 1.49.2 | RV407 |
| `naiveBayes` | matrix input with `naAction` | argument or setting lost or mixed up | `naAction` was ignored | 1.49.2 | RV404 |
| `naiveBayesPredict` | variables in large units, far values | extreme or degenerate data | an impossible class was chosen; changed with the unit (R too) | 1.49.2 | RV403 |
| `mjca` | `rowdist`, `rowinertia` | formula or procedure | not the rows' chi-square distances and inertias (R too) | 1.49.2 | RV123 |
| `kmeans` | data with `null` | missing values, weight 0 | clustered as 0 | 1.49.2 | RV119 |
| `caSummary` | `nd` below the full dimension | argument or setting lost or mixed up | wrong qlt and cor (1000 for 832) | 1.44.4 | HL2 |

### Time series

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `structTS`, `naKalman` | where the likelihood is nearly level | stopped at a worse solution | log-likelihood lower by up to 0.2 (R too) | 1.52.1 | RV498 |
| `ets` | some series with a trend | stopped at a worse solution | log-likelihood -17.068 for -16.813 (17 values, AAN) | 1.52.1 | RV495 |
| `ets`, `holt`, `hw`, `stlf` | a trend, cyclic series above all | stopped at a worse solution | log-likelihood -130.80 for -117.35, and another model chosen | 1.50.0 | RV487 |
| `ets`, `ses`, `holt` | series with missing values | missing values, weight 0 | intervals too narrow by the share missing (R too) | 1.49.2 | RV398 |
| `arima` | d + D of 2 or more | lost digits, rounding | standard errors and sigma² changed with the level | 1.49.2 | RV396 |
| `predictHoltWinters` | multiplicative fits | formula or procedure | intervals too narrow (R too) | 1.49.2 | RV394 |
| `forecastArima`, `autoArima` | differencing with regressors | formula or procedure | the intervals grew with the level of the series | 1.49.2 | RV392 |
| `arima` | regressors far from 0, such as dates | lost digits, rounding | standard errors 6 times too large, NaN, or 1/20 | 1.49.2 | RV390 |
| the forecast functions | `level` given as a share (0.95) | argument or setting lost or mixed up | 0.95 % intervals | 1.49.2 | RV113 |
| `autoArima` | `xreg` or `lambda` | formula or procedure | the differences were chosen from the raw series | 1.49.2 | RV112 |
| `rwf` | `lag` above 1 with drift | formula or procedure | the drift was missing from the forecasts | 1.49.2 | RV110 |
| `arima0` | forecasts of a differenced model | formula or procedure | the forecasts were of the differenced series | 1.49.2 | RV109 |

### Smoothing

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `loess` | values of x repeated often, `surface: "interpolate"` | formula or procedure | fitted values off by up to 23 % of the range of y in random data, usually far less | 1.50.0 | RV485 |
| `smoothSpline` | few distinct x, a curve through nearly all points | lost digits, rounding | df 8 chosen in place of 6.90 (8 points) | 1.50.0 | RV484 |
| `smoothSpline` | some numbers of distinct x (58, 64, 117, ...) | lost digits, rounding | the last knot was misplaced: df 11.21 for 10.55 | 1.49.3 | RV455 |
| `loess`, `predictLoess`, `anovaLoess` | weighted fits | argument or setting lost or mixed up | standard errors and F did not agree with the weights (R too) | 1.49.2 | RV413 |
| `loess` | nearly equal x; many rows at one x | lost digits, rounding | fits far off (127.85 for 33.1) (R too) | 1.49.2 | RV412 |

### Numerical methods

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `nlminb`, `optim` | a regression on covariates in different units, parameters starting at 0 | stopped at a worse solution | a point far from the minimum reported as converged | 1.49.2 | RV425 |
<!-- /reliability:wrong-ordinary -->

## Wrong results under special conditions only

These need extreme values (such as 1e200), very small or degenerate data, or a rare combination of options.

<!-- reliability:wrong-special -->
### Many areas

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `mean` | huge values that cancel beside tiny ones | lost digits, rounding | one last digit off | 1.49.2 | RV450 |
| `tTest` | `new Set([a, b]).forEach(tTest)` | argument or setting lost or mixed up | a sample was compared with itself | 1.49.2 | RV286 |

### Descriptive statistics

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `classIntervals` | a fence equal to the smallest or the largest value | formula or procedure | an infinite break | 1.52.3 | RV552 |

### Distributions

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `besselY`, `besselJ`, `besselI` | an order next to an integer, x below 1 | lost digits, rounding | off by up to 1.6e-3 | 1.49.2 | RV424 |
| `pweibull`, `pexp`, `pf`, `qf` | log probabilities; more than 1e28 degrees of freedom | extreme or degenerate data | −Infinity for an ordinary value (R too) | 1.49.2 | RV423 |
| `pmvt`, `qmvt`, `pbvnorm` | few degrees of freedom with far limits; a coordinate without limits | extreme or degenerate data | the tail probability was lost | 1.49.2 | RV422 |
| `rt`, `rf`, `rbeta` | noncentral with vectors of parameters | argument or setting lost or mixed up | NaN | 1.49.2 | RV212 |
| `qf` | very small df1 with large df2 | extreme or degenerate data | returned 1 | 1.49.2 | RV205 |
| `distSummary` | the kumar distribution | extreme or degenerate data | NaN or infinite moments | 1.49.2 | RV204 |
| `pf`, `qf` | df1 of 1e35 or more | extreme or degenerate data | wrong values | 1.49.2 | RV203 |
| `pmvnorm`, `pmvt` | very small probabilities | lost digits, rounding | rounding noise | 1.49.2 | RV202 |
| `emmeans` | Dunnett's adjustment, very small p-values | lost digits, rounding | wrong p-values | 1.49.2 | RV201 |
| `pbeta`, `pf` | noncentral, shapes near 1e15 | extreme or degenerate data | wrong probabilities | 1.49.2 | RV200 |
| `pmvt` | 1e16 degrees of freedom or more | extreme or degenerate data | wrong probabilities | 1.49.2 | RV198 |
| `pmvt` | few degrees of freedom | formula or procedure | wrong probabilities | 1.49.2 | RV197 |
| `qmvt` | quantiles beyond 2^60 | extreme or degenerate data | wrong quantiles | 1.49.2 | RV196 |
| `emmeans` | Dunnett's adjustment with large finite degrees of freedom | lost digits, rounding | wrong p-values and limits | 1.49.2 | RV194 |
| `pbirthday`, `qbirthday` | many classes | extreme or degenerate data | wrong probabilities and numbers | 1.49.2 | RV193 |
| `pmvt` | less than 1 degree of freedom | extreme or degenerate data | NaN or 0 | 1.49.2 | RV192 |
| `qmvnorm`, `qmvt` | small variances | extreme or degenerate data | wrong quantiles | 1.49.2 | RV191 |
| `dhyper` | in the binomial limit, x outside the support | extreme or degenerate data | a density near 1e-89 for 0 | 1.44.3 | GL10 |

### Tests, agreement, power

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `mauchlyTest` | one measurement the sum of two others | lost digits, rounding | p `NaN` for 0 | 1.52.3 | RV551 |
| `coords`, `ciThresholds` | weights such as 0.4, and tied thresholds | lost digits, rounding | one threshold for several | 1.52.2 | RV540 |
| `smoothRoc` | one observation far from the others (10000 among values near 2) | extreme or degenerate data | an area of 0.0009 for 0.24; now with a warning | 1.52.1 | RV500 |
| `corTest` | `continuity: true` with rho just below 0 | formula or procedure | p = 0.986 for 1 (7 pairs, rho = -0.009) | 1.51.0 | RV489 |
| `onewayTest`, `tTest`, `zTest`, `pairwiseTTest`, `TukeyHSD`, `cohensD`, `manova`, `prcomp` | values a billion times their spread (timestamps) | lost digits, rounding | statistics off by about 1e-6, as R's | 1.50.0 | RV486 |
| `ICC` | one rating per subject | extreme or degenerate data | an undetermined value was returned (an error now) | 1.49.2 | RV452 |
| `ICC` | barely enough ratings | lost digits, rounding | the 5th digit changed with the unit and the processor | 1.49.2 | RV451 |
| `smoothRoc` | Weibull, values far from 0 | lost digits, rounding | wrong curves | 1.49.2 | RV447 |
| `smoothRoc`, `varRoc` | data that do not determine the curve | extreme or degenerate data | rounding noise or NaN | 1.49.2 | RV372 |
| `powerRocTest` | `kappa` with two unpaired curves | argument or setting lost or mixed up | ignored | 1.49.2 | RV371 |
| `epiSss*`, `epiSsequ*` | an answer that is exactly an integer | lost digits, rounding | one subject too many | 1.49.2 | RV368 |
| `powerFree1wayTest` | a class of probability 0 | extreme or degenerate data | wrong power, or NaN | 1.49.2 | RV367 |
| `powerCT`, `ssizeCT`, `powerStratify`, `ssizeStratify` | risk ratios above 1, short time units | extreme or degenerate data | hazards above 1 | 1.49.2 | RV366 |
| `powerPropTest` | solving for a proportion | formula or procedure | a proportion above 1 (1.0226) | 1.49.2 | RV365 |
| `grubbsTest` | both ends equally far | lost digits, rounding | the end tested changed with the unit | 1.49.2 | RV364 |
| `pearsonTest`, `shapiroTest` | values equal to the mean; data far from 0 | lost digits, rounding | the result changed with the unit, or lost digits | 1.49.2 | RV362 |
| `dunnTest`, `chisqTest` | missing group labels | missing values, weight 0 | the chi-square counted them as a group | 1.49.2 | RV361 |
| `gamesHowellTest`, `emmeans`, `tTOST` | exactly 2 degrees of freedom | lost digits, rounding | p was NaN | 1.49.2 | RV360 |
| `free1wayConfint` | PI, AUC, OVL with `mu` | formula or procedure | the values changed with `mu` | 1.49.2 | RV359 |
| `free1way` | permutation tests with `mu` other than 0 | formula or procedure | a p-value that does not hold | 1.49.2 | RV358 |
| `wilcoxTest` | infinite values with ties | extreme or degenerate data | a finite limit where it is infinite | 1.49.2 | RV357 |
| `wilcoxTest`, `wilcoxTOST`, `ansariTest` | asymptotic intervals, small units | lost digits, rounding | the interval had no precision (R too) | 1.49.2 | RV356 |
| `ansariTest` | the confidence interval | lost digits, rounding | the estimate was at the end of the search, or NaN | 1.49.2 | RV355 |
| `shirleyWilliamsTest` | permutation, two-sided | formula or procedure | the p-value differed between x and −x (R too) | 1.49.2 | RV354 |
| `propTest` | two groups with `p` given | formula or procedure | the continuity correction was too large (R too) | 1.49.2 | RV353 |
| `tTest`, `tost`, `tTOST`, `logTOST`, `cohensD`, `leveneTest` | decimals whose differences are all equal | lost digits, rounding | t of 1e14 or more | 1.49.2 | RV351 |
| `flignerTest` | all absolute deviations equal | lost digits, rounding | a p-value from rounding | 1.49.2 | RV346 |
| `powerTTest`, `powerPropTest`, `powerAnovaTest` | such as significance levels below 2e-4 | lost digits, rounding | the solution did not have the power asked for (R too) | 1.49.2 | RV281 |
| `epiSssupb`, `epiSssupc` | a difference near the margin | formula or procedure | power too large (up to twice) | 1.49.2 | RV273 |
| `gsdesignNormal` | analyses at nearly the same time | lost digits, rounding | boundaries that miss the level | 1.49.2 | RV272 |
| `free1way` | `exact: true`, a statistic near 0 | lost digits, rounding | wrong p-value (0.8 for 1) | 1.49.2 | RV271 |
| `tTest`, `wilcoxTest` | group labels in the place of a sample | argument or setting lost or mixed up | NaN or another p-value | 1.49.2 | RV266 |
| `free1wayConfint` | data whose limit is infinite | lost digits, rounding | a finite limit from rounding | 1.49.2 | RV46 |
| `polychor` | cells of small probability | lost digits, rounding | wrong estimates and negative variances | 1.49.2 | RV44 |
| `polyserial` | maximum likelihood | stopped at a worse solution | could return the boundary | 1.49.2 | RV43 |
| `covRoc`, `powerRocTest` | two curves of opposite direction | formula or procedure | the covariance had the wrong sign | 1.49.2 | RV41 |
| `varRoc`, `covRoc` | `"obuchowski"`, unequal SDs, partial areas | formula or procedure | wrong variances | 1.49.2 | RV39 |
| `polyserial` | merged classes | formula or procedure | wrong chi-square | 1.49.2 | RV38 |
| `mcreg` | the jackknife | extreme or degenerate data | could return NaN | 1.49.2 | RV36 |
| `smoothRoc`, `timeROCCompare`, `powerRocTest` | discrete densities; the adjustment; kappa | formula or procedure | wrong results | 1.49.2 | RV33 |
| `mantelhaenTest` | the exact test on large tables | extreme or degenerate data | underflow | 1.49.2 | RV31 |
| `epiSss*`, `epiSsequ*`, `powerEpiInt`, `gsdesign` | such as a difference on the side of the null | formula or procedure | meaningless sample sizes | 1.49.2 | RV29 |
| `powerPaired2x2` | a null odds ratio other than 1 | formula or procedure | the direction was reversed | 1.49.2 | RV28 |
| `wpCorrelation` | `rho0` other than 0 with a negative `r` | formula or procedure | the sign was ignored | 1.49.2 | RV27 |
| `williamsTest` | fewer than 5 degrees of freedom | extreme or degenerate data | "not rejected" where no decision is possible | 1.49.2 | RV26 |
| `pageTest` | continuity correction with a one-sided alternative | formula or procedure | the direction was ignored | 1.49.2 | RV24 |
| `cumulRmaMh` | a missing value in `order` | missing values, weight 0 | wrong cumulative results | 1.49.0 | CO1 |
| `varRoc`, `powerRocTest` | `"obuchowski"` | formula or procedure | sample sizes too small | 1.44.7 | OB1 |
| `cronbachAlpha` | a constant item | extreme or degenerate data | it was not removed (0.689 for 0.919) | 1.44.3 | TS21 |
| `wpRmanova` | a power at or below the level | extreme or degenerate data | returned n = 2.008 | 1.44.3 | TS17 |
| `pwrAnovaTest`, `pwrF2Test` | an effect of 0 with power equal to the level | extreme or degenerate data | the end of the search was returned (such as n = 1e9) | 1.44.3 | TS16 |
| `timeROCCompare`, `timeROCAucDiff` | markers missing in different rows | missing values, weight 0 | values of different subjects were subtracted | 1.44.3 | TS14 |
| `rocTest`, `covRoc`, `powerRocTest` | markers missing in different rows | missing values, weight 0 | different subjects were paired | 1.44.3 | TS12 |
| `jonckheereTest` | repeated `levels` | argument or setting lost or mixed up | the order of the groups changed | 1.44.3 | TS8 |
| `regtest` | `"lm"`, a missing estimate | missing values, weight 0 | one degree of freedom too many, NaN | 1.44.1 | F2 |

### Regression

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `clm` | two maxima of the likelihood, by the order of the rows (about 1 in 1,000 small data sets) | stopped at a worse solution | the estimates of the lower maximum | 1.52.3 | RV550 |
| `glmConfint` | a group whose responses are all 0 or 1, or predictors that separate them nearly | stopped at a worse solution | `NaN`, or a limit of the wrong kind | 1.52.3 | RV543 |
| `clm` | `scale` (22 of 2,848 random data sets) | stopped at a worse solution | a lower log-likelihood, which changed with the origin of the covariate (R too) | 1.52.2 | RV532 |
| `geeglm` | one covariate value far from the others | extreme or degenerate data | means near e^200 without a warning | 1.52.2 | RV527 |
| `rlm` | `x3 = x2 - x1` with values near 1e5 or more | lost digits, rounding | meaningless coefficients, with a warning, for an error | 1.52.2 | RV523 |
| `glm` | `x3 = x2 - x1` with values near 1e5 (18 of 400 such data sets) | lost digits, rounding | coefficients of 1e9 for NaN, one degree of freedom too few | 1.52.2 | RV522 |
| `glmAnova` | a column computed from others with rounding (`x3 = x2 - x1`) | lost digits, rounding | 1 degree of freedom for 0 | 1.52.2 | RV521 |
| `glm` | fitted means of a group that go to 0 or 1, mostly with the cauchit link | stopped at a worse solution | a deviance of 73.47 for 1.8e-8 | 1.52.2 | RV520 |
| `multinom` | separated data with group-specific slopes or nearly collinear columns | lost digits, rounding | a deviance of 26.06 where the least is 26.29 (with the warning of separated data) | 1.52.2 | RV519 |
| `lmCooksDistance`, `lmRstandard`, `lmRstudent`, `lmInfluenceMeasures` | a leverage of 1 that rounding left at 1 - 4e-15 (1 in 2,000 random data sets) | lost digits, rounding | 5e-36 for NaN | 1.52.1 | RV518 |
| `geeglm` | a group that is a single cluster fitted exactly, or separated data | lost digits, rounding | NaN, or 1e8 for 1 to 10 | 1.52.1 | RV510 |
| `geeglm`, `geeQIC` | a product or a square of covariates far from 0 | lost digits, rounding | a CIC of 124, or negative, for 3.2 | 1.52.1 | RV507 |
| `rlm` | a product or a square of covariates far from 0 | lost digits, rounding | 2,147,864 for 3,033,587 | 1.52.1 | RV506 |
| `multinom` | `x` and `x^2` with a far outlier | stopped at a worse solution | deviance 104.45 for 103.02 | 1.52.1 | RV505 |
| `glm` | a column that is a combination of the others, and separated data | lost digits, rounding | coefficients of 1e10, or a deviance of 487.03 for 436.16 | 1.52.1 | RV503 |
| `clm`, `polr`, `clmm`, `glm` | the cauchit link, with an observation far from the others or a small table | stopped at a worse solution | log-likelihood -62.41 for -50.11 (`clm`), deviance 82.14 for 78.76 (`glm`) (R too) | 1.52.1 | RV502 |
| `clm`, `clmm` | one value far from the others (10002 typed for 2) | lost digits, rounding | NaN, or 0.17 of the right standard error | 1.52.1 | RV496 |
| `multinom` | a covariate with a far outlier, and its square | stopped at a worse solution | standard errors 7 to 10 % too small | 1.50.0 | RV483 |
| `mauchlyTest` | the differences are the same for every subject | lost digits, rounding | p was 0, NaN or 0.89, depending on the unit (R too) | 1.49.2 | RV454 |
| `cvGlmnet`, `glmnetPredict` | a probability of exactly 0.5 | argument or setting lost or mixed up | the second class was chosen | 1.49.2 | RV316 |
| `clm`, `clmm` | the square of a date | lost digits, rounding | the term was dropped without a warning | 1.49.2 | RV313 |
| `clm`, `polr`, `clmPredict` | covariates far from 0 with a scale model | lost digits, rounding | NaN standard errors, or short of the maximum | 1.49.2 | RV312 |
| `glmnet`, `cvGlmnet` | such as fits with an offset or weights | formula or procedure | wrong null deviance and standard errors | 1.49.2 | RV308 |
| `geeAnova` | jackknife standard errors | formula or procedure | another covariance for some rows (R too) | 1.49.2 | RV307 |
| `rlm` | `wtMethod: "inv"`, rows of weight 0 | missing values, weight 0 | standard errors too small (R too) | 1.49.2 | RV306 |
| `rqAnova` | a first column that is no intercept | formula or procedure | it was left out of the test | 1.49.2 | RV301 |
| `lmRstudent`, `lmInfluence` | data on a line but for one point | extreme or degenerate data | that point's residual was NaN | 1.49.2 | RV298 |
| `drop1`, `step`, `stepAIC` | models without an intercept | formula or procedure | compared with another model than the formula without the term (R too) | 1.49.2 | RV293 |
| `modelTables` | models without an intercept | formula or procedure | the grand mean was added twice | 1.49.2 | RV291 |
| `coeftest`, `coefci`, `emmeans`, `lmer`, `polr`, `clm`, `multinom` | a factor level and a variable of the same name (level 2 of g, variable g2) | argument or setting lost or mixed up | another coefficient was used | 1.49.2 | RV288 |
| `survregPredict` | `tobit`, responses near 1e±200 | extreme or degenerate data | standard errors of NaN or 0 | 1.49.2 | RV275 |
| `polrConfint` | covariates above 1e20 | extreme or degenerate data | NaN intervals | 1.49.2 | RV270 |
| `geeSummary` | z above 8 | lost digits, rounding | p-values of 0 or with few digits | 1.49.2 | RV269 |
| `dummyCoef` | `aov` with contrasts | argument or setting lost or mixed up | wrong values | 1.49.2 | RV247 |
| many functions | columns of different lengths | argument or setting lost or mixed up | a number was returned, not an error | 1.49.2 | RV243 |
| `coxphResiduals` | weighted deviance residuals | formula or procedure | wrong values, or NaN (R too) | 1.49.2 | RV165 |
| `rqSummary` | small responses or large covariates | extreme or degenerate data | wrong rank intervals | 1.49.2 | RV158 |
| `lmInfluence` | very small responses | extreme or degenerate data | wrong influence measures, or NaN | 1.49.2 | RV155 |
| `polrSummary`, `polrConfint` | covariates of 1e±200 | extreme or degenerate data | standard errors of 0 or Infinity | 1.49.2 | RV98 |
| `clmmPredict` | a logical group | argument or setting lost or mixed up | population predictions were returned | 1.49.2 | RV96 |
| `tobitSummary` | aliased columns | formula or procedure | wrong degrees of freedom of the Wald test | 1.49.2 | RV94 |
| `clmm` | a term with only a slope, `nAGQ` above 1 | formula or procedure | rows with x = 0 were left out of the likelihood | 1.49.2 | RV89 |
| `cvGlmnet` | `"auc"` with weights or unequal folds | argument or setting lost or mixed up | these were ignored | 1.49.2 | RV88 |
| `rlm` | one very large value | extreme or degenerate data | the test of convergence became too loose | 1.49.2 | RV68 |
| `geeQIC` | quasi families | formula or procedure | wrong quasi-likelihood | 1.49.2 | RV60 |
| `geeAnova` | fits with `levels` | argument or setting lost or mixed up | the levels were lost | 1.49.2 | RV58 |
| `step`, `drop1`, `add1` | extreme scales | extreme or degenerate data | wrong comparisons | 1.49.2 | RV56 |
| `seContrast` | such as weighted fits | argument or setting lost or mixed up | wrong standard errors | 1.49.2 | RV55 |
| `dummyCoef`, `modelTables` | fits with `levels` or without an intercept | argument or setting lost or mixed up | these were ignored | 1.49.2 | RV54 |
| `lm` | a response of extreme scale | extreme or degenerate data | a residual standard deviation of 0 or Infinity | 1.49.2 | RV52 |
| `simulateGlm` | gaussian, extreme scales | extreme or degenerate data | wrong residual spread | 1.49.2 | RV51 |
| `lda`, `ppr`, `loess` | `offset()` in the formula | argument or setting lost or mixed up | ignored (an error now) | 1.49.2 | RV22 |
| `modelTables` | fits with `offset()` | argument or setting lost or mixed up | wrong means | 1.49.2 | RV19 |
| `aov` | `Error()` with `offset()` | argument or setting lost or mixed up | the offset was ignored | 1.49.2 | RV16 |
| `polr` | a computed `offset()` | argument or setting lost or mixed up | ignored | 1.49.2 | RV9 |
| `geeglm` | a computed `offset()` | argument or setting lost or mixed up | ignored | 1.49.2 | RV8 |
| `btm` | a missing player | missing values, weight 0 | missing became a player | 1.44.3 | RG11 |
| `clmPredict` | `naAction: "exclude"` with rows of weight 0 | missing values, weight 0 | later predictions were shifted | 1.44.3 | RG10 |
| `glmnet`, `cvGlmnet` | missing limits or fold numbers | missing values, weight 0 | all coefficients were 0 | 1.44.3 | RG7 |
| `predict` | a matrix of new data for a model with `offset()` | argument or setting lost or mixed up | the offset was dropped | 1.44.1 | M3 |
| `predict`, `glmPredict` | unused columns in the new data | argument or setting lost or mixed up | valid predictions were NaN | 1.44.1 | M2 |
| `anova`, `aovSummary` | values near 1e12 with small differences (NIST SmLs07 to 09) | lost digits, rounding | sums of squares of 0, F NaN | 1.44.1 | F1 |

### Mixed models

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `lmerStep` | aliased columns, such as sites and their regions | formula or procedure | an F-test for a term that adds nothing, degrees of freedom by the order of the terms | 1.52.3 | RV544 |
| `clmm` | `link: "cauchit"` with `nAGQ` above 1 (5 of 92 random data sets with 3 points, 2 of 117 with 5) | stopped at a worse solution | a slope of 0.327 for 0.535, and standard errors far too small | 1.52.2 | RV539 |
| `clmm` | one random effect with a standard deviation near 0.003 | lost digits, rounding | 0.334 to 0.345, or NaN, for 0.341 (with a warning) (R too) | 1.52.2 | RV538 |
| `glmer` | a covariate with a mean of 1e5 and an outlying value | stopped at a worse solution | a deviance above the minimum | 1.52.2 | RV533 |
| `glmer` | a level with one outcome only | stopped at a worse solution | a log-likelihood lower by up to 3 (R too) | 1.52.2 | RV525 |
| `confintGlmer` | profile limits, separated data (binomial, poisson) | extreme or degenerate data | NaN, or a limit with 3 correct digits | 1.49.2 | RV453 |
| `simulateLmer` | weights of new data | argument or setting lost or mixed up | ignored | 1.49.2 | RV335 |
| `lmerContest`, `lmerAnova` | coefficients in very different units | lost digits, rounding | one degree of freedom too few (R too) | 1.49.2 | RV332 |
| `ranova`, `lmerStep` | `scale()`, `poly()` with missing values | missing values, weight 0 | models computed from different rows were compared | 1.49.2 | RV331 |
| `lmer` | a response the model fits exactly | extreme or degenerate data | a residual standard deviation of 1e-9 | 1.49.2 | RV327 |
| `confintLmer`, `confintGlmer` | a correlation of ±1 | stopped at a worse solution | intervals too narrow | 1.49.2 | RV104 |
| `glmer` | singular fits | stopped at a worse solution | a boundary fit where a better one is inside | 1.49.2 | RV101 |
| `lmer` | units of a covariate; a minimum on the boundary | stopped at a worse solution | could return a local minimum | 1.49.2 | RV99 |
| `simulateLmer`, `simulateGlmer` | columns of similar names in `reForm` | argument or setting lost or mixed up | other columns were chosen too | 1.44.3 | MX2 |

### Estimated marginal means

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `jointTests`, `emmTest` | a covariate near 1e8 and above (with empty cells: in thousands) | lost digits, rounding | a wrong F, or 1 degree of freedom for 4 | 1.52.3 | RV545 |
| `emmeans`, `contrast`, `pairs`, `emtrends`, `jointTests` | a covariate near 1e6 with a spread of 0.1 | lost digits, rounding | standard errors off by up to 0.4 % (R too) | 1.52.1 | RV512 |
| `emtrends` | a formula in `covReduce` | argument or setting lost or mixed up | 2.15 for 2.10 in one example | 1.51.0 | RV490 |
| `jointTests`, `emmeans` | options of the grid given with a grid (`at`, ...) | argument or setting lost or mixed up | they were ignored | 1.49.2 | RV324 |
| `emmeans` | a cell with only rows of weight 0 (`lmer`, `glmer`) | missing values, weight 0 | estimable means were NaN | 1.49.2 | RV323 |
| `emtrends` | higher degrees, or together with other terms | formula or procedure | wrong slopes | 1.49.2 | RV65 |
| `emmeans` | a `coxph` fit | formula or procedure | estimable cells reported as not estimable, or the reverse | 1.49.2 | RV63 |
| `emmeans` | rows of weight 0 | missing values, weight 0 | wrong judgement of estimability | 1.49.2 | RV62 |
| `emmeans` | `counterfactuals` with an offset | formula or procedure | the mean offset was used for every observation | 1.49.2 | RV14 |
| `emmeans` | `clm` whose scale formula is only an offset | argument or setting lost or mixed up | the offset was not divided by the scale | 1.49.2 | RV11 |
| `emmSummary` | a variable named as a column of the summary (`df`, `SE`, ...) | argument or setting lost or mixed up | the levels were replaced, such as by the degrees of freedom | 1.44.2 | FM10 |
| `emtrends` | `regrid: "response"` with degree 2 or more | formula or procedure | NaN | 1.44.1 | E5 |

### Survival

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `coxph` | a column that is a multiple of one left out | extreme or degenerate data | 0 with a small standard error for NaN | 1.52.2 | RV530 |
| `coxph`, `survfit`, `crr` | a covariate with one value within every risk set (0.2 and 0.3 by stratum) | extreme or degenerate data | 0 with a standard error near 1e9; curves with standard errors as large | 1.50.0 | RV481 |
| `coxphResiduals`, `coxZph` | a coefficient that goes to infinity (a group of one subject who dies first) | extreme or degenerate data | residuals and tests as if it were 0 | 1.49.3 | RV458 |
| `clogit` | `"exact"`, separated data with products of a year | lost digits, rounding | Wald tests of NaN or wrong | 1.49.2 | RV449 |
| `survfit` | the mean of a curve with the robust variance | formula or procedure | its standard error was not robust (R too) | 1.49.2 | RV342 |
| `tmerge` | `""` in a numeric column | missing values, weight 0 | read as 0 | 1.49.2 | RV341 |
| `survfitCoxph` | one row far from the others | extreme or degenerate data | NaN curves | 1.49.2 | RV340 |
| `survreg` | a stratum without events | stopped at a worse solution | a fit worse than the null model | 1.49.2 | RV338 |
| `survreg` | intervals (0, u] with gaussian etc. | argument or setting lost or mixed up | read as left-censored | 1.49.2 | RV162 |
| `coxphResiduals` | covariates near 1e±200 | extreme or degenerate data | wrong residuals | 1.49.2 | RV161 |
| `crr` | some data | stopped at a worse solution | could diverge | 1.49.2 | RV159 |
| `survfit` | robust variance, `ctype` 2 with `stype` 1 | formula or procedure | intervals too narrow (R too) | 1.49.2 | RV149 |
| `coxph` | `rsq` with `tt()` | formula or procedure | the number of split rows was used | 1.49.2 | RV91 |
| `coxph` | frailty with constant or collinear covariates | extreme or degenerate data | all coefficients were 0 | 1.49.2 | RV82 |
| `coxph` | a frailty variance of 0 | formula or procedure | standard errors and degrees of freedom too large | 1.49.2 | RV81 |
| `tmerge` | `cumevent` with records of value 0 | formula or procedure | wrong cumulative counts | 1.49.2 | RV80 |
| `tmerge` | character values in `tdc`, `event` | argument or setting lost or mixed up | NaN | 1.49.2 | RV79 |
| `survfit` | extreme weights | extreme or degenerate data | a standard error of the mean of 0 or Infinity | 1.49.2 | RV78 |
| `survreg` | responses of extreme size | extreme or degenerate data | standard errors of NaN or 0 | 1.49.2 | RV77 |
| `survfit` | `id` with weights that change within a subject | argument or setting lost or mixed up | only the first weight was used | 1.49.2 | RV75 |
| `concordance` | such as times equal up to rounding | lost digits, rounding | handled otherwise than in `coxph` | 1.49.2 | RV72 |
| `survfitCoxph` | `init` given | lost digits, rounding | wrong curves | 1.49.2 | RV70 |
| `clogit` | `"exact"`, covariates in very different units | lost digits, rounding | wrong coefficients, or NaN | 1.49.2 | RV69 |
| `coxph` | right censoring with `id` | argument or setting lost or mixed up | the variance was not robust | 1.46.0 | DU2 |
| `survfit`, `coxph`, `survreg`, `coxme` | a status of 0, 1 and 2 | argument or setting lost or mixed up | read with another coding than R's | 1.45.1 | EV6 |
| `rmst2` | a 1/2 status, default tau | argument or setting lost or mixed up | tau went beyond one group's follow-up (R too) | 1.45.1 | EV5 |
| `coxph` | vector form with `start` and a 1/2 status | argument or setting lost or mixed up | events and censoring were mixed up | 1.45.1 | EV1 |
| `survfit` | robust variance, more than 300 subjects | extreme or degenerate data | NaN variances | 1.44.1 | S13 |
| `survfitCoxph` | excluded rows with tied times | missing values, weight 0 | times were grouped wrongly | 1.44.1 | S6 |
| `survregPredict` | `naAction: "exclude"` | missing values, weight 0 | positions shifted by the excluded rows | 1.44.1 | S5 |
| `survreg` | a stratum whose rows were all excluded | missing values, weight 0 | a scale was given for a stratum without data | 1.44.1 | S4 |

### Meta-analysis

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `metaSubgroup` | equal effects in a subgroup with Hartung and Knapp's interval | lost digits, rounding | `NaN` or the value | 1.52.3 | RV548 |
| `metabias`, `regtest` | the same effect in every study, such as 5.3 | lost digits, rounding | p 0.003 where there is nothing to test | 1.52.3 | RV547 |
| `rmaMv` | estimates that are all 1000020000000000 | lost digits, rounding | a QE of 5.7 or 22.7 for 0 | 1.52.2 | RV536 |
| `rmaMv` | `AR`, `CS` and other structures with a correlation at its bound | stopped at a worse solution | log-likelihood -21.322 at 1 for -21.113 at 0.966 | 1.52.1 | RV514 |
| `rmaMv` | at most 40 estimates and an outlier | stopped at a worse solution | log-likelihood lower by up to 0.7; a standard error of 0.53 for 1.62 | 1.52.0 | RV493 |
| `rma` | variances that differ by about 1e6 or more | lost digits, rounding | the standard error of tau2 too small or NaN; with `"DL"` a wrong tau2 | 1.50.0 | RV482 |
| `robustRma` | a study alone in its level; very large variance components | lost digits, rounding | rounding error in the standard errors and degrees of freedom | 1.49.2 | RV444 |
| `rma`, `regtest` | no intercept and equal estimates; moderators far from 0 | extreme or degenerate data | QE was 0; lost digits (R too) | 1.49.2 | RV387 |
| `rmaGlmm` | tables that do not determine the coefficients | extreme or degenerate data | QE was rounding noise | 1.49.2 | RV384 |
| `rmaGlmm` | `CM.EL`, some tables | stopped at a worse solution | wrong estimates and standard errors | 1.49.2 | RV381 |
| `rmaMv` | `UN`, `GEN` with fixed or starting values | formula or procedure | correlations that form no correlation matrix | 1.49.2 | RV378 |
| `predictRma`, `predictRmaMv`, `metareg` | a model from which a constant or redundant column was removed | argument or setting lost or mixed up | the columns of `newmods` were mixed up | 1.49.2 | RV373 |
| `rma` | EE and FE with a variance of 0 | extreme or degenerate data | NaN | 1.49.2 | RV157 |
| `rmaMv` | `UN`, `HCS`, `HAR`, `DIAG` | stopped at a worse solution | could stop short of the maximum | 1.49.2 | RV152 |
| `regtest` | when the predictor is dropped | argument or setting lost or mixed up | a moderator's test was returned as the asymmetry test | 1.49.2 | RV143 |
| `decompDesign` | `":"` in a treatment's name | argument or setting lost or mixed up | −1 degrees of freedom | 1.49.2 | RV137 |
| `confintRmaMv` | data of very small scale | extreme or degenerate data | the upper limit equalled the estimate | 1.49.2 | RV136 |
| `rmaGlmm` | `CM.EL`, sparse tables | stopped at a worse solution | tau² of 1681 (about 6 is right) | 1.49.2 | RV135 |
| `trimfill` | `methodTauCi: "BJ"` | argument or setting lost or mixed up | "QP" was used | 1.49.2 | RV132 |
| `netmeta`, `discomb`, `netcomb` | multi-arm studies with missing or repeated comparisons | formula or procedure | wrong weights | 1.49.2 | RV126 |

### Causal inference

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `match` | decimal distances equal up to rounding | lost digits, rounding | not tied: the pairs changed with the unit | 1.49.2 | RV442 |
| `simSlopes`, `johnsonNeyman` | a character column whose name begins as the call's | argument or setting lost or mixed up | the interaction with `sqrt(Z)` etc. was fixed at 0 | 1.49.2 | RV274 |
| `moderatedMediation` | `monteCarlo` with a logical moderator or a logistic model | formula or procedure | wrong effects and intervals | 1.49.2 | RV106 |

### Multivariate

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `factanal` | a model with no degrees of freedom | stopped at a worse solution | a criterion of 0.1552 for 0.1451 (R too) | 1.52.1 | RV508 |
| `lda` | variables almost collinear within the groups | formula or procedure | another singular value (0.96 for 1.00) | 1.50.0 | RV480 |
| `lda` | a variable constant within groups up to rounding | lost digits, rounding | coefficients of 5e16 | 1.49.2 | RV410 |
| `mjca` | `"indicator"` with supplementary categories | formula or procedure | coordinates and correlations too small (R too) | 1.49.2 | RV409 |
| `classIntervals` | `"fixed"`, few distinct values | argument or setting lost or mixed up | `fixedBreaks` was dropped (R too) | 1.49.2 | RV406 |
| `manova` | `as.numeric(y)` with `null` or `""` | missing values, weight 0 | y was replaced by category numbers | 1.49.2 | RV405 |
| `classIntervals` | such as data with few values | extreme or degenerate data | NaN breaks | 1.49.2 | RV121 |
| `lda` | cross-validation with an unused class | argument or setting lost or mixed up | the columns of the posterior were mislabelled | 1.49.2 | RV120 |
| `lda` | `groupLevels` without an observed class | missing values, weight 0 | wrong covariance and discriminant functions | 1.45.1 | OR1 |

### Time series

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `arima` | `includeMean: false` and values far from 0 (20 of 365 such random series) | stopped at a worse solution | a log-likelihood lower by 1 or more (R too) | 1.52.2 | RV534 |
| `arima` | the first value of a regressor far from the others | stopped at a worse solution | log-likelihood -599.68 for -357.32, with a warning | 1.52.1 | RV513 |
| `ets` | multiplicative errors and an outlier far above its neighbours | stopped at a worse solution | log-likelihood lower by 0.25 or more in 45 of 252 random series | 1.51.0 | RV488 |
| `predictArima` | `method: "CSS"` with a fitted AR part that is not stationary | extreme or degenerate data | forecasts and standard errors NaN | 1.49.3 | RV466 |
| `terasvirtaTest`, `whiteTest` | `"F"`, about 20 values | formula or procedure | rejected 11 % at the 5 % level (R too) | 1.49.2 | RV402 |
| `accuracy`, `dmTest` | missing values; a constant loss difference | missing values, weight 0 | wrong ACF1; p of 1e-143 | 1.49.2 | RV401 |
| `arima` | CSS with missing values | missing values, weight 0 | usable differences were left out | 1.49.2 | RV397 |
| `thetaf` | seasonal series with values of 0 or less | extreme or degenerate data | limits crossed, or forecasts of 1e14 | 1.49.2 | RV395 |
| `autoArima` | exactly seasonal series | formula or procedure | the drift was the change per season | 1.49.2 | RV393 |
| `arima` | maximum likelihood with differencing | stopped at a worse solution | could end at a lower solution near a unit root | 1.49.2 | RV391 |
| `specPgram`, `cpgram`, `findfrequency`, `boxCoxLambda` | extreme or particular values | extreme or degenerate data | wrong results | 1.49.2 | RV118 |
| `bizdays`, `monthdays`, `easter` | two New York holidays, some periods | formula or procedure | wrong numbers of days | 1.49.2 | RV117 |
| `ets`, `forecastEts`, `forecastStlm` | `damped`; the bias adjustment | formula or procedure | wrong results | 1.49.2 | RV116 |
| `cvLm` | collinear or constant columns, large offsets | lost digits, rounding | wrong prediction errors | 1.49.2 | RV111 |
| `cpgram` | the end frequency for some lengths | formula or procedure | the last point was handled wrongly (R too) | 1.44.4 | GD2 |

### Smoothing

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `smoothSpline` | x values within about `tol` of each other | formula or procedure | one unique value more or less | 1.52.1 | RV504 |
| `ppr`, `lowess`, `supsmu` | predictors in very different units; a small `f` | lost digits, rounding | the fit changed with the data's unit or origin | 1.49.2 | RV415 |
| `loess`, `loessSmooth` | several predictors, a rare 0/1 variable | formula or procedure | the fit changed with the coding | 1.49.2 | RV414 |
| `loess` | x near 1e±80 | extreme or degenerate data | wrong fit | 1.49.2 | RV216 |
| `loess` | `"direct"`, extrapolation far from the data | extreme or degenerate data | wrong predictions | 1.49.2 | RV213 |
| `runmed` | Infinity together with NaN | extreme or degenerate data | NaN medians | 1.49.2 | RV211 |
| `tukeySmooth` | very small values | extreme or degenerate data | underflow | 1.49.2 | RV210 |
| `smoothSpline` | y near 1e±160 | extreme or degenerate data | wrong fit | 1.49.2 | RV209 |
| `loess` | a neighbourhood without observations | extreme or degenerate data | fitted values of 0 | 1.49.2 | RV208 |
| `predictLoess` | new data that lack a column | argument or setting lost or mixed up | returned 0 | 1.49.2 | RV207 |
| `loess` | `"symmetric"` | extreme or degenerate data | fitted values of 0 | 1.49.2 | RV206 |
| `ppr` | a fractional `optlevel` | argument or setting lost or mixed up | another level than R's was used | 1.45.0 | LB18 |
| `supsmu` | x near 1e300 | extreme or degenerate data | unit weights changed the answer | 1.44.4 | GD1 |
| `tukeySmooth` | three values | formula or procedure | the rule for the ends was not applied | 1.44.4 | HL5 |
| `loess` | a `span` too small to hold points | argument or setting lost or mixed up | a meaningless fit was returned | 1.44.3 | GL3 |

### Numerical methods

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `polyroot`, `splinefun` | distinct roots close together; `"monoH.FC"` | lost digits, rounding | merged into a multiple root (up to 6 % off); decreased between increasing data | 1.49.2 | RV426 |
| the quantile functions | where the slope is lost to rounding | lost digits, rounding | the starting point was returned | 1.49.2 | RV240 |
| `digamma`, `besselY` | just above a negative integer; small x | lost digits, rounding | wrong values | 1.49.2 | RV239 |
| `grad` | a derivative below 1e-20 | extreme or degenerate data | negative and of the wrong size | 1.49.2 | RV232 |
| `barylag` | large nodes with small values | extreme or degenerate data | returned 0 | 1.49.2 | RV231 |
| `splinefun` | the third derivative at NaN | extreme or degenerate data | wrong value | 1.49.2 | RV230 |
| `splinefun` | `"monoH.FC"`, monotone data | formula or procedure | overshot the data | 1.49.2 | RV229 |
| `optim` | CG | formula or procedure | `par` and `value` were of different points | 1.49.2 | RV228 |
| `optim` | BFGS or CG with a function that leaves its domain | stopped at a worse solution | a point outside the domain, with NaN | 1.49.2 | RV227 |
| `nlm` | an objective of size 1e±200 | stopped at a worse solution | stopped near the start | 1.49.2 | RV224 |
| `nlm` | parameters of very different curvature | stopped at a worse solution | stopped far from the minimum | 1.49.2 | RV223 |
| `nlminb` | a failed line search | stopped at a worse solution | a point that is no minimum reported as converged | 1.49.2 | RV220 |
| `nlminb` | an objective far below 1 | stopped at a worse solution | a point far from the minimum reported as converged | 1.49.2 | RV219 |
| `constrOptim` | few outer iterations | formula or procedure | `value` was not the function at the final point | 1.44.4 | HL1 |

### Linear algebra

| Function | When | Kind | What happened | Fixed in | Id |
|---|---|---|---|---|---|
| `minRootModulus` | a last coefficient of about 1e-12 of the others | lost digits, rounding | the smallest root off by up to 1e-4 | 1.50.0 | RV471 |
| `det`, `determinant`, `periodicSpline` | entries near 1e308 or of very uneven size | extreme or degenerate data | overflow or lost digits | 1.49.2 | RV427 |
| `kappa` | z beyond 2^±256 | extreme or degenerate data | off by a power of 2 | 1.49.2 | RV236 |
| `prcomp` | 0 or NaN in `scale` | extreme or degenerate data | the scaling was dropped | 1.49.2 | RV235 |
| `eigen`, `schur` | matrices of very uneven scale | extreme or degenerate data | wrong eigenvalues, or no convergence | 1.49.2 | RV234 |
| `polyroot` | ratios of coefficients beyond the range of doubles | extreme or degenerate data | wrong roots | 1.49.2 | RV233 |
<!-- /reliability:wrong-special -->
