# rStats.js

English | [日本語](README.ja.md)

R-compatible statistical functions for JavaScript and the browser, written in TypeScript.
[Try it in the browser](https://numero-uno-jpn.github.io/rStats.js/demo/) (every function, with the values R gives).

- **Same numbers as R.** Function names, defaults and results follow R. Every function is
  tested against R 4.6.2 (relative error 1e-14 for distributions), and where R itself is
  inaccurate, against high-precision reference values.
- **Checked, with the faults on view.** More than 840 functions are compared with R on some 150,000 designed cases, 20 of
  the most used ones also on 100,000 random data sets, and with NIST's certified results. [Reliability](docs/reliability.md)
  gives the numbers, what the checks cannot see, the known weak points and every wrong result found in a released version;
  [Differences from R](docs/differences-from-r.md) lists where the results differ from R's, and why.
- **JavaScript-style calls.** Required arguments are positional, optional ones go in an object
  with camelCase keys: `pt(q, df, { lowerTail: false })` is R's `pt(q, df, lower.tail = FALSE)`.
  Results are plain objects that `JSON.stringify` cleanly.
- **Runs anywhere.** ESM only, no dependencies, no Node-specific APIs, tree-shakable
  (`pnorm` alone is 5.2 KB gzipped).

Status: **1.51.0.** The goal is to cover the numerical core of R's
`stats` package (distributions, descriptive statistics, hypothesis tests, linear models, special
functions, numerical methods and the basics of linear algebra) with R-compatible results, and beyond it the analyses of medical and psychological research (regression models, survival, meta-analysis, multivariate analysis, time series, causal inference, plot data); see [ROADMAP.md](ROADMAP.md) for what has been done and what is left out. See [CHANGELOG.md](CHANGELOG.md).

## Install

```sh
npm install @numero-uno-jpn/rstats
```

Requires an ES2022 environment (current browsers, Node.js 22 or later, Deno, Bun).

## Examples

### Distributions

```ts
import { pnorm, qnorm, pt, qbeta, dbinom } from "@numero-uno-jpn/rstats";

pnorm(1.96);                                  // ≈ 0.9750021049
qnorm([0.025, 0.975]);                        // ≈ [-1.959963985, 1.959963985]
pt(-40, 3);                                   // ≈ 1.719034039e-5
pt(2, 10, { lowerTail: false, logP: true });  // ≈ -3.305141551 (log of the upper tail)
qbeta(1e-10, 2, 3);                           // ≈ 4.082494016e-6
dbinom(3, 10, 0.2);                           // ≈ 0.201326592
```

The first argument may be a number, an array or a `Float64Array`; the result has the same shape.
Distribution parameters are scalars.

### Random numbers that match `set.seed()`

```ts
import { setSeed, rnorm, RNGkind, getRandomSeed, setRandomSeed, nextRNGStream, runif } from "@numero-uno-jpn/rstats";

setSeed(42);
rnorm(3);  // [1.3709584471466685, -0.5646981713960887, 0.3631284113373392]
           // R: set.seed(42); rnorm(3) gives the same numbers (up to the last bit)

// R's other settings: RNGkind("L'Ecuyer-CMRG") with parallel::nextRNGStream, sample.kind = "Rounding"
RNGkind({ kind: "L'Ecuyer-CMRG" });
setSeed(1);                                   // R: set.seed(1, kind = "L'Ecuyer-CMRG")
setRandomSeed(nextRNGStream(getRandomSeed())); // R: .Random.seed <- nextRNGStream(.Random.seed)
runif(2);  // [0.31369782407981056, 0.9280126525616814]
```

### Hypothesis tests

```ts
import { tTest, fisherTest, pAdjust } from "@numero-uno-jpn/rstats";

const r = tTest([5.1, 4.9, 6.2, 5.8, 6.0, 5.5], [4.1, 4.5, 5.0, 4.8, 4.3]);
r.pValue;    // ≈ 0.003536530888 (Welch, the default in R)
r.confInt;   // ≈ [0.4423253335, 1.644341333]
r.method;    // "Welch Two Sample t-test"

fisherTest([[3, 1], [1, 3]]).pValue;                     // ≈ 0.4857142857
pAdjust([0.01, 0.02, 0.03, 0.04], { method: "BH" });    // ≈ [0.04, 0.04, 0.04, 0.04]
```

### Generalized linear models

The predictors are a matrix (array of rows) or a vector, as for `lm`; a binomial response can be
rows of (successes, failures).

```ts
import { glm, glmSummary, glmPredict, glmConfint, glmAnova } from "@numero-uno-jpn/rstats";

const dose = [1, 2, 3, 4, 5, 6];
const counts = [[1, 19], [4, 16], [9, 11], [13, 7], [18, 2], [19, 1]];
const fit = glm(dose, counts, { family: "binomial" });   // R: glm(cbind(s, f) ~ dose, binomial)
fit.coefficients;                                  // ≈ [-3.77413, 1.14807]
glmSummary(fit).pValue;                            // ≈ [5.357e-8, 3.579e-9] (z tests)
glmPredict(fit, { newdata: [3.5], type: "response" }); // { fit: ≈ [0.56073], seFit: ≈ [0.06140] }
glmConfint(fit).lower;                             // ≈ [-5.27166, 0.80033] (profile likelihood)
glmAnova(fit).table[1];                            // ≈ [1, 62.978, 4, 0.5196, 2.09e-15]
fit.warnings;                                      // [] (R's warnings, such as non-convergence)
```

Robust covariances (sandwich's `vcovHC` and `vcovCL`) go into lmtest's `coeftest` and `coefci`. A modified Poisson
regression (a Poisson glm of a 0/1 outcome) gives a risk ratio with a robust interval:

```ts
import { glm, vcovHC, coefci } from "@numero-uno-jpn/rstats";

const exposed = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const event   = [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
const fit = glm(exposed, event, { family: "poisson" });   // R: glm(event ~ exposed, family = poisson)
fit.coefficients.map(Math.exp);                         // ≈ [0.3, 2] (risk 0.3 unexposed; risk ratio 2)
const ci = coefci(fit, { vcov: vcovHC(fit, { type: "HC0" }) });
// R: lmtest::coefci(fit, vcov. = sandwich::vcovHC(fit, type = "HC0"))
ci.lower.map(Math.exp);                                 // ≈ [0.11640, 0.68361]
ci.upper.map(Math.exp);                                 // ≈ [0.77320, 5.8513]
```

### Analysis of variance with formulas

`lm` and `aov` also take an R formula and a data frame (an object of columns; strings are factors). `anova` gives
R's sequential table, `Anova` car's type II and III tests, `aovEz` afex's repeated-measures ANOVA with the
Greenhouse-Geisser correction and generalized eta squared.

```ts
import { lm, anova, Anova, aovEz } from "@numero-uno-jpn/rstats";

const d = { y: [12.1, 14.3, 13.8, 17.2, 19.5, 22.4, 11.6, 13.9, 15.7, 18.8, 21.1, 25.3],
            A: ["a", "a", "b", "b", "c", "c", "a", "a", "b", "b", "c", "c"],
            B: ["p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q"] };
const fit = lm("y ~ A * B", d, { contrasts: { A: "contr.sum", B: "contr.sum" } });
anova(fit).rowNames;                   // ["A", "B", "A:B", "Residuals"]
anova(fit).table[0];                   // ≈ [2, 169.147, 84.573, 57.828, 0.00011997] (Df, Sum Sq, Mean Sq, F, p)
Anova(fit, { type: 3 }).table[1];      // ≈ [169.147, 2, 57.828, 0.00011997] (car::Anova(fit, type = 3))

// repeated measures (R: afex::aov_ez("id", "y", long, within = "W"))
const long = { id: ["s1", "s1", "s1", "s2", "s2", "s2", "s3", "s3", "s3", "s4", "s4", "s4", "s5", "s5", "s5"],
               W: ["pre", "mid", "post", "pre", "mid", "post", "pre", "mid", "post", "pre", "mid", "post", "pre", "mid", "post"],
               y: [5.1, 6.3, 7.2, 4.8, 5.9, 7.5, 6.0, 6.1, 8.3, 5.5, 6.8, 7.1, 4.9, 6.6, 7.8] };
aovEz(long, { id: "id", dv: "y", within: "W" }).anova.table[0];
// ≈ [1.735, 6.940, 0.21653, 35.876, 0.84607, 0.00026363] (num Df, den Df, MSE, F, ges, p; GG-corrected)
```

### Mixed models

`lmer` fits lme4's linear mixed models by REML or maximum likelihood. It is in its own area,
`@numero-uno-jpn/rstats/mixed` (`dist/mixed.js` on a CDN), not in the single-file bundle.

```ts
import { lmer, lmerSummary, lmerAnova } from "@numero-uno-jpn/rstats/mixed";

const d = { subj: ["s1", "s2", "s3", "s4", "s5", "s6"].flatMap((s) => [s, s, s, s]),
            day: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
            rt: [251, 262, 280, 293, 230, 251, 265, 282, 270, 275, 290, 318,
                 242, 263, 270, 296, 260, 284, 309, 330, 238, 245, 262, 268] };
const fit = lmer("rt ~ day + (day | subj)", d);   // R: lme4::lmer(rt ~ day + (day | subj), d)
fit.fixef;                       // [247.65, 16.4]
fit.coefTable.stdError;          // ≈ [5.3177, 1.7104]
fit.varCorr[0].sd;               // ≈ [12.485, 3.6894] (subj: intercept and slope; VarCorr)
fit.varCorr[0].corr[0][1];       // ≈ 0.6737
fit.sigma;                       // ≈ 4.4385
fit.ranef[0].values[1];          // ≈ [-13.118, -1.0038] (ranef for s2)
fit.REMLcrit;                    // ≈ 158.563

// lmerTest's tests, with Satterthwaite's degrees of freedom
const s = lmerSummary(fit);      // R: summary(lmerTest::lmer(rt ~ day + (day | subj), d))
s.df;                            // ≈ [5, 5]
s.pValue;                        // ≈ [8.6215e-8, 0.00020903]
lmerAnova(fit).F;                // ≈ [91.942] (Type III; R: anova(fit))
```

The estimates are the exact optimum of the REML criterion; lme4's optimiser stops close to it, so the variance
components agree with lme4 to about 5 to 9 significant digits and the fixed effects and log-likelihood to more.
`lmerSummary`, `lmerContest` and `lmerAnova` give lmerTest's t- and F-tests with Satterthwaite's degrees of freedom
(computed with exact derivatives at that optimum; lmerTest differentiates numerically at lme4's) and the Type I,
II and III ANOVA tables; `lmerAnova([fit1, fit2])` compares fits by likelihood-ratio tests, as lme4's `anova()`.

`glmer` fits lme4's generalized linear mixed models (binomial, poisson, Gamma, inverse.gaussian and gaussian families
with their links) by the Laplace approximation, or by adaptive Gauss-Hermite quadrature (`nAGQ` 2 to 100) for a
single scalar random-effects term: `glmer("y ~ x + (1 | g)", d, { family: "poisson" })`. `glmerSummary` gives the
coefficient table with p-values, `glmerAnova` the ANOVA table or the likelihood-ratio comparison of glmer, lmer and
glm fits, and `glmerPredict` and `lmerPredict` the predictions (at new data, with some or none of the random
effects, with standard errors). As for `lmer`, the estimates are the exact optimum; see the
[differences](docs/differences-from-r.md#design-choice-mixed-models) for the standard errors and `nAGQ > 1`.

`confintLmer` and `confintGlmer` give confidence intervals for fitted models (profile likelihood by default, Wald
intervals with `method: "Wald"`, parametric bootstrap intervals with `method: "boot"`). `simulateLmer` and
`simulateGlmer` simulate response data from a fitted model, also at new data (`newdata`) and new parameters
(`newparams`); `nsim` sets the number of simulations and `seed` the random seed. `bootMerLmer` and `bootMerGlmer` are
lme4's `bootMer`: a statistic of the model refitted to each simulated response.

### Effect sizes and power

```ts
import { cohensD, etaSquared, Anova, powerTTest, pwrAnovaTest } from "@numero-uno-jpn/rstats";

cohensD([5.1, 4.9, 6.2, 5.8, 6.0, 5.5], [4.1, 4.5, 5.0, 4.8, 4.3]);
// ≈ { name: "Cohens_d", value: 2.30726, ci: 0.95, ciLow: 0.68824, ciHigh: 3.85666 } (effectsize::cohens_d)
etaSquared(Anova(fit, { type: 3 })).table[0];   // ≈ [0.95068, 0.95, 0.82023, 1] (fit from the example above; partial eta², one-sided CI)
powerTTest({ delta: 0.5, power: 0.8 }).n;       // ≈ 63.766 per group (power.t.test)
pwrAnovaTest({ k: 3, f: 0.25, power: 0.8 }).n;  // ≈ 52.397 (pwr::pwr.anova.test)
```

The confidence limits are the exact solutions; effectsize finds them with an optimiser and is up to
about 1e-9 (sometimes 3e-3) off.

### Linear algebra

Matrices are arrays of rows.

```ts
import { solve, qr, qrCoef, svd, eigen } from "@numero-uno-jpn/rstats";

solve([[2, 1], [1, 3]]);            // [[0.6, -0.2], [-0.2, 0.4]]
const q = qr([[1, 1], [1, 2], [1, 3]]);
qrCoef(q, [1, 3, 4]);               // ≈ [-0.333, 1.5] (least squares)
svd([[1, 4], [2, 5], [3, 6]]).d;    // ≈ [9.508032001, 0.7728696357]
eigen([[2, 1], [1, 3]]).values;     // ≈ [3.618033989, 1.381966011]
```

## What is included

In the main entry point, `@numero-uno-jpn/rstats` (`dist/rstats.js` on a CDN):

| Area | Functions (R names in parentheses where they differ) |
|---|---|
| Special functions | `gamma`, `lgamma`, `beta`, `lbeta`, `choose`, `lchoose`, `factorial`, `lfactorial`, `digamma`, `trigamma`, `psigamma`, `besselI`, `besselK`, `besselJ`, `besselY`; also `erf`, `erfc`, `erfinv`, `erfcinv`, `gammainc` and `perm`, which R lacks, and `log1pmx`, `lgamma1p`, `log1mexp`, `log1pexp` from R's C API (Rmath.h) |
| Distributions (d/p/q) | normal, t, chi-squared, F, beta, gamma, binomial, Poisson, uniform, exponential, log-normal, logistic, Cauchy, Weibull, geometric, negative binomial, hypergeometric, Wilcoxon signed rank and rank sum, studentized range (`ptukey`, `qtukey`), the two-sample Smirnov statistic (`psmirnov`, `qsmirnov`, exact with ties), coincidences (`pbirthday`, `qbirthday`), non-central chi-squared, t, F and beta (`ncp`); the multinomial probability (`dmultinom`); the multivariate normal and t (`pmvnorm`, `pmvt`, `qmvnorm`, `qmvt`, mvtnorm); inverse gamma, Kumaraswamy, Pareto, triangular, Laplace (extraDistr) and arcsine; `distSummary` (mean, variance, sd, median, mode, skewness, kurtosis); the distribution parameters may be vectors, recycled as R does (1.48.0) |
| Random numbers | `setSeed` (`set.seed`), `RNGkind` (Mersenne-Twister and L'Ecuyer-CMRG, `sample.kind` Rejection and Rounding), `getRandomSeed`/`setRandomSeed` (`.Random.seed`), `nextRNGStream`/`nextRNGSubStream` (`parallel`), 26 `r*` functions, `sample`, `sampleInt` (`sample.int`), `r2dtable`, `mvrnorm` (`MASS::mvrnorm`), `rWishart`, `rsmirnov`; 1.48.0: R's other generators (Wichmann-Hill, Marsaglia-Multicarry, Super-Duper, Knuth-TAOCP, Knuth-TAOCP-2002; normal Box-Muller and Kinderman-Ramage), recycled parameters of the `r` functions, `rnegbin` (MASS) |
| Descriptive statistics | `sum`, `prod`, `mean`, `weightedMean` (`weighted.mean`), `variance` (`var`), `sd`, `median`, `range`, `cumsum`, `cumprod`, `cummax`, `cummin`, `diff`, `quantile`, `IQR`, `fivenum`, `mad`, `rank`, `cov`, `cor`, `tabulate`, `table`, `unique`, `cut`, `findInterval`, contingency tables (`xtabs`, `ftable`, `addmargins`, `propTable` (`prop.table`), `marginTable` (`margin.table`)), `pretty`, `hist`, `ecdf`, `density`, `bwNrd0`, `bwNrd`, `qqnorm`, `qqline`, `ppoints`, `boxplotStats` (`boxplot.stats`), `lowess`, `scale`, `skewness`, `kurtosis`, `geometricMean`, `modes`, `meanAD`, `cv`; control charts (qcc): `qcc` (xbar, R, S, individual values, p, np, c, u, g), `shewhartRules`, `cusum`, `ewma`, `ewmaSmooth`, `ocCurves`, `processCapability`, `mqcc` (Hotelling's T2), `qccOverdispersionTest`, `paretoChart`, `qccGroups`, and the median chart `medianChart`; `medpolish` (Tukey's median polish) |
| Data handling | `completeCases` (`complete.cases`), `naOmit` (`na.omit`), `naResid` (`naresid`; with the option `naAction` of the models and of the tests' formula forms, R's `na.action`: `"omit"`, `"exclude"`, `"fail"`), `subset`, `merge`, `rbind` and `cbind` of data frames, `tapply`, `split`, `aggregate`, `pivotLonger` and `pivotWider` (tidyr), `fromRows` and `toRows` (a data frame from an array of row objects and back); formula forms of the tests (`tTest("y ~ g", data)`, `kruskalTest`, `friedmanTest("y ~ w \| b", data)`, `corTest("~ x + y", data)`, ...) |
| Hypothesis tests | `tTest`, `chisqTest`, `fisherTest`, `wilcoxTest`, `corTest`, `binomTest`, `poissonTest`, `propTest`, `mcnemarTest`, `varTest`, `bartlettTest`, `kruskalTest`, `friedmanTest`, `quadeTest`, `flignerTest`, `moodTest`, `onewayTest`, `shapiroTest`, `mantelhaenTest`, `ansariTest`, `ksTest`, `pairwiseTTest`, `pairwiseWilcoxTest`, `pairwisePropTest`, `aov` (one way, a fit whose table is `aovSummary`), `TukeyHSD`, `zTest`, `brunnerMunzelTest`, `tamhaneT2Test` (Tamhane's T2/T2'), `pageTest`, `grubbsTest`, `pgrubbs`, `qgrubbs`, `pAdjust` (`p.adjust`); R 4.6's `free1way` (`free1way.test`) with `free1waySummary`, `free1wayConfint`, `rfree1way` and `powerFree1wayTest` (`power.free1way.test`) |
| More tests | `leveneTest`, `propTrendTest` (`prop.trend.test`), `jonckheereTest`, `cochranQTest`, `adTest`, `lillieTest`, `cvmTest`, `sfTest`, `pearsonTest` (car, DescTools, clinfun, nortest); `tTOST`, `tsumTOST`, `logTOST`, `wilcoxTOST`, `bootTTOST` (TOSTER: equivalence and minimal-effect tests, t, log, Wilcoxon and the bootstrap t) |
| Contingency tables and proportions | `binomCI`, `binomDiffCI`, `binomRatioCI` (DescTools' `BinomCI`, `BinomDiffCI`, `BinomRatioCI`), `oddsRatio` (epitools, and epiR's score interval), `fisherTest(x, { midp: true })` (exact2x2), `boschlooTest` (Exact), `gTest`, `stuartMaxwellTest`, `goodmanKruskalGamma` (DescTools), `lblTest` (coin), `chisqTest(x, { nMinus1: true })` (Campbell's 'N − 1' test) and Freeman-Tukey residuals, `tost` (equivalence), `binomDiffEquivalenceTest` (score TOST of two proportions) |
| Multiple comparisons | `dscfAllPairsTest` (Steel-Dwass), `kwAllPairsDunnTest`, `kwManyOneDunnTest`, `manyOneUTest` (Steel's many-one rank test), `dunnettTest`, `gamesHowellTest`, `tukeyTest`, `kwAllPairsConoverTest`, `kwManyOneConoverTest`, `kwAllPairsNemenyiTest`, `frdAllPairsConoverTest`, `frdAllPairsNemenyiTest`, `frdManyOneNemenyiTest`, `scheffeTest`, `williamsTest`, `shirleyWilliamsTest` (PMCMRplus), `scheffePostHoc` (DescTools's `ScheffeTest`), `dunnTest` (dunn.test), `glhtDunnett` (multcomp) |
| Analysis of variance | `aov` and `aovSummary` with a formula (several factors, interactions, covariates, `Error()` strata), `anova` (`anova.lm`, sequential and model comparison), `Anova` (car: types II and III), `aovEz` (afex: repeated-measures and mixed designs, Greenhouse-Geisser and Huynh-Feldt corrections, generalized and partial eta squared), `mauchlyTest` (`mauchly.test`) |
| Effect sizes and power | `cohensD`, `hedgesG` (effectsize, with exact confidence limits), `etaSquared`, `omegaSquared`, `epsilonSquared` (partial, generalized, from `anova` and `Anova` tables); `powerTTest`, `powerPropTest`, `powerAnovaTest` (`power.*.test`); `pwrTTest`, `pwrT2nTest`, `pwr2pTest`, `pwr2p2nTest`, `pwrPTest`, `pwrNormTest`, `pwrRTest`, `pwrChisqTest`, `pwrAnovaTest`, `pwrF2Test`, `esH`, `esW1`, `esW2`, `cohenES` (pwr) |
| Sample size and power for trial designs | `epiSsequb`, `epiSsequc`, `epiSsninfb`, `epiSsninfc`, `epiSssupb`, `epiSssupc` (epiR: equivalence, non-inferiority and superiority for proportions and means), `epiSssimpleestb`, `epiSssimpleestc` (epiR: estimating a proportion or a mean), `powerPaired2x2` (exact paired McNemar power), `ssizePaired2x2` (its sample size), `ssizeCT`, `powerCT`, `ssizeEpi`, `powerEpi`, `numDEpi` (survival sample size and power, also from pilot data), `powerEpiInt`, `ssizeEpiInt` (an interaction in a Cox model), `powerStratify`, `ssizeStratify` (the stratified log-rank test) (powerSurvEpi), `ph2simon`, `ph2single` (Simon two-stage and single-stage designs), `gsdesignNormal`, `gsdesignBinomial`, `gsdesignSurvival` (group sequential designs) (clinfun), `twoSampleProportionEquality`, `twoSampleProportionEquivalence`, `twoSampleProportionNis`, `twoSampleMeanEquality`, `twoSampleMeanEquivalence`, `twoSampleMeanNis`, `twoSampleSurvivalEquality`, `twoSampleSurvivalEquivalence`, `twoSampleSurvivalNis`, `coxEquality`, `coxEquivalence`, `coxNis`, `mcnemarSampleSize` (`McNemar.Test`) (TrialSize: equality, equivalence, non-inferiority and superiority of proportions, means, exponential hazards with an accrual period and Cox models, and McNemar's test; 1.44.0), `wpRmanova` (`wp.rmanova`), `wpCorrelation` (`wp.correlation`) (WebPower: repeated-measures ANOVA and correlation), `selectionDesign` (the randomized phase II selection design, Simon, Wittes and Ellenberg 1985) |
| Linear models | `lm` (a formula and a data frame, or a matrix, with the `summary` quantities), `modelMatrix` (`model.matrix`), `confint`, `predict`, `lmHatvalues`, `lmRstandard`, `lmRstudent`, `lmCooksDistance`, influence diagnostics (`lmInfluence` (`lm.influence`), `lmDfbeta`, `lmDfbetas`, `lmDffits`, `lmCovratio`, `lmInfluenceMeasures` (`influence.measures`)); `glm` (a formula and a data frame, or a matrix; every family and link of R's `stats`) with `glmSummary` (`summary.glm`), `svyglm` (`survey::svyglm` for inverse probability weights: design-based standard errors), `glmResiduals` (the four kinds), `glmHatvalues`, `glmRstandard`, `glmCooksDistance`, the influence diagnostics of R 4.6 (`glmInfluence`, `glmDfbeta`, `glmDfbetas`, `glmDffits`, `glmCovratio`, `glmRstudent`, `glmInfluenceMeasures`), `glmPredict` (with standard errors), `glmConfint` (profile likelihood, exact limits), `glmAnova` (`anova.glm`); `vcovHC`, `vcovCL` (sandwich: HC0 to HC5, one-way and multi-way clustered), `coeftest`, `coefci` (lmtest); `step`, `stepAIC` (stepwise selection by AIC or BIC for lm and glm), `drop1`, `add1`, `extractAIC`; `simulateLm`, `simulateGlm` (R's `simulate` of lm, glm and glm.nb fits, 1.48.0) |
| Model formulas | in every function that takes a formula: R's calls `log()`, `sqrt()`, `exp()`, `I()`, `poly()`, `ns()`, `bs()`, `scale()`, `factor()`, `offset()`, transformed responses and `.`, with predictions on new data that reuse the fitted bases (safe prediction); `Surv(time, status) ~ x + strata(g) + cluster(id)` for `coxph`, `survfit` and `survreg` ([model formulas](docs/formulas.md)) |
| Survival analysis | `survdiff` (log-rank and the G-rho family), `survfit` (Kaplan-Meier and Nelson-Aalen/Fleming-Harrington cumulative hazards, weights (also inverse probability weights), robust standard errors, confidence intervals, medians, restricted means and counting-process data), `rmst2` (unadjusted and covariate-adjusted restricted mean survival time and time lost), `coxph` (Cox regression: Efron and Breslow ties, case weights, strata, Wald, likelihood-ratio and score tests, counting-process data, robust variance and `cluster`), `coxphResiduals` (score, dfbeta and dfbetas residuals), `survfitCoxph` (adjusted survival curves of a Cox fit for covariate profiles: `survfit(coxph, newdata)`), `clogit` (conditional logistic regression for matched sets: exact and approximate likelihoods), `coxZph` (proportional-hazards tests), `cuminc` and `timepoints` (cumulative incidence and Gray's tests), `crr` and `predictCrr` (Fine-Gray regression, also with censoring groups, and predictions), `survreg`, `survregPredict` and `survregResiduals` (parametric accelerated-failure-time regression); frailty terms in `coxph` (gamma and gaussian, the methods em, reml, aic, df and fixed), `tt()` terms (time-transformed covariates) and `strata()` interactions; `survSplit`, `tmerge`, `tmergeCounts` (counting-process data); 1.48.0: `concordance` (survival's, with its variance), `coxphResiduals` types martingale, deviance, Schoenfeld, scaled Schoenfeld and partial, `ties: "exact"`, `survfitCoxph` from stratified and counting-process fits, `survreg` with `cluster` |
| Diagnostic accuracy and method comparison | `roc`, `auc`, `ciAuc` (`ci.auc`), `rocTest` (`roc.test`), `coords`, `varRoc` (`var`), `covRoc` (`cov`), `powerRocTest` (`power.roc.test`), `multiclassRoc` (`multiclass.roc`), `smoothRoc` (`smooth`), `ciCoords` (`ci.coords`) (pROC: DeLong's interval and test, the bootstrap, Venkatraman's tests, partial AUC and its intervals, the specificity and sensitivity tests, Obuchowski's variance), `diagnosticTests` (epiR's `epi.tests`, with Youden's index and the number needed to diagnose), `blandAltman` (BlandAltmanLeh's `bland.altman.stats`), `blandAltmanRegression`, `blandAltmanRepeated` (regression-based and repeated-measures limits of agreement, Bland and Altman 1999, 2007), `mcreg` (mcr: Deming, weighted Deming, Passing-Bablok (also binned and equivariant), Theil-Sen and least-squares regression, with mcr's analytical intervals for all but weighted Deming); time-dependent ROC: `timeROC` (timeROC: cumulative/dynamic AUC with Kaplan-Meier, Cox or Aalen censoring weights, competing risks, iid standard errors), `timeROCConfint`, `timeROCCompare`, `timeROCAucCurve`, `timeROCAucDiff`, `seSpPPVNPV`, `survivalROC` (survivalROC's Kaplan-Meier and nearest-neighbour estimators); `ciSe`, `ciSp`, `ciThresholds` (`ci.se`, `ci.sp`, `ci.thresholds`, 1.48.0) |
| Agreement and reliability | `kappa2`, `kappamFleiss`, `icc`, `kendallW` (`kendall`) (irr), `ICC` (psych: the six forms of Shrout and Fleiss, also with missing ratings), `cronbachAlpha`, `partialR` (psych), `polychor`, `polyserial` (polycor), `pbvnorm`, `factanal`, `omega` (McDonald's ω, psych) |
| Meta-analysis | `escalc` (effect sizes and sampling variances), `rma` (equal- and random-effects meta-analysis and meta-regression, with twelve estimators of tau2 and user-defined weights), `confintRma`, `predictRma`, `regtest`, `rmaMh`, `rmaPeto`, `rmaGlmm`, `rmaMv` (multilevel and multivariate models, also with known correlation matrices and spatial, CAR and GEN structures), `profileRmaMv`, `confintRmaMv`, `predictRmaMv`, `robustRma` (also clubSandwich's CR2), `vcalc`, `ranktest` (metafor); `metagen`, `metabin`, `metacont`, `metainc`, `metacor`, `metamean`, `metarate`, `metaprop`, `metapropGlmm`, `metaSubgroup`, `metabias`, `metareg`, `metainf`, `metacum`, `baujat`, `trimfill`, `heterogeneityIntervals`, `genqInterval`, `pWeightedChisq` (meta); network meta-analysis: `netmeta`, `netrank`, `netsplit`, `netleague`, `decompDesign`, `netmeasures`, `netconnection`, `pairwise`, `netcomb`, `discomb`, `netposet` (netmeta); `leave1outRmaMh`, `cumulRmaMh` (metafor's `leave1out` and `cumul` of rma.mh and rma.peto fits, 1.48.0) |
| Linear algebra | `matMul` (`%*%`), `add`, `subtract`, `multiply`, `divide`, `outer`, `t`, `diag`, `cbind`, `rbind`, `matrix`, `kronecker`, `seq`, `crossprod`, `tcrossprod`, `norm`, `backsolve`, `forwardsolve`, `chol`, `chol2inv`, `qr` with `qrQ`, `qrR`, `qrX`, `qrCoef`, `qrQy`, `qrQty`, `qrResid`, `qrFitted`, `qrSolve` (`qr.Q` …), `solve`, `det`, `determinant`, `rcond`, `kappa`, `svd`, `eigen`, `lu`, `prcomp`, `ginv` (MASS), `schur`, `expm` |
| Numerical methods | `integrate`, `optimize`, `optim`, `optimHess`, `nlm`, `nlminb`, `constrOptim`, `polyroot`, `uniroot`, `approx`, `spline`, `splinefun`, `splinefunH`, `barylag`, `hermiteInterp`, `ode`, `grad`, `jacobian`, `hessian` |

Only in their own subpath (`@numero-uno-jpn/rstats/<area>`, `dist/<area>.js` on a CDN), not in the main entry point:

| Area | Functions (R names in parentheses where they differ) |
|---|---|
| Regression (`/regression`) | `glmNb`, `glmNbAnova`, `negativeBinomial`, `thetaMl`, `thetaMd`, `thetaMm` (MASS: negative binomial regression with theta by maximum likelihood, its family for `glm`, and the estimators of theta, 1.42.0); `tobit`, `tobitSummary` (AER: tobit regression on `survreg`, left and right limits, any survreg distribution); `betareg`, `betaregSummary`, `betaregConfint`, `betaregPredict`, `betaregResiduals` (betareg: beta regression with a constant or modelled precision, six mean links, maximum likelihood, bias-corrected and bias-reduced); `loglin`, `loglm`, `loglmResiduals`, `loglmAnova` (log-linear models by iterative proportional fitting); `multinom`, `multinomSummary`, `multinomConfint`, `multinomPredict`, `multinomAnova`, `multinomVcov` (nnet: multinomial logistic regression with weights and decay), `polr`, `polrSummary`, `polrVcov`, `polrPredict`, `polrConfint`, `polrAnova` (MASS: ordinal logistic regression with logistic, probit, cloglog, loglog and cauchit links); `rlm`, `rlmSummary`, `rlmVcov`, `psiHuber`, `psiHampel`, `psiBisquare` (MASS: robust M and MM regression); `nls`, `nlsSummary`, `nlsVcov`, `nlsPredict`, `nlsConfint`, `nlsAnova` (nonlinear least squares: default, `plinear` and `port` algorithms, and 10 self-starting models); `rq`, `rqSummary`, `rqPredict`, `rqPredictInterval`, `rqAnova` (quantile regression); `geeglm`, `geeSummary`, `geeVcov`, `geePredict`, `geeAnova`, `geeQIC` (generalized estimating equations); `glmnet`, `glmnetCoef`, `glmnetPredict`, `cvGlmnet` (penalized Gaussian, binomial, Poisson and multinomial regression); `btm`, `btAbilities`, `countsToBinomial` (BradleyTerry2: paired comparisons, with player covariates and random effects by PQL), `qvcalc`, `worstErrors` (quasi variances); `clm`, `clmSummary`, `clmVcov`, `clmPredict`, `clmAnova`, `clmConfint`, `clmNominalTest`, `clmScaleTest` (ordinal: cumulative link models with five links, structured thresholds, nominal and scale effects); `mle` (stats4) with `mleSummary`, `mleProfile`, `mleConfint`; `getInitial` and the self-starting models `SSlogis`, `SSfpl`, `SSmicmen`, `SSasymp`, `SSasympOff`, `SSasympOrig`, `SSbiexp`, `SSfol`, `SSgompertz`, `SSweibull`; the helpers of the analysis of variance `proj`, `modelTables` (`model.tables`), `seContrast` (`se.contrast`), `replications`, `alias` and `dummyCoef` (`dummy.coef`), also with `Error()` strata; `line` (Tukey's resistant line); `clmSlice`, `clmConvergence` (ordinal's `slice` and `convergence`, 1.48.0) |
| Mixed models (`/mixed`) | `lmer` (lme4: REML and ML, correlated and uncorrelated random effects, crossed and nested grouping factors; `fixef`, `vcov`, `VarCorr`, `ranef`, `logLik`, `AIC`, `BIC`, `REMLcrit`, `isSingular`), `lmerSummary`, `lmerContest` and `lmerAnova` (lmerTest: Satterthwaite's t- and F-tests, Type I/II/III ANOVA tables; likelihood-ratio comparison of fits), `glmer` (lme4: all glm families, Laplace approximation and adaptive Gauss-Hermite quadrature), `glmerSummary`, `glmerAnova`, `glmerPredict`, `lmerPredict`, `confintLmer`, `confintGlmer` (profile, Wald and parametric bootstrap), `simulateLmer` and `simulateGlmer` (with `newdata` and `newparams`), `bootMerLmer` and `bootMerGlmer` (lme4's `bootMer`); `clmm`, `clmmSummary`, `clmmVcov`, `clmmPredict`, `clmmAnova` (ordinal: cumulative link mixed models by the Laplace approximation or Gauss-Hermite quadrature, random slopes, crossed and nested terms); `coxme`, `coxmePredict`, `coxmeAnova` (coxme: Cox models with random intercepts and slopes, nested and crossed terms, the Laplace approximation of the integrated partial likelihood, R's sparse approximation); 1.48.0: lmer's `weights`, `offset`, `subset`, `control` and `start`, lmerTest's Kenward-Roger tests, `ranova`, `lsMeans` (`ls_means`) and `lmerStep` (`step`) |
| Estimated marginal means (`/emmeans`) | `emmeans`, `refGrid`, `contrast`, `pairs`, `emtrends`, `jointTests`, `regrid`, `emmSummary`, `emmConfint`, `emmTest` (emmeans: marginal means with weights, `at`, `by`, the contrast methods with tukey, scheffe, sidak, bonferroni, dunnettx, mvt and p.adjust's adjustments, the response scale of glm and transformed responses, joint tests with R's "(confounded)" rows, trends, multivariate responses of manova fits with `mult.levs`, bias-adjusted back-transformations, two-sided formulas such as `pairwise ~ A`, counterfactual (G-computation) grids) for lm, aov, glm, lmer (Kenward-Roger, Satterthwaite or asymptotic df: `kenwardRoger`) and glmer, and clm, clmm and polr (the modes latent, linear.predictor, cum.prob, exc.prob, prob, mean.class and scale), and coxph and coxme (the log hazard-ratio scale, hazard ratios), and metafor's fits with `emmprep` |
| Data files (`/io`) | `readSas`, `readXpt`, `readSav`, `readPor`, `readDta`, `asFactor` (haven: SAS `.sas7bdat`, SAS transport `.xpt` V5 and V8, SPSS `.sav`, `.zsav` and `.por`, Stata `.dta` of Stata 4 to 19 (formats 104 to 121; 1.37.0), with variable and value labels, user-defined and Stata's extended missing values, and dates as R holds them) `readCsv`, `readCsv2`, `readDelim`, `readDelim2`, `readTable` (base R's read.csv family: CSV, TSV and other delimited text with type.convert) and `readXlsx`, `excelSheets` (readxl: Excel `.xlsx`, with readxl's guess of the column types, `range`, `skip`, `na` and its warnings); from the file's bytes, synchronously, in browsers and Node; Japanese text in UTF-8, Shift_JIS (CP932) or EUC-JP, found automatically when the file does not declare it (a few broken bytes do not spoil the rest); broken CSV read as far as it goes, with warnings naming the lines (`strict: true` for R's behaviour) |
| Readable output (`/format`) | `format`, `print` (any result as text or Markdown, as easily as R's `print`: tests and fitted models in their own layout, everything else field by field), `toBlocks` (the language-neutral blocks for a renderer of your own, with `resolveText` for their words); English (`localeEn`, the default) and Japanese (`localeJa`), or a locale of your own; the results' warnings in the locale's language, and `translateWarning` for one warning (1.47.0); `report` (a result as a sentence in the APA style, for a paper, in the eight languages; 1.47.0); how they differ from R's print: [analysis guide 12](docs/guide/12-printing-results.md) |
| More languages for `format` (`/locales`) | `localeZh`, `localeKo`, `localeEs`, `localeDe`, `localeFr`, `localePt`: the words of `format` and `print` in Chinese (Simplified), Korean, Spanish, German, French and Portuguese (Brazil) (1.40.0; machine-translated and checked against jamovi's translations) |
| R code (`/r-code`) | `rCode`: the R code that computes the same as a call of rStats.js, for a report or to check a result in R, with `ref` for an R expression (a data frame, an earlier fit) in the place of an argument; where R would give another result it gives the reason instead of code. So far `glm` with a formula, `glmSummary`, `glmAnova`, `glmPredict`, `glmResiduals` and `coefci`, and the effect sizes of contingency tables (`binomCI`, `binomDiffCI`, `binomRatioCI`, `oddsRatio`, `diagnosticTests`, `goodmanKruskalGamma`, `kappa2`, `kappamFleiss`, `polychor`, `esH` and `esW2`) and the meta-analyses (`escalc`, `rma`, `confintRma`, `predictRma`, `regtest`, `ranktest`, `rmaMh`, `rmaPeto`, `metagen`, `metabin`, `metacont`, `metainc`, `metacor`, `metamean`, `metarate`, `metaprop`, `metainf`, `metacum`, `metabias`, `metareg` and `baujat`); the estimated marginal means `refGrid`, `emmeans`, `contrast`, `pairs`, `emmSummary`, `emmConfint`, `emmTest`, `emtrends`, `jointTests` and `regrid`; and the mixed models `lmer`, `glmer`, `lmerSummary`, `glmerSummary`, `lmerAnova`, `glmerAnova`, `lmerContest`, `lsMeans`, `ranova`, `lmerStep`, `lmerPredict`, `glmerPredict`, `confintLmer` and `confintGlmer` (1.51.0) |
| Multivariate analysis (`/multivariate`) | `mahalanobis`, `covWt` (`cov.wt`), `cov2cor`; `princomp` with `princompPredict` and `princompSummary`, `varimax` and `promax`; `manova`, `manovaSummary` (sequential MANOVA: Pillai, Wilks, Hotelling-Lawley and Roy); `lda`, `ldaPredict` (linear discriminant analysis); `cancor` (canonical correlation); `dist`, `asDist`, `hclust`, `cutree`, `kmeans` (cluster analysis); `silhouette` (cluster); `ckmeans` (Ckmeans.1d.dp: optimal one-dimensional k-means, 1.38.0); `classIntervals` (classInt: class intervals in all 14 styles, 1.38.0); `naiveBayes`, `naiveBayesPredict` (e1071: naive Bayes classifier, 1.38.0); `cmdscale` (classical multidimensional scaling); `ca`, `caSummary`, `caCoord` (correspondence analysis); `mjca` (multiple correspondence analysis); `sammon` and `isoMDS` (non-metric multidimensional scaling) |
| Time series (`/timeseries`) | `acf`, `pacf`, `ccf`; `arima`, `predictArima`, `arima0`, `ar`, `specAr` (`spec.ar`), `holtWinters`, `stl`, `decompose`, `tsFilter` (`filter`), `diffinv`, `boxTest` (`Box.test`), `supsmu` (stats); `forecastArima` (`Arima`), `autoArima` (`auto.arima`), `ets`, `forecast`, `meanf`, `naive`, `snaive`, `rwf`, `ses`, `holt`, `hw`, `thetaf`, `croston`, `stlf`, `stlm`, `mstl`, `tslm`, `cvLm` (`CV`), `boxCox`, `boxCoxLambda`, `ndiffs`, `nsdiffs`, `ocsbTest`, `accuracy`, `dmTest`, `tsCV`, `naInterp`, `tsoutliers`, `tsclean`, `fourier`, `easter`, `bizdays` and the other helpers (forecast); `adfTest`, `kpssTest`, `ppTest`, `poTest`, `jarqueBeraTest`, `runsTest`, `terasvirtaTest`, `whiteTest` (tseries); `fft`, `mvfft`, `nextn`, `convolve`, `kernel`, `kernapply`, `dfKernel`, `bandwidthKernel`, `specTaper`, `specPgram`, `spectrum`, `cpgram`, `armaAcf`, `armaToMa`, `acf2Ar`, `arimaSim`, `makeArima`, `kalmanLike`, `kalmanRun`, `kalmanSmooth`, `kalmanForecast`, `structTS`, `tsSmooth`, `tsdiag` |
| Smoothing (`/smoothing`) | `loess` (R's interpolated surface in one predictor, exact statistics) with `predictLoess`, `anovaLoess`, `loessSmooth` (`loess.smooth`); `smoothSpline` (`smooth.spline`) with `predictSmoothSpline` and `nknotsSmspl` (`.nknots.smspl`); `supsmu` (with weights and periodic x), `lowess`, `runmed`, `smoothEnds`, `tukeySmooth` (`smooth`), `ksmooth`, `isoreg`; the splines package: `bs`, `ns`, `predictBasis`, `splineDesign`, `interpSpline`, `periodicSpline`, `polySpline`, `predictSpline`, `backSpline`, `splineKnots`, `splineOrder`; `ppr` with `pprPredict` (projection pursuit regression) |
| Causal inference (`/causal`) | `match` (propensity score matching: `Matching::Match` with `ties = FALSE`, `replace = FALSE`; ATT, ATE and ATC, 1:M, caliper), `matchWeights` (`cobalt::get.w`), `weightit` (inverse probability weights: `WeightIt::weightit` with glm, cbps, ipt and ebal; ATE, ATT, ATC and ATO), `trimWeights` and `weightSummary`, `lmWeightit`, `glmWeightit` and `coxphWeightit` (outcome models with a variance that takes the estimation of the weights into account: `WeightIt::lm_weightit`, `glm_weightit`, `coxph_weightit`), `balTab` (standardized mean differences and variance ratios before and after: `cobalt::bal.tab`) and `tableOneSmd` (`tableone::ExtractSmd`); `mediate` (causal mediation analysis: `mediation::mediate`, quasi-Bayesian and bootstrap), `simSlopes` and `johnsonNeyman` (`interactions::sim_slopes`), `sobelTest`, `mediationMonteCarlo` and `moderatedMediation` (the index of moderated mediation) |
| Plot data (`/plot`) | the values R's plots draw, as rows for any plotting library: `survPlotData`, `cumincPlotData`, `rocPlotData`, `forestPlotData`, `funnelPlotData`, `netgraphData`, `qqPlotData`, `densityPlotData`, `boxplotData`, `ecdfPlotData`, `histPlotData`, `lmDiagnosticsData`, `coefPlotData`, `predictionBandData`, `acfPlotData`, `forecastPlotData`, `dendrogramData`, `biplotData`, `emmipData`, `emmPlotData`, `ordinalProbData`, `survTableData`, `coxphForestData`, `labbePlotData`, `baujatPlotData`, `blandAltmanPlotData`, `qccPlotData`, `cusumPlotData`, `ewmaPlotData` ([plotting the results](docs/plotting.md)) |

## Documentation

- [API reference](https://numero-uno-jpn.github.io/rStats.js/api/): every function with its options, results and an
  example (the examples are run by the tests; `npm run docs` builds it locally).
- [Statistical references](docs/references/README.md): the literature behind each function, shown on its API page.
- [R functions in rStats.js](docs/r-functions.md): the rStats.js name of each R function (`t.test` → `tTest`).
- [Guide for JavaScript developers](docs/guide-for-js-developers.md): R's way of writing an analysis (data frames,
  missing values, factors, formulas), with a worked example.
- [Analysis guide](docs/guide/README.md): common analyses with R and rStats.js side by side, in 15 chapters (comparing
  groups, models and estimated marginal means, ordinal responses, survival, meta-analysis, post-hoc tests and
  agreement, influence and contingency tables, smoothing, optimisation, spectra and state-space models, splines and
  ANOVA tables, and printing results: [how `format` and `print` differ from R's print](docs/guide/12-printing-results.md),
  counts with overdispersion and negative binomial regression, missing values with `naAction`, and sample size and
  power with a map from the menus of EZR and ReactiveStat).
- [Model formulas](docs/formulas.md): R's calls in a formula (`log()`, `poly()`, `ns()`, `Surv()`, ...) and safe
  prediction.
- [Plotting the results](docs/plotting.md): the plot data of `/plot` with Observable Plot and Plotly.js.
- [Migrating from jStat](docs/migrating-from-jstat.md): the replacement for every jStat function.
- [Differences from R](docs/differences-from-r.md), [accuracy](docs/accuracy.md) and
  [performance](docs/performance.md) (speed, bundle sizes, limits).
- [Reliability](docs/reliability.md): the checks in numbers (comparisons with R on designed and random data, line
  coverage, NIST's reference datasets), the known weak points and every wrong result found in a
  released version; [all fixes](docs/fixes.md).
- [rStats-CS](spec/rstats-cs/README.md): a language-neutral, machine-readable specification of every public function
  (JSON contracts checked against the TypeScript declarations; labels, option applicability, ranges and error conditions
  for building user interfaces; each field marked with where it came from and whether it was checked by running the
  library). In the repository only, not in the npm package.
- [rstats-ui](https://github.com/numero-uno-jpn/rstats-ui): an experimental companion package that generates settings
  forms for these functions from rStats-CS (labels and help in eight languages, a framework-neutral DOM renderer and a
  sample app).
- [llms.txt](llms.txt): how R code translates to rStats.js calls, for AI coding assistants (also in the npm package and
  at <https://numero-uno-jpn.github.io/rStats.js/llms.txt>).
- [Demo](https://numero-uno-jpn.github.io/rStats.js/demo/): every function in the browser, compared with R.

## Accuracy

Expected values are produced by R scripts in [`oracle/`](oracle) and stored in
[`test/fixtures/`](test/fixtures), so the test suite runs without R. A case passes if it matches
R, or if R is wrong there and rStats.js matches a high-precision value computed with Rmpfr or
gmp. In the far tails and for large parameters rStats.js is often more accurate than R, because
it computes exponents in double-double arithmetic. Details: [docs/accuracy.md](docs/accuracy.md).

## Differences from R

Most differences are cases where R loses accuracy or fails. The deliberate ones that affect
everyday use:

- `var` is called `variance`, because `var` cannot be a name in JavaScript.
- Indices are 0-based: `sampleInt(n)` returns `0..n-1` (R's `sample.int()` minus 1, from the
  same random stream), and pivots of `qr` and `chol` are 0-based.
- Signs of eigenvectors and singular vectors may differ from R (both are correct).
- All numeric fields and method names match. R's warnings are not printed by default, but every test, model and fit
  returns them in its result (`warnings`: R's text, each distinct warning once, `[]` when there are none). To print
  them as R does, set a handler, which receives each warning of a call once with the name of the function called:
  `setWarningHandler((message, source) => console.warn(source + ": " + message))`. A handler that throws plays the
  part of R's `options(warn = 2)`, and `setWarningHandler(null)` stops it.
- Input for which the result is not defined is an error, also where R returns NaN or a meaningless value (for
  example `mcnemarTest` on a table without discordant pairs, or `lu` of a matrix with NaN). The distribution
  functions (d/p/q/r) return NaN for invalid parameters, as R. See
  [the general differences](docs/differences-from-r.md#design-choice-general).
- A computation that would allocate more than 2^24 values in one array or run for more than about 10 seconds throws
  a RangeError before it starts; the exact tests suggest `exact: false`. R computes most of these however long they
  take. See [Limits](docs/performance.md#limits).
- Distribution parameters are not recycled as vectors.
- `lmer` and `glmer` return the exact optimum of their criterion, which lme4's optimiser approaches only to its
  tolerances, and do not emit lme4's convergence warnings. For `nAGQ > 1`, `glmer`'s log-likelihood is the true one
  (lme4 leaves out a constant).

Full list: [docs/differences-from-r.md](docs/differences-from-r.md).

## Using it in the browser

With a bundler (Vite, esbuild, webpack, Rollup), import named functions; unused functions are
removed. Approximate sizes after minification and gzip:

| Import | gzip |
|---|---|
| `pnorm` | 5.6 KB |
| `setSeed`, `rnorm` | 6.2 KB |
| `solve` / `svd` / `eigen` | 5.7 / 5.7 / 8.6 KB |
| `wilcoxTest` / `fisherTest` / `tTest` | 39.1 / 33.3 / 54.4 KB |
| `qbeta` / `pt` and `qt` | 48.5 / 45.2 KB |
| `glm` and `glmSummary` / `glm` with all its methods | 60.4 / 79.6 KB |
| `lmer` (from `/mixed`) / with `lmerSummary`, `lmerContest`, `lmerAnova` | 46.4 / 103.4 KB |
| `glmer` (from `/mixed`) / with `glmerSummary`, `glmerAnova`, `glmerPredict` | 71.1 / 98.9 KB |
| `polr` / `rlm` / `nls` (from `/regression`) | 70.2 / 31.3 / 18.8 KB |
| `clm` (from `/regression`) / with all its methods; `clmm` with all its methods (from `/mixed`) | 42.5 / 86.8; 89.4 KB |
| `coxme` with all its methods (from `/mixed`) | 72.4 KB |
| `rmaMh` and `rmaPeto` / `rmaMv` with its methods / `rmaGlmm` (from `/tests`) | 38.6 / 109.2 / 133.8 KB |
| the Conover and Nemenyi tests / `varRoc`, `covRoc` and `powerRocTest` (from `/tests`) | 61.4 / 30.1 KB |
| the influence diagnostics of lm and glm (from `/tests`) | 54.4 KB |
| `loess` with its methods / `smoothSpline` with its predictions (from `/smoothing`) | 59.5 / 10.7 KB |
| `nlm`, `nlminb` and `constrOptim` (from `/numerics`) / `mle` with its methods (from `/regression`) | 24.0 / 33.2 KB |
| `fft` and `specPgram` / `structTS` with `tsSmooth` (from `/timeseries`) | 8.1 / 19.9 KB |
| `bs`, `ns` and `interpSpline` (from `/smoothing`) / `free1way` with its summary, intervals and power (from `/tests`) | 8.0 / 81.2 KB |
| everything in the main entry point (`dist/rstats.js`) | 650.3 KB |
| everything in `/emmeans` | 178.9 KB |

(`npm run size` measures these.)

Each area is also a subpath export, for importing one area without the rest:
`@numero-uno-jpn/rstats/distributions`, `/tests` (hypothesis tests, `lm`, `confint` and
`predict`, and `glm` with its methods), `/linalg`, `/descriptive`, `/numerics` and `/special` (these six make up
the main entry point), and `/mixed` (`lmer`, `glmer` and their methods), `/regression` (`polr`, `rlm`, `nls`, `rq`,
`geeglm`, `glmnet`, `multinom`, `tobit`, `betareg`, ... and their methods), `/multivariate`, `/timeseries`,
`/smoothing`, `/causal`, `/plot`, `/emmeans`, `/io` (reading CSV and other delimited text, Excel, SPSS, SAS and Stata files), `/format` (readable output), `/locales` (more languages for it) and `/r-code` (the R code of a call); these last twelve areas are only available
this way, not from the main entry point.

Without a bundler, load the single-file build `dist/rstats.js` (one minified ES module with every
function of the main entry point, that is, all but those of `/mixed`, `/regression`, `/multivariate`, `/timeseries`,
`/smoothing`, `/causal`, `/plot`, `/emmeans`, `/io`, `/format`, `/locales` and `/r-code`; 495 KB gzipped) from jsDelivr, which serves each npm release:

```html
<script type="module">
  import { pnorm } from "https://cdn.jsdelivr.net/npm/@numero-uno-jpn/rstats@1.51.0/dist/rstats.js";
  console.log(pnorm(1.96)); // ≈ 0.9750021049
</script>
```

The functions are named exports with R's names, without a prefix such as `jStat.` or `_.`. To
keep them apart from other names, import the module as a namespace (`import * as rs from` the
URL above) and call `rs.pnorm(1.96)`, `rs.tTest(x, y)`. With a bundler, unused functions are
still removed (`import * as rs from "@numero-uno-jpn/rstats"`); from a CDN the whole file is
loaded either way. Nothing is added to `window`: to use the functions from other scripts or the
browser console, assign `window.rs = rs` yourself.

A page that needs only some areas can load the per-area bundles instead: `dist/distributions.js`,
`dist/tests.js`, `dist/linalg.js`, `dist/descriptive.js`, `dist/numerics.js`, `dist/special.js`,
`dist/mixed.js`, `dist/regression.js`, `dist/multivariate.js`, `dist/timeseries.js`, `dist/smoothing.js`, `dist/causal.js`, `dist/plot.js`, `dist/emmeans.js`, `dist/io.js`, `dist/format.js`, `dist/locales.js` and `dist/r-code.js` export the same functions as the subpaths above, and share their common code through
`dist/chunks/`, so loading two areas does not load that code twice. With its chunks, one area
transfers 38 KB (`special`) to 472 KB (`tests`) gzipped.

Use either `dist/rstats.js` or the per-area bundles on one page, not both: they are separate sets of modules, so a
page that mixes them loads the common code twice and has two random number states (`setSeed` from one does not seed
the generators of the other). The same holds for `dist/rstats.js` with `dist/mixed.js`, `dist/regression.js`, `dist/multivariate.js`, `dist/timeseries.js`, `dist/smoothing.js`, `dist/causal.js`, `dist/plot.js`, `dist/emmeans.js`, `dist/io.js`, `dist/format.js`, `dist/locales.js` or `dist/r-code.js`, which bring their own copy
of the common code. (Fits pass between the copies: an `lm` fit from `dist/rstats.js` can be given to `emmeans` from
`dist/emmeans.js`, from 1.23.0.)

Other npm-based CDNs work as well, for example `https://esm.sh/@numero-uno-jpn/rstats`. Release tags also contain
the build output (`dist/`), which is not on the main branch, but jsDelivr's GitHub route
(`cdn.jsdelivr.net/gh/...`) does not serve tags from 0.12.0 on: with the test fixtures, the repository exceeds its
size limit of 50 MB. Use the npm route above.

The browser build is tested in headless Chromium, both bundled and as `dist/rstats.js` loaded as
an ES module (`npm run test:browser`).

**Demo:** <https://numero-uno-jpn.github.io/rStats.js/demo/>. [`demo/`](demo) is a static page that loads `dist/rstats.js` and the area bundles from jsDelivr and exercises
every function, in one tab per area (distributions with plots, tests, models, survival, meta-analysis, multivariate
analysis, time series, causal inference, plot data, ...). Each form shows the equivalent R and JavaScript code for its inputs, and a "Compare
with R" tab checks curated examples against values printed by R (`source("examples.R")` runs them
all in R). To use your own build instead of the CDN, run `npm run build`, serve the repository root
with a static server (for example `npx serve .`) and open `/demo/?src=local`.

## Versioning

rStats.js follows Semantic Versioning (from 1.0.0; the 0.x releases before it could break in a minor version, as the
changelog lists). The public API is what the package root and its subpaths export,
with the documented names, arguments, options, result fields and their types.

- **Major** (breaking): removing or renaming an export, an option or a result field; changing a default or the shape
  of a result; throwing for an input that used to return a value, or changing the class of an error
  (`TypeError`, `RangeError`, `SyntaxError`, `Error`); a tighter computation limit; dropping a Node.js version that
  is still supported.
- **Minor**: new functions, options, overloads or result fields; accepting an input that used to throw; a looser
  computation limit; a value that changes because R (or the package followed) is wrong there and the new value is the
  correct one, recorded in [docs/differences-from-r.md](docs/differences-from-r.md).
- **Patch**: bug fixes, including values that move toward R or toward the exact result (changes in the last bits
  are not breaking), and changes to documentation.
- Not part of the API: error messages, the order of keys, the contents of `warnings` and `messages`, non-enumerable
  or undocumented fields, and files under `dist/` other than the entry points and the `dist/*.js` bundles. Where a
  new version of R changes its own values or random streams, rStats.js follows it in a minor version.
- Code that switches on result fields should allow fields to be added.
- A key of an options object that the function does not know is a RangeError (also in a nested object such as
  `optim`'s `control`), so a misspelt option cannot be ignored without a sign. A new option is therefore a minor
  change: the key it adds was an error before.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how the comparison with R works and the licensing
rules (no code from R or GPL packages). Notes on speed and the double-double arithmetic are in
[docs/performance.md](docs/performance.md).

## License

MIT. Numerical kernels are ported from SciPy's xsf, scipy.stats and C translation of QUADPACK
(BSD-3), Boost.Math (BSL-1.0), statsmodels (BSD-3) and the LAPACK reference implementation
(modified BSD), plus public-domain LINPACK, EISPACK, Cephes, QUADPACK and netlib code. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Sample datasets

> **Licensing notice:** The repository's MIT license covers the rStats.js software only. It does not automatically apply to the dataset files. Each dataset has its own license and provenance; use and redistribute each dataset only under its own terms. See the [dataset collection policy](datasets/README.md) and [catalog](docs/datasets.md).

The repository includes sample datasets for trying rStats.js. Dataset files are licensed separately from the library source.
