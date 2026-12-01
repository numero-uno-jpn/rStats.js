# Roadmap

English | [日本語](ROADMAP.ja.md)

## Goal

Cover the numerical core of R's `stats` package (and the related parts of `base`) in plain
TypeScript, with R's function names, defaults and numerical results: distributions, descriptive
statistics, hypothesis tests, linear models, special functions, numerical methods and the basics
of linear algebra; and beyond it the analyses of medical, biological and psychological research. R is the oracle:
every function is tested against R's output, and against high-precision reference values where R itself is
inaccurate (see [docs/accuracy.md](docs/accuracy.md)).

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

1.33.0 (2026-12-02). The ten items of the plan of 2026-11-24 (propensity scores to plot data, 1.12.0 to 1.21.0) and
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
| Hypothesis tests | R's `htest` functions (t, chi-squared, Fisher, Wilcoxon, correlation, binomial, Poisson, proportions, McNemar, variance, Bartlett, Kruskal-Wallis, Friedman, Quade, Fligner, Mood, Welch's ANOVA, Shapiro-Wilk, Mantel-Haenszel, Ansari, Kolmogorov-Smirnov, the `pairwise*` tests, `p.adjust`) with formula interfaces; Brunner-Munzel, Levene, Jonckheere, Cochran's Q, nortest, TOSTER's equivalence tests, Tamhane's T2, Page, Grubbs; contingency tables and proportions (DescTools' and exact2x2's intervals and tests, Boschloo, G-test, Stuart-Maxwell, ...); R 4.6's `free1way.test` with `rfree1way` and `power.free1way.test` (1.33.0) |
| Multiple comparisons | PMCMRplus (Steel-Dwass, Dunn, Steel, Dunnett, Games-Howell, Tukey; Conover's and Nemenyi's tests after Kruskal-Wallis and Friedman, Williams's and Shirley-Williams's trend tests, Scheffé, 1.28.0), DescTools's ScheffeTest (1.28.0), `dunnTest`, multcomp's Dunnett (exact), `TukeyHSD` |
| Effect sizes, power and sample size | effectsize (Cohen's d, Hedges' g, eta, omega and epsilon squared with exact limits), `power.*.test`, pwr; epiR's trial designs, exact2x2's `powerPaired2x2`, powerSurvEpi, clinfun's `ph2simon` |
| Model formulas | R's calls in every formula entry point (`log()`, `poly()`, `ns()`, `bs()`, `scale()`, `factor()`, `offset()`, transformed responses, `.`) with safe prediction on new data; `Surv()`, `strata()` and `cluster()` in coxph, survfit, survreg and coxZph (1.22.0; [docs/formulas.md](docs/formulas.md)) |
| Linear models and analysis of variance | `lm`, `glm` (every family and link) with their summaries, residuals, influence measures, predictions, profile `confint` and `anova`; `aov` with `Error()` strata, car's `Anova` (types II and III), afex's `aov_ez`, `mauchly.test`; sandwich's `vcovHC`, `vcovCL` and lmtest's `coeftest`; `step`, `stepAIC`, `drop1`, `add1` (1.15.0); survey's `svyglm`; the influence diagnostics (`influence.measures`, `dfbeta`, `dfbetas`, `dffits`, `covratio`, `lm.influence`; 1.29.0); `model.tables`, `se.contrast` (also with `Error()` strata), `proj`, `replications`, `alias`, `dummy.coef` (1.33.0) |
| Estimated marginal means | emmeans' `emmeans`, `ref_grid`, `contrast` (twelve methods, interaction and simple contrasts), `pairs`, `emtrends`, `joint_tests`, `regrid` and the summaries with all the adjustments (tukey, scheffe, sidak, bonferroni, dunnettx, mvt, p.adjust's) for lm, aov, glm, manova, lmer and glmer; the response scale (probabilities, rates, odds ratios); pbkrtest's Kenward-Roger df and adjusted covariance (`kenwardRoger`) (1.23.0, `/emmeans`); equivalence, non-inferiority and non-superiority tests (`delta`), nested factors (`nesting`) and `exclude`/`include` (1.24.0); clm, clmm and polr fits with the ordinal modes (1.25.0); coxph and coxme fits (1.26.0) |
| Mixed models | lme4's `lmer` and `glmer` (Laplace and adaptive Gauss-Hermite) with their summaries, predictions, profile and Wald `confint` and `simulate`; lmerTest's Satterthwaite tests and Type I/II/III `anova`; ordinal's `clmm` (1.25.0); coxme's `coxme` (1.26.0) (`/mixed`) |
| Regression | MASS's `polr`, `rlm`, `stepAIC`, `nls` with self-starting models, quantreg's `rq`, geepack's `geeglm`, glmnet, nnet's `multinom` (1.14.0), AER's `tobit`, `betareg`, `loglin` and `loglm` (1.17.0), BradleyTerry2's `BTm` and qvcalc (1.18.0), ordinal's `clm` with nominal and scale effects, `nominal_test` and `scale_test` (1.25.0); `stats4::mle` with its profile and intervals, the self-starting models of `nls` with `getInitial` (1.31.0); Tukey's `line` (1.33.0) (`/regression`) |
| Survival analysis | `survdiff`, `survfit` (also weighted, robust and counting-process data), `coxph` (strata, cluster, robust variance), `coxZph`, `survreg`, `clogit` (1.12.0), cmprsk's `cuminc` and `crr`, survRM2's `rmst2`; time-dependent ROC (timeROC, survivalROC; 1.19.0); frailty terms (gamma and gaussian), `tt()` terms, strata interactions, `survSplit`, `tmerge` (1.26.0) |
| Diagnostic accuracy and agreement | pROC (`roc`, `auc`, `ci.auc`, `roc.test`, `coords`; partial-AUC intervals and tests, the specificity and sensitivity tests, `var`, `cov`, `power.roc.test`, 1.28.0), epiR's `epi.tests`, Bland-Altman, mcr's Deming and Passing-Bablok regression; irr's kappas, ICC and Kendall's W (1.28.0), psych's ICC, alpha, omega, `polychor`, `polyserial`, `factanal` |
| Meta-analysis | metafor's `escalc`, `rma` (eleven estimators, meta-regression), `confintRma`, `predictRma`, `regtest`; meta's `metagen` to `trimfill`; netmeta (1.20.0); metafor's `rma.mh`, `rma.peto`, `rma.glmm`, `rma.mv` (with profile, confint, predict, robust, vcalc), `ranktest`, `emmprep` (1.27.0) |
| Mediation and moderation | mediation's `mediate`, interactions' simple slopes and Johnson-Neyman, Sobel, Monte Carlo and moderated mediation (1.16.0) |
| Causal inference | Matching's `Match`, cobalt's balance tables, tableone's SMD (1.12.0); WeightIt's `weightit` with trimming and summaries (1.13.0) (`/causal`) |
| Multivariate analysis | `manova`, `lda`, `cancor`, `dist`, `hclust`, `kmeans`, `cmdscale`, ca's `ca` and `mjca`, `sammon`, `isoMDS`; `mahalanobis`, `cov.wt`, `cov2cor`, `princomp`, `varimax`, `promax` (1.29.0) (`/multivariate`) |
| Time series | `acf`, `pacf`, `ccf`, `arima`, `ar`, `HoltWinters`, `stl`, `decompose`; forecast's `Arima`, `auto.arima`, `ets` and helpers; tseries' tests (1.20.0); spectra (`fft`, `spec.pgram`, `spec.taper`, `spectrum`, `cpgram`, `kernel`, `kernapply`), the ARMA tools (`ARMAacf`, `ARMAtoMA`, `acf2AR`, `arima.sim`) and state-space models (`StructTS`, the Kalman functions, `tsSmooth`) (1.32.0) (`/timeseries`) |
| Smoothing | `loess`, `smooth.spline`, `supsmu`, `ksmooth`, `runmed`, `smooth`, `isoreg` (1.30.0); the splines package (`bs`, `ns`, `splineDesign`, `interpSpline`, `periodicSpline`, `backSpline`, ...) and `ppr` (1.33.0) (`/smoothing`) |
| Plot data | the values R's plots draw, as rows for any plotting library: survival and ROC curves, forest, funnel and network plots, Q-Q plots, densities, box plots, plot.lm's diagnostics, forecasts, dendrograms, biplots (1.21.0), emmip and the marginal means (1.23.0), the probabilities of ordinal models (1.25.0), survival tables and Cox forest plots (1.26.0), L'Abbé and Baujat plots and the forests of metafor's other fits (1.27.0), Bland-Altman plots and control charts (1.28.0) (`/plot`) |
| Linear algebra and numerical methods | R's matrix functions (`qr` with R's pivoting, `chol`, `solve`, `svd`, `eigen`, `lu`, `prcomp`, `ginv`, `schur`, `expm`); `integrate`, `optimize`, `optim` (six methods, R's iterations), `uniroot`, splines, `ode`, numDeriv; `nlm`, `nlminb`, `constrOptim`, `polyroot` (1.31.0) |
| jStat | every jStat function has a replacement ([docs/migrating-from-jstat.md](docs/migrating-from-jstat.md)) |

## Next

**1.34.0: the results of a check of the whole repository** (decided 2026-12-02): every function compared with R or a
reference (the multivariate normal and t among them), R's values kept only in experiments moved to oracles, timing
checks that do not depend on the machine's load, R's warnings in every model and test result, an unknown option a
RangeError everywhere, the demo covering every function, and GitHub Actions that run less. Each version's scope is
settled with the user before it starts (the functions, the options, the Choices).

The plans done so far: the plan of 2026-11-24 (propensity scores to plot data, 1.12.0 to 1.21.0); the plan of
2026-11-29 (formulas, estimated marginal means, ordinal models, survival, meta-analysis and the rest of the tests,
1.22.0 to 1.28.0, with chapters 1 to 6 of the [analysis guide](docs/guide/README.md)); the plan of 2026-12-01, R's own
statistics (the packages stats, splines and stats4 of base R) that rStats.js did not have yet, in five versions (small
and much used in 1.29.0, smoothing in 1.30.0, optimisation and likelihood in 1.31.0, time series in 1.32.0, the rest in
1.33.0, with chapters 7 to 11). Of the 457 functions of `stats`, those not in [docs/r-functions.md](docs/r-functions.md)
are mostly there under other names (`lmSummary` for `summary.lm`), terms of formulas (`poly`, `ns`, `bs`) or R's
machinery (generics, `model.frame`).

## Left out by decision

Each version's behaviour document (`oracle/*-behaviour.md`, "Choices" or "rStats.js's choices") records what was left
out and why. The main ones:

- **Estimated marginal means** (1.23.0): `bias.adjust`, counterfactuals, two-sided specs, `mult.levs`, the
  `(confounded)` rows of joint tests and the comparison arrows of `plot(emm, comparisons = TRUE)`
  ([oracle/emmeans-behaviour.md](oracle/emmeans-behaviour.md); `delta`, `nesting` and `exclude`/`include` added in
  1.24.0).
- **Mixed models**: bootstrap intervals, profiles of `nAGQ > 1` fits and of the dispersion, `newparams` and
  `allow.new.levels` in `simulate`, inverse Gaussian simulation.
- **Meta-analysis** (metafor, 1.5.0, 1.27.0): the estimators `PMM`, `GENQ` and `GENQM`; rma.mv's known correlation
  matrices `R`, the spatial, CAR and GEN structures and `sparse`; robust's clubSandwich (CR2); vcalc's `time2` and
  `rvars`; rma.glmm's RR, RD, PLN and PR.
- **Sample size**: epiR's other families, McNemar's sample-size search, powerSurvEpi's pilot-data, interaction and
  stratified forms, `ph2single`, group-sequential designs.
- **Survival**: `survfit`'s `scale`, `crr`'s `cengroup`, the score and dfbeta residuals of `coxph`.
- **Diagnostic accuracy and agreement**: pROC's Venkatraman test, smoothed curves, multiclass curves and the intervals
  of coordinates; intervals of Youden's index; regression-based and
  repeated-measures limits of agreement; mcr's `PaBaLarge`, `LinReg`, `WLinReg`, `PBequi`, `TS`; `ICC` with missing
  ratings; TOSTER's `log_TOST`, `wilcox_TOST`, `boot_t_TOST`.
- **Time-dependent ROC**: the nearest-neighbour estimator of survivalROC.

## Out of scope

The parts of SciPy with no counterpart in R (most of `scipy.special` and the distributions that only `scipy.stats`
has). Structural equation models (`lavaan`, including confirmatory factor analysis and multilevel SEM): they are the
size of a library of their own; for the same reason item response theory [mirt, ltm], latent class analysis [poLCA],
multiple imputation [mice] and Gaussian mixture models [mclust]. Recycling distribution parameters as vectors
(`rnorm(3, mean = c(0, 10, 100))`), since `map` does the same with R's results and random stream (see
[docs/differences-from-r.md](docs/differences-from-r.md#design-choice-random-numbers)). The other RNG kinds (Wichmann-Hill,
Marsaglia-Multicarry, Super-Duper, Knuth-TAOCP) and normal kinds (Kinderman-Ramberg, Ahrens-Dieter, Box-Muller): they
serve only to reproduce old code.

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
(distributions, tests, linalg, descriptive, numerics, special; 461 KB gzipped). The mixed models stay out of the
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
