# Analysis guide

English | [日本語](../ja/guide/README.md)

Common analyses written in R and in rStats.js side by side, on R's example data sets. Every number shown is R's
(R 4.6.2 and the packages of the oracle image), and the tests check that rStats.js gives the same
(`test/guide01.test.ts` to `test/guide16.test.ts`). Readers new to R's way of writing an analysis may start with the
[guide for JavaScript developers](../guide-for-js-developers.md).

1. [Comparing groups](01-comparing-groups.md): the t-test, the analysis of variance and the adjustment for a
   covariate.
2. [Models and estimated marginal means](02-models-and-means.md): adjusted means, contrasts and their adjustments,
   rates and odds ratios, Kenward-Roger for mixed models.
3. [Ordinal responses](03-ordinal-responses.md): the proportional odds model, its assumption, the probabilities of
   the categories, judges as random effects.
4. [Survival analysis](04-survival.md): the risk table, hazard ratios, effects that change over time (`cox.zph`,
   `tt()`, `survSplit`), frailty terms and coxme, `tmerge`.
5. [Meta-analysis](05-meta-analysis.md): effect sizes and the random-effects model, Mantel-Haenszel and Peto, the
   binomial-normal model, moderators, three-level and multivariate models, publication bias.
6. [Post-hoc tests after rank tests, agreement and diagnostic accuracy](06-posthoc-agreement-diagnosis.md):
   Conover, Nemenyi and Dunn, Williams's dose-response tests, Scheffé's contrasts, Kendall's W, Bland-Altman, ROC
   curves compared and planned, control charts.
7. [Influence, contingency tables, principal components and two distributions](07-influence-tables-components.md):
   influence measures of lm and glm, `xtabs` and proportions, principal components with rotations, Mahalanobis
   distances, the two-sample Smirnov distribution with ties, the birthday problem.
8. [Smoothing](08-smoothing.md): loess, smoothing splines, running medians and Tukey's smoothers, kernel regression,
   the super smoother, isotonic regression.
9. [Optimisation and likelihood](09-optimisation.md): `nlm`, `nlminb` and `constrOptim`, `mle` with its profile
   intervals, self-starting nonlinear models, `polyroot`.
10. [Spectra and state-space models](10-spectra-state-space.md): periodograms and AR spectra, the cumulative
    periodogram, ARMA tools, structural time series and the Kalman filter.
11. [Splines, ANOVA tables, free1way and resistant methods](11-splines-anova-free1way.md): natural splines in models
    and interpolating splines, `model.tables` and `se.contrast` with error strata, `free1way` with its data and power,
    `medpolish` and Tukey's line, projection pursuit regression.
12. [Printing results](12-printing-results.md): `format`, `print` and `toBlocks` for any result, and where they
    differ from R's print (read it first if you come from R): which function to use, R's calls side by side, why the
    text is not R's, the options, English, Japanese and other languages, Markdown, the blocks for a renderer of one's
    own, the warnings in other languages and `report`'s sentences for a paper (its outputs are checked by `test/guide12.test.ts`).
13. [Counts: overdispersion and negative binomial regression](13-counts-negative-binomial.md): the Poisson model's
    overdispersion, quasi-Poisson, MASS's `glm.nb` with theta, rate ratios and their intervals, likelihood-ratio tests
    of terms, rates by emmeans, the estimators of theta.
14. [Missing values and naAction](14-missing-values.md): NaN as R's NA, `naRm`, tests and group labels with missing
    values, models under `naAction` "omit", "exclude" (padded residuals with `naResid`) and "fail".
15. [Sample size and power](15-sample-size.md): two means and two proportions by power.t.test, pwr and TrialSize,
    non-inferiority and equivalence, McNemar, survival with an accrual period and Cox models, correlation and
    repeated measures (WebPower), Simon's two-stage and the selection design, and a map from EZR's and ReactiveStat's
    menus.
16. [Which value is the event, and the order of groups](16-levels.md): the option `levels` (R's factor levels):
    the event of survival data and the case of a binomial response given by their labels, the control group of
    many-to-one tests, the rules, and the options that came before it (`roc`'s `levels`, `mediate`'s `treatValue`).

**The scale of the data.** Keep the data in units whose values are not extreme. When values reach about 1e±300, a
sum of squares or a higher power leaves the range of the doubles, and about 50 functions (`princomp`, `glmnet`,
`loess`, `arima`, `lmInfluence` and others) can return NaN, 0 or Infinity without an error, as R mostly does too;
others stop with an error. Data up to about 1e±75 are safe. Rescale such data (to units near 1, for example) before
the analysis ([D1405](../differences-from-r.md#note-linear-models-and-anova)).

See also [model formulas](../formulas.md), [plotting the results](../plotting.md) and the
[differences from R](../differences-from-r.md).
