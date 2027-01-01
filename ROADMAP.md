# Roadmap

English | [日本語](ROADMAP.ja.md)

## Goal

Cover the numerical core of R's `stats` package (and the related parts of `base`) in plain
TypeScript, with R's function names, defaults and numerical results: distributions, descriptive
statistics, hypothesis tests, linear models, special functions, numerical methods and the basics
of linear algebra; and beyond it the analyses of medical, biological and psychological research. R is the oracle:
every function is tested against R's output, and against high-precision reference values where R itself is
inaccurate (see [docs/accuracy.md](docs/accuracy.md)). From 1.35.1 a new function is also compared with R on covering arrays
of its options and input axes before the version that adds it is published ([CONTRIBUTING.md](CONTRIBUTING.md)).

The point is to fill a gap. JavaScript has libraries for distributions and special functions
(such as [stdlib-js](https://github.com/stdlib-js/stdlib), which is accurate and broad) and for
descriptive statistics, and R itself can run in the browser through WebAssembly (webR), at the
cost of a download of tens of megabytes. What is missing is a light library whose results can
be trusted to match R, from the distributions up to the models, including R's `set.seed()` random streams.

The priority is the analyses used in medical, biological and psychological research. Where R's
`stats` has no function for one of them, the reference is a widely used CRAN package (such as
`car`, `emmeans` or `survival`), installed in the oracle image from the same dated snapshot as
the other packages.

SciPy (`scipy.stats`, `scipy.special`, `scipy.linalg`) is a source of ported code and a guide
to what is useful, but not a target: functions that have no counterpart in R cannot be checked
against R and are not a priority.

## Status

1.52.3: faults found by the same comparison: `lsMeans` beside a 0/1 covariate, the limits of `glmConfint` on separated data,
`lmerStep` and `jointTests` with factors that go together, and `clm` with `scale`. `ppr` gives `beta` in R's unit. New:
`pairedPropDiffCI`.

1.52.2: faults found by the same comparison, most of them on separated data, where estimates are infinite (`glm`, `glmer`, `multinom`,
`polr`, `geeglm`, `coxph`, `coxZph`), lower maxima (`clm` with `scale`, `arima` beside a unit root, `clmm` with the cauchit link), and the
power for proportions with unequal groups (`epiSsequb`). New: `gamesHowellIntervals`.

1.52.1: faults only, found by comparing with R on random data day and night: lower maxima of the likelihood (`arima` with `xreg`,
`rmaMv`, the cauchit link of `clm`, `polr`, `clmm` and `glm`), standard errors on badly scaled data (`rlm`, `geeglm`, `clm`, `emmeans`),
fits that stopped with an error (`nls`, `glmNb`, `geeglm`, `structTS`), and the default direction of `step`.

1.52.0: the functions solved by a numerical search, measured against many starts and corrected where they stopped at a lower
maximum (`ets`, `arima`, `holtWinters`, `factanal`, `structTS`, `omega`, `nls`, `rmaMv`), and faster `glmnet`, `glmer`, `clmm`,
`smoothSpline`, `loess` and `fisherTest`.

1.51.1: the R code of a call for every public function (`/r-code`; 871 of 947 give code, the others a reason).

1.51.0: the R code of a call (`/r-code`: `glm`, the effect sizes of contingency tables, meta-analyses, estimated marginal means,
mixed models), and faults found by comparing with R (`ets`, `corTest`, `emmeans`, `lmer` and `glmer` with `subset`).

1.50.0: outcome models that take the estimated weights into account (`lmWeightit`, `glmWeightit`, `coxphWeightit`), `cluster` of
`survfit`, faster means, variances, tests, sorting and `lm` on long data, and faults found by comparing with R (`rq`, `ets`,
`smoothSpline`, `loess`, `coxph`, `rma` and others).

1.49.3: faults found by comparing 42 functions or sets of functions with R on random data (`rlm`, `smoothSpline`, `survreg`, `nls`,
`geeglm`, `coxZph` and others), and `timeROCCompare` with adjusted p-values about 1000 times faster (experiments/fuzz-nucbox-2026-12-25.ja.md).

1.49.2: faults only: about 450 found by an independent review of the whole library and by searches across all functions, and
wrong input that was accepted without a word now stops (experiments/fix1492/, experiments/review2/).

1.49.1: speed only, the same bits: means, centrings, fits and likelihoods that one call computed twice, and the sorts of long data
(experiments/dup1491-log.md; scripts/duplicate-work.mjs counts such work).

1.49.0: words and sources. The words of `format`'s output that named the wrong meaning of an English word, corrected in eight
languages (and in English itself); the texts of the forms in rStats-CS in eight languages on the same footing, with the
meanings of the ambiguous words (spec/rstats-cs/locales); the bibliography of the functions on the API pages
(docs/references); a missing key in `cumulRmaMh`'s `order` as metafor. experiments/usage-na, references, spec-locales, format-terms.

1.48.0: what 1.47.0 left open (briefs/w148/plan.ja.md): rStats Studio's requests (data frames in `cor`, `cov` and
`covWt`, network meta-analysis back-transformed, `grubbsTest`'s two-sided p); lme4's and lmerTest's options and
functions (`weights`, `offset`, `subset`, `control`, `start`, Kenward-Roger, `ranova`, `lsMeans`, `lmerStep`); the
residuals, exact ties and concordance of Cox models and the curves of stratified and counting-process fits; pROC's
`ci.se`, `ci.sp` and `ci.thresholds`; metafor's leave-one-out and cumulative analyses of rma.mh and rma.peto; R's other
random number generators and the recycling of the distribution functions' parameters; wilcox.test's exact intervals
with ties as R-devel; forecast 9.1.0. What the ledger of unsupported items still held was narrowed by the user's
decision, the rest closed as not supported. Differences D1555-D1593. experiments/w148-log.md.

1.47.0: the finished release for now (briefs/w147/completion-plan.ja.md): warnings in eight languages
(`translateWarning`, and the warning lists of `format`) and APA-style result sentences (`report`); the faults and
differences of numbers that the comparisons with R had left open; the UNRESOLVED differences of the randomized
comparisons, each fixed, recorded with its reason or narrowed; every option and option value of the comparisons' list
compared with R in a new area, `gaps`; the descriptions of rStats-CS complete. Differences D1495-D1554.
experiments/w147-log.md.

1.46.0: for applications (rStats Studio and rstats-ui 0.2.0). `levels` names the coding of binary and multi-level
inputs by their values ("dead"/"alive", the control group, the order of an ordinal response) in 64 functions;
`dataUsage` reports in every test, fit and result made from a fit what was counted, used and left out, by reason and
row; rStats-CS describes the role and the accepted scales of the data inputs and has a preflight rule (or the reason
why there is none) for each of its 2597 error conditions (752 verified by running the library); `format` lays out
glmSummary, forecasts, cuminc, meta's subgroups and trim-and-fill with study labels and back-transformed ratios, and
the labelled tables of manova, ca, kmeans and the scalings. Faults found on the way: EM1, DU1-DU3. Designs in
briefs/levels/, experiments/levels146-log.md.

1.45.1: a debugging release (no new functions): the event indicator of the survival functions' array forms is read as
R's `Surv()` reads it (0/1, 1/2, logical) through one shared reader, seven silent faults that the audit of fixed binary
codings found (EV1-EV7), six faults of category order (OR1-OR6: lda's groupLevels, numeric classes of naiveBayes,
glmnet, lda and loglm, contrast's ref), and empty missing cells in `format` of analysis-of-variance tables (PF1).
briefs/levels/audit.md, order-audit.md, experiments/levels-log.md.

1.45.0: rStats-CS, a language-neutral specification of every public function (spec/rstats-cs, in the repository only:
923 JSON contracts checked against the TypeScript declarations; labels, option applicability, value ranges and error
conditions drafted by an LLM and checked by running the library), and 19 faults that those checks found (crashes of
pretty and tabulate, unchecked choices and ranges; reliability/bugs.json SI1, LB1-LB18). A settings-UI package built on
it comes separately. experiments/cs145-log.md.

1.44.7: a debugging release (no new functions): Obuchowski's variance of a ROC curve is the paper's equation 4
again, as pROC (the A-B covariance term left out on purpose for conservative sample sizes; Choice 16 of 1.28.0
withdrawn after the report R005 and a reading of the paper). experiments/r005-obuchowski-paper.md.

1.44.6: a debugging release (no new functions): a number given by position as NaN (R's NA): every numeric positional
argument given NaN (12 optional, 293 calls of 122 functions); ma's order, powerFree1wayTest's n, kpssStatistic's lag and
kmeans' centers fixed. experiments/posnan1446-log.md.

1.44.5: a debugging release (no new functions): an option given as NaN is R's NA and an error, as a null one since
1.44.3 (65 pairs where NaN silently became the default, 3 where it failed inside; the contract audit's option-nan).
experiments/nan1445-log.md.

1.44.4: a debugging release (no new functions): the findings held over from 1.44.3 settled with designed R probes, the
special functions and the rest of the time series reviewed by GLM-5.3 Flash in smaller parts, and a null positional
argument now an error as a null option; cpgram leaves out only the Nyquist ordinate (D1472). experiments/review1444-log.md.

1.44.3: a debugging release (no new functions): independent reviews of the CSV readers, the mixed models, the regression
models, the meta-analysis and every hypothesis test, GLM-5.3 Flash's reviews of the remaining areas checked by Claude, and
the contract audit's option-null; about 150 faults fixed, and an option given as null is now R's NA and an error (a
distribution's parameter stays NaN). experiments/review1443-log.md.

1.44.2: a debugging release of the readable output (`format`, `print`, the locales; no new functions): the user's data
keeps its column names (not translated, not split into words), every property the doc examples show has a label in
the 8 languages, and the display faults found by a machine check, by Jev (a judging model) over the doc examples and
85 edge cases, and by two independent reviews are fixed (emmeans' pairwise list, contingency tables, tapply's arrays,
two parameters, matrices with names). wilcox.test's conditional interval keeps its level (R018 answered).

1.44.1: a debugging release, the first of the debugging stage that follows 1.44.0 (no new functions: the user,
2026-12-12): bugs that the comparisons with R did not catch, found by independent reviews (the model-fitting core, the
readers of data files, emmeans, survival analysis, the changes of the release), a contract audit of every public
function and NIST's reference datasets. A missing value given as `null` is a missing value in every function's numeric
input (about 330 functions counted it as 0). A new page, docs/reliability.md, gives the checks in numbers and lists
every bug found in a released version.

1.44.0: sample size and power, so that the sample-size menus of EZR and ReactiveStat are covered (EZR as a list of
what to cover, not of numbers to reproduce: the user, 2026-12-11): TrialSize's comparison trials (proportions, means,
exponential hazards with an accrual period, Cox models; equality, equivalence, non-inferiority and superiority) and
McNemar's test, WebPower's repeated-measures ANOVA and correlation, and the randomized phase II selection design;
compared with R on 5370 cases and on covering arrays (1962 cases, the area ssize); the analysis guide's chapter 15 with
a map from EZR's and ReactiveStat's menus. Also fixed: `pbeta` near b = 1.4 and 1.8 with a large a (up to 3e-9),
`format`'s translation of t.test's formula-form names (since 1.39.0), and the documents brought up to date (the guide
for JavaScript developers, the API reference's front page, accuracy, one term each in Japanese).

1.43.0: missing values: R's `na.action` ("omit", "exclude", "fail") on 24 fitting functions and the formula
forms of 13 tests, `naResid`, missing group labels dropped as R drops an NA of a factor, missing values in data frames,
new data and time series; comparisons with R on covering arrays of the placement of missing values (4664 cases);
the analysis guide's chapter 14. Left as candidates: R's acceptance of NAs at the ends of a series in `decompose`,
`thetaf` and `pp.test` (D1443), and `na.interp`'s interpolation with several missing values (D1444, unresolved).

1.42.1: a review of glm's iterations: where the halving of a step fails the fit is the previous iterate, no
halving after the rank of the step falls (separated data), a `maxit` between 0 and 1 runs one iteration; the negative
binomial family on covering arrays of glm's options; D1419 turned out to be R's rounding.

1.42.0: negative binomial regression (MASS's `glm.nb`, `negative.binomial`, `theta.ml`, `theta.md`,
`theta.mm`, `anova.negbin`): theta to the root of its score, every local maximum of its likelihood found, the Poisson
limit where the data show no overdispersion; the functions on a glm fit take the fits. Compared with R on references
and covering arrays; reports to MASS drafted (R071 to R074).

1.41.1: a survey of the functions that gave a NaN or a wrong number without an error near the ends of the range of
doubles (two real errors fixed: `coxme`'s times, `tobit`'s Log(scale) z), the edges of `format`'s numbers, `localeEn` and
`resolveText` for renderers of one's own, and the analysis guide's chapter 12 rewritten for readers who come from R.
1.41.0: the state a fit keeps for the functions that take it is a field of the result (plain data), for ports to other
languages. 1.40.2: edge checks (1.38.0's functions on every axis with R, the sizes at which R changes its method, the
invariance under scaling and translation) and the errors they found. 1.40.1: the hints for the programmer out of
`format`'s text. 1.40.0: `format`'s words in six more languages (`/locales`). 1.39.0: readable output of results
(`/format`: `format`, `print` and `toBlocks`, in English, Japanese or a language of one's own). 1.38.1: the inventory of
the code written before the clean room, and the demo's fallback to the previous release. 1.38.0: classification and
clustering (`silhouette`, `ckmeans`, `classIntervals`, `naiveBayes`).
1.37.1: `mean`, `variance`, `sd`, `cov` and `cor` 1.5 to 3.8 times faster on long vectors, with the same bits.
1.37.0: reading Stata files (`readDta`, the formats 104 to 121 of Stata 4 to 19) from Stata's own documentation, with Stata's
extended missing values and their labels, compared with haven on files that haven, foreign and the tests wrote and on
covering arrays; beyond haven, the formats 120 and 121, binary strLs, `%tC`'s leap seconds and the encodings of the old
formats. 1.36.0: reading data files, in a new entry point `/io`: SAS (`.sas7bdat`, `.xpt`), SPSS (`.sav`, `.zsav`, `.por`) and Excel
(`.xlsx`) as haven and readxl read them, and CSV and TSV as base R's `read.csv` family reads them, compared with R on
covering arrays; beyond R, Japanese text in UTF-8, Shift_JIS or EUC-JP found automatically, and broken CSV read as far as
it goes (`strict: true` for R's behaviour); the demo's Data files tab reads a file or the sample files. 1.35.1: comparisons with R of every exported function (805) on covering arrays of its options and input axes (about
120000 calls in fourteen areas), and the errors they found (some of which changed the results of ordinary calls; see the
CHANGELOG). 1.35.0: the parts of four areas that earlier versions left out by decision (estimated marginal means, mixed models,
metafor, and diagnostic accuracy, survival and power; 22 new functions and many new options). 1.34.1: comparisons with R on random inputs with combinations of options and on the data sets of R and its packages
(15311 calls in seven areas), and the errors they found. 1.34.0 (2026-12-03): a check of the whole repository (every function compared with R or a reference, also on degenerate
inputs; R's warnings in every result; a demo that runs any code). Before it, the ten items of the plan of 2026-11-24 (propensity scores to plot data, 1.12.0 to 1.21.0) and
the seven of the plan of 2026-11-29 (formulas in 1.22.0, estimated marginal means in 1.23.0 and 1.24.0, ordinal
models in 1.25.0, survival continued in 1.26.0, meta-analysis continued in 1.27.0, the rest of the tests in 1.28.0)
are done, and so are the five versions of the plan of 2026-12-01 (R's own statistics, small and much used, in 1.29.0;
smoothing in 1.30.0; optimisation and likelihood in 1.31.0; time series in 1.32.0; the rest in 1.33.0). The full
list of functions is in the [README](README.md#what-is-included), the R functions and their rStats.js names in
[docs/r-functions.md](docs/r-functions.md), and the known differences from R in
[docs/differences-from-r.md](docs/differences-from-r.md).

## Done

| Area | Contents |
|---|---|
| Special functions | `gamma`, `lgamma`, `beta`, `lbeta`, `choose`, `lchoose`, `factorial`, `lfactorial`, `digamma`, `trigamma`, `psigamma`, the Bessel functions, `erf`, `erfc`, `erfinv`, `erfcinv`, `gammainc`, `perm`, and R's C API `log1pmx`, `lgamma1p`, `log1mexp`, `log1pexp` |
| Distributions | d/p/q with `lowerTail` and `logP` for all 20 distributions in R's `stats` (with the studentized range), the non-central chi-squared, t, F and beta, extraDistr's inverse gamma, Kumaraswamy, Pareto, triangular, Laplace and arcsine, `distSummary`; the multivariate normal and t (mvtnorm's `pmvnorm`, `pmvt`, `qmvnorm`, `qmvt`, deterministic; 1.23.0); the two-sample Smirnov distribution (`psmirnov`, `qsmirnov`, `rsmirnov`), `pbirthday`, `qbirthday`, `rWishart` (1.29.0) |
| Random numbers | R's Mersenne-Twister with `set.seed()`-compatible streams, `RNGkind` (L'Ecuyer-CMRG with `parallel`'s streams, `sample.kind = "Rounding"`), 26 `r*` functions, `sample`, `r2dtable`, `mvrnorm` |
| Descriptive statistics and data | R's summaries (`quantile` with nine types, `rank`, `cov`/`cor`, `table`, `cut`, `hist`, `ecdf`, `scale`, `density`, `lowess`, ...), e1071's and DescTools' (`skewness`, `kurtosis`, `geometricMean`, ...); data frames (`completeCases`, `subset`, `merge`, `aggregate`, `pivotLonger`, `pivotWider`, `fromRows`, ...); control charts (qcc: Shewhart charts, cusum, ewma, OC curves, process capability, T2; 1.18.0); contingency tables (`xtabs`, `ftable`, `addmargins`, `prop.table`, `margin.table`; 1.29.0); `medpolish` (1.33.0) |
| Hypothesis tests | R's `htest` functions (t, chi-squared, Fisher, Wilcoxon, correlation, binomial, Poisson, proportions, McNemar, variance, Bartlett, Kruskal-Wallis, Friedman, Quade, Fligner, Mood, Welch's ANOVA, Shapiro-Wilk, Mantel-Haenszel, Ansari, Kolmogorov-Smirnov, the `pairwise*` tests, `p.adjust`) with formula interfaces; Brunner-Munzel, Levene, Jonckheere, Cochran's Q, nortest, TOSTER's equivalence tests (t, and log, Wilcoxon and the bootstrap t from 1.35.0), Tamhane's T2, Page, Grubbs; contingency tables and proportions (DescTools' and exact2x2's intervals and tests, Boschloo, G-test, Stuart-Maxwell, ...); R 4.6's `free1way.test` with `rfree1way` and `power.free1way.test` (1.33.0) |
| Multiple comparisons | PMCMRplus (Steel-Dwass, Dunn, Steel, Dunnett, Games-Howell, Tukey; Conover's and Nemenyi's tests after Kruskal-Wallis and Friedman, Williams's and Shirley-Williams's trend tests, Scheffé, 1.28.0), DescTools's ScheffeTest (1.28.0), `dunnTest`, multcomp's Dunnett (exact), `TukeyHSD` |
| Effect sizes, power and sample size | effectsize (Cohen's d, Hedges' g, eta, omega and epsilon squared with exact limits), `power.*.test`, pwr; epiR's trial designs and simple estimation (1.35.0), exact2x2's `powerPaired2x2` with a sample-size search (1.35.0), powerSurvEpi (the pilot-data, interaction and stratified forms in 1.35.0), clinfun's `ph2simon`, `ph2single` and group sequential designs (1.35.0); TrialSize's comparison trials and McNemar's test, WebPower's `wp.rmanova` and `wp.correlation`, the randomized phase II selection design (1.44.0) |
| Model formulas | R's calls in every formula entry point (`log()`, `poly()`, `ns()`, `bs()`, `scale()`, `factor()`, `offset()`, transformed responses, `.`) with safe prediction on new data; `Surv()`, `strata()` and `cluster()` in coxph, survfit, survreg and coxZph (1.22.0; [docs/formulas.md](docs/formulas.md)) |
| Linear models and analysis of variance | `lm`, `glm` (every family and link) with their summaries, residuals, influence measures, predictions, profile `confint` and `anova`; `aov` with `Error()` strata, car's `Anova` (types II and III), afex's `aov_ez`, `mauchly.test`; sandwich's `vcovHC`, `vcovCL` and lmtest's `coeftest`; `step`, `stepAIC`, `drop1`, `add1` (1.15.0); survey's `svyglm`; the influence diagnostics (`influence.measures`, `dfbeta`, `dfbetas`, `dffits`, `covratio`, `lm.influence`; 1.29.0); `model.tables`, `se.contrast` (also with `Error()` strata), `proj`, `replications`, `alias`, `dummy.coef` (1.33.0) |
| Estimated marginal means | emmeans' `emmeans`, `ref_grid`, `contrast` (twelve methods, interaction and simple contrasts), `pairs`, `emtrends`, `joint_tests`, `regrid` and the summaries with all the adjustments (tukey, scheffe, sidak, bonferroni, dunnettx, mvt, p.adjust's) for lm, aov, glm, manova, lmer and glmer; the response scale (probabilities, rates, odds ratios); pbkrtest's Kenward-Roger df and adjusted covariance (`kenwardRoger`) (1.23.0, `/emmeans`); equivalence, non-inferiority and non-superiority tests (`delta`), nested factors (`nesting`) and `exclude`/`include` (1.24.0); clm, clmm and polr fits with the ordinal modes (1.25.0); coxph and coxme fits (1.26.0); bias-adjusted back-transformations, two-sided specs, `mult.levs`, counterfactuals, the "(confounded)" rows of joint tests and the comparison arrows (1.35.0) |
| Mixed models | lme4's `lmer` and `glmer` (Laplace and adaptive Gauss-Hermite) with their summaries, predictions, profile and Wald `confint` and `simulate` (from 1.35.0 also the profiles of `nAGQ > 1` fits, the parametric bootstrap, `bootMer`, and `newdata` and `newparams` in `simulate`); lmerTest's Satterthwaite tests and Type I/II/III `anova`; ordinal's `clmm` (1.25.0); coxme's `coxme` (1.26.0) (`/mixed`) |
| Regression | MASS's `polr`, `rlm`, `stepAIC`, `nls` with self-starting models, quantreg's `rq`, geepack's `geeglm`, glmnet, nnet's `multinom` (1.14.0), AER's `tobit`, `betareg`, `loglin` and `loglm` (1.17.0), BradleyTerry2's `BTm` and qvcalc (1.18.0), MASS's `glm.nb`, `negative.binomial`, `theta.ml`, `theta.md`, `theta.mm` and `anova.negbin` (1.42.0), ordinal's `clm` with nominal and scale effects, `nominal_test` and `scale_test` (1.25.0); `stats4::mle` with its profile and intervals, the self-starting models of `nls` with `getInitial` (1.31.0); Tukey's `line` (1.33.0) (`/regression`) |
| Survival analysis | `survdiff`, `survfit` (also weighted, robust and counting-process data), `coxph` (strata, cluster, robust variance; the score and dfbeta residuals in 1.35.0), `coxZph`, `survreg`, `clogit` (1.12.0), cmprsk's `cuminc` and `crr` (with `cengroup` from 1.35.0), survRM2's `rmst2`; time-dependent ROC (timeROC, survivalROC; 1.19.0; survivalROC's nearest-neighbour estimator in 1.35.0); `survfit`'s `scale` (1.35.0); frailty terms (gamma and gaussian), `tt()` terms, strata interactions, `survSplit`, `tmerge` (1.26.0) |
| Diagnostic accuracy and agreement | pROC (`roc`, `auc`, `ci.auc`, `roc.test`, `coords`; partial-AUC intervals and tests, the specificity and sensitivity tests, `var`, `cov`, `power.roc.test`, 1.28.0; Venkatraman's tests, smoothed and multiclass curves and `ci.coords`, 1.35.0), epiR's `epi.tests` (Youden's index and the number needed to diagnose in 1.35.0), Bland-Altman (regression-based and repeated-measures limits in 1.35.0), mcr's method comparison regression (all its methods from 1.35.0); irr's kappas, ICC and Kendall's W (1.28.0), psych's ICC (with missing ratings from 1.35.0), alpha, omega, `polychor`, `polyserial`, `factanal` |
| Meta-analysis | metafor's `escalc`, `rma` (fourteen estimators, with PMM, GENQ and GENQM and user weights from 1.35.0, meta-regression), `confintRma`, `predictRma`, `regtest`; meta's `metagen` to `trimfill`; netmeta (1.20.0); metafor's `rma.mh`, `rma.peto`, `rma.glmm`, `rma.mv` (with profile, confint, predict, robust, vcalc), `ranktest`, `emmprep` (1.27.0); rma.mv's known correlation matrices and its CAR, spatial and GEN structures, robust's CR2, vcalc's `time2` and `rvars`, rma.glmm's RR, RD, PLN and PR (1.35.0) |
| Mediation and moderation | mediation's `mediate`, interactions' simple slopes and Johnson-Neyman, Sobel, Monte Carlo and moderated mediation (1.16.0) |
| Causal inference | Matching's `Match`, cobalt's balance tables, tableone's SMD (1.12.0); WeightIt's `weightit` with trimming and summaries (1.13.0) (`/causal`) |
| Multivariate analysis | `manova`, `lda`, `cancor`, `dist`, `hclust`, `kmeans`, `cmdscale`, ca's `ca` and `mjca`, `sammon`, `isoMDS`; `mahalanobis`, `cov.wt`, `cov2cor`, `princomp`, `varimax`, `promax` (1.29.0) (`/multivariate`) |
| Time series | `acf`, `pacf`, `ccf`, `arima`, `ar`, `HoltWinters`, `stl`, `decompose`; forecast's `Arima`, `auto.arima`, `ets` and helpers; tseries' tests (1.20.0); spectra (`fft`, `spec.pgram`, `spec.taper`, `spectrum`, `cpgram`, `kernel`, `kernapply`), the ARMA tools (`ARMAacf`, `ARMAtoMA`, `acf2AR`, `arima.sim`) and state-space models (`StructTS`, the Kalman functions, `tsSmooth`) (1.32.0) (`/timeseries`) |
| Smoothing | `loess`, `smooth.spline`, `supsmu`, `ksmooth`, `runmed`, `smooth`, `isoreg` (1.30.0); the splines package (`bs`, `ns`, `splineDesign`, `interpSpline`, `periodicSpline`, `backSpline`, ...) and `ppr` (1.33.0) (`/smoothing`) |
| Plot data | the values R's plots draw, as rows for any plotting library: survival and ROC curves, forest, funnel and network plots, Q-Q plots, densities, box plots, plot.lm's diagnostics, forecasts, dendrograms, biplots (1.21.0), emmip and the marginal means (1.23.0), the probabilities of ordinal models (1.25.0), survival tables and Cox forest plots (1.26.0), L'Abbé and Baujat plots and the forests of metafor's other fits (1.27.0), Bland-Altman plots and control charts (1.28.0), the comparison arrows of the marginal means (1.35.0) (`/plot`) |
| Linear algebra and numerical methods | R's matrix functions (`qr` with R's pivoting, `chol`, `solve`, `svd`, `eigen`, `lu`, `prcomp`, `ginv`, `schur`, `expm`); `integrate`, `optimize`, `optim` (six methods, R's iterations), `uniroot`, splines, `ode`, numDeriv; `nlm`, `nlminb`, `constrOptim`, `polyroot` (1.31.0) |
| jStat | every jStat function has a replacement ([docs/migrating-from-jstat.md](docs/migrating-from-jstat.md)) |

## Next

Not decided yet. Each version's scope is settled with the user before it starts (the functions, the options, the
Choices).

The plans done so far: the plan of 2026-11-24 (propensity scores to plot data, 1.12.0 to 1.21.0); the plan of
2026-11-29 (formulas, estimated marginal means, ordinal models, survival, meta-analysis and the rest of the tests,
1.22.0 to 1.28.0, with chapters 1 to 6 of the [analysis guide](docs/guide/README.md)); the plan of 2026-12-01, R's own
statistics (the packages stats, splines and stats4 of base R) that rStats.js did not have yet, in five versions (small
and much used in 1.29.0, smoothing in 1.30.0, optimisation and likelihood in 1.31.0, time series in 1.32.0, the rest in
1.33.0, with chapters 7 to 11). Of the 457 functions of `stats`, those not in [docs/r-functions.md](docs/r-functions.md)
are mostly there under other names (`lmSummary` for `summary.lm`), terms of formulas (`poly`, `ns`, `bs`) or R's
machinery (generics, `model.frame`).

Candidates, in this order (the user, 2026-12-05; data files moved first on 2026-12-07; their first version is 1.36.0,
the second, Stata `.dta`, 1.37.0): first **reading data files**,
as R's haven, foreign and readxl read them: the file's bytes (an ArrayBuffer, so that it works in browsers) to a data
frame with the value and variable labels, in a new entry point (`/io` or similar) so that the other areas do not grow.
Its readers are written in rDataIO.js, the same author's working repository (private;
MIT; its clean-room records come with the code; ReadStat, MIT, ported with its notices), and are brought in without that
repository's history. In two versions (the user, 2026-12-07: CSV and TSV moved into the first): first the six formats it
already reads (SAS `.sas7bdat`, SAS transport `.xpt` V5 and V8, SPSS `.sav`, `.zsav` and `.por`, Excel `.xlsx`), turned
into rStats.js's data frames and compared with haven and readxl on covering arrays of files that they write (and on
published files), Japanese text in UTF-8 and Shift_JIS (found automatically where a file does not declare it; beyond
R), and CSV and TSV as base R's `read.csv`, `read.csv2`, `read.delim` and `read.table` read them (`type.convert`;
written anew from RFC 4180, R's documentation and experiments; the options that change the result, compared on
covering arrays; the same Japanese handling with a byte-order mark); then Stata `.dta` 104 to 121 (1.37.0). Decided for the first version (1.36.0, entry point `/io`; the
user, 2026-12-07): haven's and readxl's names (`readSas`, `readXpt` (V5 or V8 detected), `readSav` (`.sav` and `.zsav`),
`readPor`, `readXlsx`, `asFactor`); value labels as haven has them, the numeric codes with the labels kept beside them
(`asFactor` turns a column into strings with its levels); dates and times as R's internal numbers (Date: days since
1970-01-01; POSIXct: seconds, UTC; strings on request); every reader synchronous (an inflate written anew from RFC 1951,
not the browser's DecompressionStream); the options of haven and readxl that change the result, all compared on covering
arrays; no writers, and no low-level parts (decompression, floating-point conversion, ...) exported. Decided for the second
version (1.37.0, Stata `.dta`; the user, 2026-12-08): `readDta` with haven's `read_dta` options, the formats 104 to
121: 113 to 121 written from Stata's own programmer documentation (its online help `dta`, `dta_113` to `dta_121`), 104
to 112, which Stata no longer documents, ported from ReadStat (MIT, with its notice); those that haven and foreign
write compared with R directly, the others written by the tests and read by haven, and 120 and 121 (Stata 18's alias
variables, which R does not read; beyond R) checked against Stata's documentation only; 102 and 103 (no documentation,
no reader to compare with) stop with an error that says so; the extended missing
values `.a` to `.z` null in the data with their letters kept beside it, so that `asFactor` gives their value labels as
haven's `as_factor` does; `%td` as dates and `%tc` and `%tC` as date-times, the weekly to yearly formats left as numbers
as haven leaves them; files before format 118 (which do not declare their encoding) read with the automatic choice of
1.36.0 (UTF-8, Shift_JIS, EUC-JP or windows-1252, with a warning), and as haven reads them with
`encoding: "windows-1252"`, as in `readSav` and `readSas`. Then (the user, 2026-12-08) **1.37.1: the speed of the
descriptive statistics on long vectors**: `mean`, `variance`, `sd`, `cov` and `cor` (and what shares their summation)
took 30 to 80 times as long as the other JavaScript libraries on a million values (an article's measurement of
2026-12-08), because of their double-double sums; made faster without changing a single bit of their results (every
test, and old against new on random inputs). Then (1.38.0)
**classification and clustering**, to cover what [simple-statistics](https://simple-statistics.github.io/) has beyond
rStats.js's `kmeans`, `hclust`, `cutree` and `lda`: silhouette widths (`cluster::silhouette`), class breaks
(`classInt::classIntervals`: Fisher-Jenks, Jenks, equal intervals), a naive Bayes classifier with its predictions
(`e1071::naiveBayes`, `predict`: Gaussian for numbers, counts with Laplace smoothing for categories) and optimal
one-dimensional k-means (`Ckmeans.1d.dp`, added to the reference image and called as a black box: the user,
2026-12-08). About 6 to 8 functions, one version; `classIntervals` with all of R's styles (the user, 2026-12-08: the
scope as proposed). Done in 1.38.0: `silhouette`, `ckmeans`, `classIntervals` (all 14 styles; the random ones leave
R's random stream where R leaves it), `naiveBayes` and `naiveBayesPredict`. simple-statistics' perceptron
is left out (see Out of scope). Then (1.39.0) **readable output of results** in a new entry point `/format` (the user,
2026-12-08: as easy as R's `print` without copying its exact layout, in several languages): `format`, `print` and
`toBlocks` for any result, tests and fitted models laid out much as R prints them and everything else field by field,
in English and Japanese (`localeJa`) or a locale of one's own. Done in 1.39.0. Then (1.40.0, the user, 2026-12-09) six more languages for it in `/locales`: Chinese
(Simplified), Korean, Spanish, German, French and Portuguese (Brazil), machine-translated and checked against jamovi's
translations. Done in 1.40.0; then 1.40.1, 1.40.2, 1.41.0 and 1.41.1 (see Status). Then (1.42.0, the user, 2026-12-10) count
regression: MASS's `glm.nb` and its family, without lme4's `glmer.nb`. Done in 1.42.0. The candidates of the plan of
2026-12-04 left: correlated errors and repeated measures (nlme's `gls` and `lme`), the bootstrap (boot's `boot` and
`boot.ci`) and generalised additive models (mgcv's `gam`), their order among themselves not decided. Smaller
candidates found in 1.42.0: car's `Anova` for glm fits (rStats.js's `Anova` takes lm fits only), survey's `svyglm`
with the negative binomial family (D1418) (glm's halving that seemed to report convergence short of the minimum,
D1419, turned out to be R's rounding in 1.42.1).
Then (1.44.0, the user, 2026-12-11) **sample size and power** to cover EZR's and ReactiveStat's menus: TrialSize,
WebPower and the selection design. Done in 1.44.0. G*Power's whole range, ReactiveStat's next aim, is a candidate for a
later version.

## Left out by decision

Each version's behaviour document (`oracle/*-behaviour.md`, "Choices" or "rStats.js's choices") records what was left
out and why. The main ones:

1.35.0 added most of what the earlier versions left out here (the estimated marginal means are complete); what remains:

- **Negative binomial** (1.42.0): MASS's `rnegbin` and the `simulate` of a fit (rStats.js's `rnbinom` draws R's
  stream), lme4's `glmer.nb`; the `epsilon` of glm.nb's control (theta and the coefficients go to the maximum).
- **Mixed models**: the profile of the dispersion (the `.sigma` row of Gamma, inverse Gaussian and gaussian glmer
  fits: lme4's Laplace criterion holds the dispersion at 1, so a criterion for its profile has to be decided first);
  the comparison of inverse Gaussian simulation with R (statmod, which lme4 uses, is not in the reference image);
  bootMer's semiparametric type (experimental in lme4).
- **Meta-analysis** (metafor): rma.mv's `cvvc` and great-circle distances (`dist = "gcd"`: the sp package that metafor
  uses is not in the reference image); `confintRma`'s type "HT"; a comparison of robust's CR2 with the clubSandwich
  package (not in the reference image: rStats.js computes CR2 from the paper).
- **Sample size**: epiR's other families (`epi.sscompb`/`epi.sscompc`, whose outputs disagree with their help, and the
  cohort, case-control, cross-sectional, cluster, stratified, diagnostic and surveillance families), powerSurvEpi's
  `powerEpiCont`/`ssizeEpiCont` and `powerConLogistic.*`.
- **Survival**: the martingale, deviance, Schoenfeld and partial residuals through `coxphResiduals` (the score and
  dfbeta residuals are in 1.35.0); `scale` of the curves of a Cox fit.
- **Diagnostic accuracy and agreement**: pROC's `ci.thresholds`, `ci.se`, `ci.sp`, the inputs sensitivity and
  specificity of `coords` and `ci.coords`, smoothing by `fitdistr` or `logcondens`; TOSTER's `boot_log_TOST` (not started;
  `boot_t_TOST` is `bootTTOST` in 1.35.0).

## Out of scope

The parts of SciPy with no counterpart in R (most of `scipy.special` and the distributions that only `scipy.stats`
has). Structural equation models (`lavaan`, including confirmatory factor analysis and multilevel SEM): they are the
size of a library of their own; for the same reason item response theory [mirt, ltm], latent class analysis [poLCA],
multiple imputation [mice] and Gaussian mixture models [mclust]. Recycling distribution parameters as vectors
(`rnorm(3, mean = c(0, 10, 100))`), since `map` does the same with R's results and random stream (see
[docs/differences-from-r.md](docs/differences-from-r.md#design-choice-random-numbers)). The other RNG kinds (Wichmann-Hill,
Marsaglia-Multicarry, Super-Duper, Knuth-TAOCP) and normal kinds (Kinderman-Ramberg, Ahrens-Dieter, Box-Muller): they
serve only to reproduce old code. Learning algorithms with no counterpart in R, such as simple-statistics' online perceptron
(`PerceptronModel`): nothing to compare them with.

## Speed

Done for now. The incomplete beta function uses Temme's uniform asymptotic expansion when both parameters are large and
DiDonato and Morris's expansion when one is large and the other small, and the main d/p functions leave out the
double-double steps that an error bound shows to be unnecessary (see [docs/performance.md](docs/performance.md)).
Remaining: the continued fraction, still in double-double where neither expansion applies (moderate parameters, where
it is short, and the far tails). Kenward-Roger's df work with the n × n covariance of the observations (as pbkrtest):
about 0.2 s for n = 1200.

## Size

Users of a bundler only get the functions they import (`pnorm` alone is 1.6 KB gzipped), so adding functions costs
them nothing. For CDN use there is one file per area (`dist/distributions.js`, `dist/tests.js`, `dist/linalg.js`,
`dist/descriptive.js`, `dist/numerics.js`, `dist/special.js`, `dist/mixed.js`, `dist/regression.js`,
`dist/multivariate.js`, `dist/timeseries.js`, `dist/smoothing.js`, `dist/causal.js`, `dist/plot.js`, `dist/emmeans.js`), built with
esbuild's code splitting so that shared code is not duplicated, and `dist/rstats.js` with the main entry point's areas
(distributions, tests, linalg, descriptive, numerics, special; 495 KB gzipped). The mixed models stay out of the
single-file bundle because they are large (decided 2026-11-05), and so do the areas added from 1.7.0 on (regression,
multivariate, timeseries, smoothing, causal, plot, emmeans), which are subpath exports only. Every area is a subpath export of the
package (`@numero-uno-jpn/rstats/linalg`, ...). `npm run size` reports the sizes.

## Sources for ported code

- Port only from permissively licensed sources: SciPy and xsf (BSD-3), Boost.Math (BSL-1.0),
  statsmodels (BSD-3), lifelines (MIT), the LAPACK reference implementation (modified BSD),
  public-domain code (LINPACK, EISPACK, Cephes as distributed with xsf), and published papers.
- R is the oracle that results are checked against. The development is clean-room: the source of R and of
  GPL packages is not read, recalled or copied (from 2026-11-09; reading it was allowed before), so that rStats.js
  can stay MIT licensed. R's behaviour is found from its documentation, the papers it cites and the output of its
  exported functions, in R experiments recorded in `experiments/` (each version's trial and error in time order in
  its `experiments/*-log.md`, the working history kept in a tag `archive/*`).
- Each ported file names its source, and the source is listed in
  [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). See also [CONTRIBUTING.md](CONTRIBUTING.md).
