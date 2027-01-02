# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

While the version is 0.x, a minor release (0.y.0) may contain breaking changes;
they are listed under **Breaking** for each release. From 1.0.0 the project follows
[Semantic Versioning](https://semver.org/).

## 1.52.4 - unreleased

### Fixed

- `refGrid`, `emmeans` and the functions on their grids: in a model with an interaction that has empty cells, a prediction for an empty cell is `NaN`. With a covariate asked for very far from the data (about 1e9 times their spread, `at: { x: [...] }`) it was a number without a warning. Whether a cell is estimable is now judged by the columns that take part in its relation only, and agrees with exact arithmetic in 230,000 cells of random designs.
- `lmer` with a random slope or several terms: the fit could end at a nearly singular minimum when a slightly lower one lay close beside it (seen once in about 280,000 random fits; the log-likelihood was 0.000025 lower and the predictions differed by 0.001). The search now also looks a little further from 0 along each standard deviation that is nearly 0.

## 1.52.3 - 2027-01-02

### Changed results

- `ppr`: `beta` is now in the unit of the response, as R's (it was that of the standardised response, so that R's values were `ys` times as large). Code that multiplies `beta` by `ys` should stop doing so, or ask for the earlier values with the new option `betaScale: "standardized"`. The result has the unit as `betaScale`; `pprPredict` takes both, also fits saved by earlier versions. Fits and predictions are unchanged.
- `predictRmaMv`: for an intercept-only model whose inner levels have variances of their own (`struct` "HCS", "UN", ...) and no levels given, the result was one prediction with `NaN` prediction limits. It is one prediction per level (per pair of levels with two such terms), as metafor's.
- `lsMeans`: a numeric covariate with only two values (such as a 0/1 dummy) was held at the middle of the two values instead of at its mean, as documented and as in lmerTest. The means, and with an interaction their differences too, were those of a balanced dummy.

### Added

- `pairedPropDiffCI`: the difference of two paired proportions (a 2 x 2 table of pairs, or two paired samples, as `mcnemarTest`) with Tango's (1998) score confidence interval. The interval agrees with McNemar's test without continuity correction about 0.

### Fixed

- `glmConfint`: on separated data (a group whose responses are all 1, or predictors that separate the responses completely or nearly) a limit could be `NaN`, infinite where the likelihood does have a limit, or finite where it has none. Such limits are now checked with fits that cannot stop short of the maximum (logit and log links).
- `lmerStep`: in a model with aliased columns (a factor beside its coarsening, such as the region of each site) the coarser factor got an F-test although the model without it is the same one, and the finer factor's degrees of freedom depended on the order of the terms. Each term is now tested against the model without it; a term that adds nothing has no test (`NaN`) and is kept, as in lmerTest.
- `metabias` (Egger, Begg, Peters) and `regtest` with `model: "lm"`: where all studies have the same effect there is nothing to test, but the rounding of the numbers was tested and could look like a significant asymmetry (p 0.003 for eight effects of 5.3). The statistic and the p-value are now `NaN`, as they already were for effects of 0.
- `jointTests` and `emmTest` with `joint: true`: with a covariate in large units the joint test of several rows lost the covariate's part, or the other rows, in the rounding. In `jointTests` the row "(confounded)" (models with empty cells) could be missing with a covariate in thousands, and had a wrong F with one near 1e8 (0.375 for 0.441). In `emmTest` the joint test of the means of 4 groups had 1 degree of freedom for 4 with a covariate near 1e12 (p 0.33 for 0.002). The means and the other rows were right. In units near 1 nothing changes.
- `jointTests` left out the row "(confounded)" where two factors have the same groups (each level of `h` is one of `g`, as in `y ~ x * g + h`), so that nothing showed that a part of the model, here the interaction, was not tested. The row is there now, as in R.
- `clm` with `scale`: where the likelihood has two maxima, the higher one could be found and then thrown away, so that the fit was the lower one in some orders of the rows (about 1 in 1,000 small data sets).
- `metaSubgroup`: with equal effects in one subgroup and `methodRandomCi: "HK"` its standard error is 0, and the random-effects test between the subgroups was `NaN` or a value as the rounding fell. It is always the value now (D1793); with two such subgroups it is `NaN`.
- `mauchlyTest`: where the measurements are linearly dependent (one the sum of two others, or few subjects with small whole numbers) the p-value could be `NaN`; W and the p-value are 0.
- `classIntervals` with `style: "box"`: where a fence fell on the smallest or the largest value itself, that break was infinite; it is the value, as in classInt.

## 1.52.2 - 2027-01-01

### Added

- `gamesHowellIntervals`: the differences of the group means with the simultaneous confidence intervals of Games and Howell, for groups with unequal variances. It takes the data as `TukeyHSD` does (`confLevel`, `levels`) and gives the same fields for every pair (`names`, `i`, `j`, `diff`, `lwr`, `upr`, `pAdj`), with Welch's degrees of freedom (`df`). The p-values are those of `gamesHowellTest`, so an interval leaves out 0 where its p-value is below 1 - `confLevel`.

### Fixed

- `multinom`: on separated data, where the likelihood has no maximum, a fit with group-specific slopes or nearly collinear columns could end with coefficients near 1e15 whose rounding made the likelihood look higher than it can be (a deviance of 26.06 where the least is 26.29), or stop short of the limit (54.62 for 54.01). Such fits are now repeated with orthogonal columns. They still come with the warning of separated data; fits that converge are the same as before.
- `glm` (binomial and Poisson families) on separated data: where the fitted means of a group went to 0 or 1, a column that only those rows determine could be left out during the iterations, with a coefficient of `NaN` and one residual degree of freedom too many, or the fit stopped far from the maximum (a deviance of 73.47 for 1.8e-8 in one case). Such rows now keep a small weight, as in R. Met mostly with the cauchit link (a deviance of 98.94 for 3.82 in one case): on random data sets of all families and links about 1 fit of 2,000 now ends at a lower deviance.
- `glmAnova` of one fit: a column that the fit leaves out as a combination of the others, computed with rounding (`x3 = x2 - x1`), could have a degree of freedom and a p-value in the table. Its row now has 0 degrees of freedom, as the fit.
- `glm`: a column computed as a difference of two others (`x3 = x2 - x1` with values near 1e5) is off from it by the rounding of the subtraction, and could pass for a column of its own: one degree of freedom too few, coefficients of 1e9 and most often no convergence. It is now recognised from its rows and left out, with a coefficient of `NaN` (as R's `glm` does in most cases). On 400 data sets made with such a column 18 were wrong; now all have the degrees of freedom of R.
- `rlm`: a column computed as a sum or difference of others with rounding (`x3 = x2 - x1` with values near 1e5 or more) could pass for a column of its own; the fit then gave meaningless coefficients and warned that it had not converged. It is now the error "'x' is singular", as for other collinear columns.
- `glmer` (binomial and Poisson families) on separated data, whose estimates are infinite: the fit could run for nearly a minute and then stop with "did not converge" (50 s for 40 rows in one case; now 0.3 s). It now gives the lowest point reached, with the warning that the data may be separated. So do the refits of `bootMerGlmer` and of `confintGlmer` with `method: "boot"`, which counted as failed: their intervals can now have very large limits, as R's.
- `nls`: some fits stopped with an error near the solution, where the steps came no nearer or where the rounding of the sum of squares hid the last decrease. On about 20,000 random data sets no fit is worse than with 1.52.1 and 4 more are solved.
- `glmer` on separated data (a level with one outcome only): the search could stop far below the maximum, by up to 3 in the log-likelihood, and take seconds. It now reaches it, in about a seventh of the time. The standard errors of the other coefficients are now those of the fit without the separated level (they were those of a fallback, off by about 1 % and more on small data).
- `geeglm` with one far value of a covariate: the fit could stop with "singular working information matrix" though the estimating equations have a solution. It is now also looked for by Newton's method. A fit that ran off to means near e^200 could be returned as converged, without a warning; the equations are now checked before a fit counts as converged.
- `lmer` with a random slope on a covariate with one far value: the fit could stop with "the minimisation of the criterion over theta did not converge" from one origin of the covariate and not from another. It is now also minimised in a way that allows for the rounding of the criterion.
- `coxZph` on separated data: where a coefficient goes to infinity the test stopped with an error of singular information. The column is now left out of the test, as R leaves out one with an `NA` coefficient, and the other columns are tested. The error is left where the data have no information on a test (R stops there too) or where the fit did not converge.
- `coxph` on separated data: a column that is a multiple of one left out could have a coefficient of 0 with a small standard error; it is now `NaN`, as in R.
- `coxph` on separated data: a coefficient could be `NaN` without a warning where its column lost its information during the iterations. The warning that the coefficient may be infinite is now given (R gives none).
- `polr` on separated data: whether it stopped with an error could depend on the order of the rows. It now gives the fit where the likelihood no longer rises, with the warning that some coefficients have no finite estimate. The data are tested for separation, and the warning is given for no others. Beside a row far from the others, a fit at its maximum could also be refused because of the rounding of its score.
- `arima` with missing values takes less than half the time on the slow fits (a season of 12, `method: "ML"`: 13.8 s to 6.1 s and 11.2 s to 4.5 s). Results can differ in the last digits, and in the coefficients where the likelihood is flat.
- `clmConfint` takes 20 to 35 % less time on average, and up to half on the slow fits (a scale part, limits that do not exist), with the same results to the last bit.
- `clm` with scale covariates (`scale`): the likelihood can have several maxima, and which one the fit came to could depend on the origin of the covariate. R's `clm` ends at the lower one there. The search is now made also in coordinates without origin or unit, and from halves of the rows. On 2,848 random data sets 22 fits are higher than with 1.52.1 and none is lower. Such a fit takes about 20 ms instead of 5.
- `glmer` with a covariate far from 0 (a mean of 1e5, with an outlying value) could stop with "the minimisation of the deviance did not converge", or above the minimum, in one order of the rows and not in another. Such covariates are now fitted on an orthogonal basis, which is also faster.
- `geeglm` on separated binomial or Poisson data could stop with "singular working information matrix" in one order of the rows and give a fit in another. It now gives the last point reached, with the warning that it did not converge, as R does.
- `arima` of a series far from 0 fitted without a mean (`includeMean: false`): where the search came to a unit root, the fit could stop with "non-finite finite-difference value" or "non-finite value supplied by optim", and the same series in another unit did not. It is now made in other units as well, and the highest of those fits is given. The highest likelihood of such a series lies beside a unit root, and the search often stopped below it; it now also starts from the fit of the differences with one AR term less, and gives the higher of the two fits.
- `epiSsequb`, `epiSsninfb` and `epiSssupb` with a total `n` that does not divide into the groups (an odd `n`, or `r` other than 1): the power was computed as for two means, with the treatment group as `r` times the rounded control group, and came out up to about 0.007 too high (`epiSsequb(0.5, 0.35, null, { n: 201, type: "equality" })`: 0.5877; now 0.5856, as epiR). It is now computed from the group sizes reported, and for equality from those before rounding, as epiR does.
- `rmaMv` of estimates that are all equal and far from 0: the residuals were rounding errors instead of 0, so that `QE` could be 5.7 or 22.7 (p = 0.03) for 13 estimates of 1000020000000000, depending on the order of the rows. It is now 0.
- `glmNb` of separated data whose `theta` goes to infinity stopped in some orders of the rows with "inner loop 1; cannot correct step size". It returns the Poisson limit, with its warnings.
- `clmm` with `link: "cauchit"` and `nAGQ` above 1: on about 5 % of random data sets with `nAGQ: 3`, and 1 to 2 % with 5, the fit ended on a peak that the quadrature has and the likelihood does not, without a warning: estimates far off (a slope of 0.33 for 0.53), far too small standard errors, and values that depended on the order of the rows. Such a fit is now made with the nodes spread by the expected information, as with the Laplace approximation since 1.52.1, and a warning says so unless an ordinary maximum is found from there.
- `clmm` with one random effect whose variance is nearly 0: the standard errors changed by several percent with the order of the rows, or were `NaN`. They are now computed with derivatives in the variance instead of its logarithm. The warning stays.
- `coords` and `ciThresholds` at `"best"` with `bestWeights`: the weights are read as decimals (0.4 is 2/5), so that thresholds that are tied are all returned; the binary value of 0.4 split some ties.
- The risk ratio and the hazard ratio had the same name in Simplified Chinese, Korean, Spanish, French and Brazilian Portuguese: in the texts of the forms (`spec/rstats-cs/locales`, 111 texts) and in the notes of seven references (`docs/references/references.json`).
- Simplified Chinese: one term each for the odds ratio (比值比), a link function (连接函数) and binary (二分类) in the texts of the forms, the notes of the references and a warning.

### Changed

- `rCode` (`fisherTest`, `binomTest`, `poissonTest`, `mantelhaenTest` with `exact: true`, `oddsRatio` with `method: "wald"`): a note (D1764) tells where R's two-sided p-value is larger because R also counts outcomes that are slightly more likely than the observed one (since 1.52.1 rStats.js does not). It is given only where this changes the p-value of the data given, and as a possibility where the data are an R expression or the distribution is too long to look at.

## 1.52.1 - 2026-12-31

### Fixed

- `ets` (and the functions that use it): on some series, found by fuzzing, the search of 1.52.0 stopped at a lower maximum of the likelihood than 1.51.1. The first step of the refinement could leave a good maximum for a lower one beside it, and a maximum narrower than the grid was missed. The refinement now begins between the neighbouring points of the grid, and the grid is halved around its best points. On 574 new random series no fit is lower than with 1.51.1 or 1.52.0; the fits take about a quarter more time than in 1.52.0 and a tenth of that of 1.51.1. On the search grid, points where a range is a single value (`beta` at the least `alpha`) were counted as different ones and took all the places for refinement, so that a higher maximum at `beta = alpha` or at the lower bound of `beta` was missed (17 ordinary values, model AAN: -17.068 for -16.813). The same held for the points added where the grid is halved (101 values, AAN: -387.510 for -387.359; R -387.464). The grid is halved in `phi` as well, and up to 12 of its minima are refined instead of 6.
- `clm`, `clmm`: a covariate with an observation far from the others (10002 typed for 2) gave standard errors of `NaN`, and in `clmm` could give wrong ones without a warning (0.17 of the right size in one case). The coefficients and the likelihood were right.
- `glmnet`: the automatic path of the binomial, multinomial and Poisson families went on after R's had ended. It now ends where R's does; the coefficients at each lambda are the same as before.
- `glmnet`, `cvGlmnet` (gaussian, binomial and Poisson): with columns of very different units and `standardize: false`, or with nearly collinear columns, a fit could run for minutes or end with a lambda not converged. The coefficients that are not 0 are now also solved for directly (Jin, Lorenz and Schiffler 2009), and convergence no longer depends on the units of the columns. Other coefficients change only within the tolerance. `family: "multinomial"` and `"cox"` are as before.
- `structTS`: "L-BFGS-B needs finite values of 'fn'" on ordinary series, where the search tried variances of 0.
- `structTS`, `naKalman`: the search goes on to the maximum where the likelihood is nearly level; it could stop up to 0.2 below it, as R's does. The last search now uses the exact derivatives of the likelihood (Koopman and Shephard 1992) and takes Newton steps in a trust region (Moré and Sorensen 1983). On random data a fit takes about 15% less time than in 1.52.0.
- `structTS`, `naKalman`: the log-likelihood carried rounding of the large prior variance of the states, up to 2e-5 in seasonal models, which also kept the search from ending. The first observations are now filtered in square-root form (Kaminski, Bryson and Schmidt 1971), and the value is right to about 1e-12.
- `omega` with three or more factors: where the factors are nearly uncorrelated, the fit of the general factor to their correlations stopped short of the minimum (`omegaH` 0.170 for 0.206 in one case; psych's stops there too), or at one of several minima that was not the lowest. The tolerance is now relative to the size of the correlations. With any number of factors, a better minimum that the search had found was left aside where the gain was small in absolute terms, though not in relative ones (a residual sum of squares of 3.22e-5 for 3.07e-5).
- `smoothRoc` with a fitted density: a class whose values are all equal is the error it was meant to be also where their logarithms differ by rounding (`density: "lognormal"`).
- `smoothRoc` with a fitted density: a warning where the density of a class falls on one point of the curve, as beside an observation far from the others (10000 among values near 2). The area then means nothing (0.0009 where the two fitted distributions give 0.24; pROC gives 0.5, without a warning). The values are as before.
- `clmm` with `link: "cauchit"` and the Laplace approximation: on about 9% of random data sets the fit ended on a peak that the approximation has and the likelihood does not, with a log-likelihood several units too high, estimates that depended on the order of the rows, and at times standard errors of `NaN`. Such a fit is now made with the expected information in the approximation, and searched from there for an ordinary maximum of the approximation; without one, the fit with the expected information is given with a warning. Other fits are the same as before.
- `clm`, `polr`, `clmm` with the cauchit link: the likelihood can have several maxima, and with an observation far from the others the search ended on a lower one in about 1 of 10 random data sets (a log-likelihood of -62.41 for -50.11 in one case; R's `clm` ends there too). It is now also begun from fits to half of the rows (in the way of Peña and Yohai 1999), and the highest maximum is kept, unless `start` is given.
- `glm` with `family: "binomial"` (or quasibinomial) and the cauchit link: the same, on about 5% of random data sets with an observation far from the others (a deviance of 82.14 for 78.76 in one case; R's `glm` ends there too).
- `glm`, `clm`, `polr` with the cauchit link and at most 100 rows: the search also begins from fits to 40 samples of the rows (in the way of Wood 2001). In small tables, above all with a factor, the starts above still missed the highest maximum in about 1 of 200 random data sets (a deviance of 40.40 for 31.14 in one case, which R's `glm` finds); it is now found in most of these. Such a fit takes 10 to 30 ms more. With `maxit` below 25 `glm` makes the one search, as R.
- `glm`: with a column that is a combination of the others and separated data, the rank could change during the iterations by rounding, with coefficients of 1e10, one residual degree of freedom too few, or no convergence at a deviance of 487.03 for 436.16. A column that is a combination of the others in every row now stays left out. With the cauchit link, where the first fit ran off and had lost a column, a better fit from another start was left aside (four groups, two of them all 0: a deviance of 23.16, not converged, for 14.37).
- `clmm`: the search is made in units of the standard errors that the fit without random effects gives. With an observation far from the others it could go to a slower method, and take ten times as long. On random data a fit takes about 20% less time than in 1.52.0.
- `clmm` with `nAGQ` above 1: beside an observation very far from the others the last steps could stop short of the maximum, with a standard error off by 3% in one case.
- `smoothSpline`: x values that are nearly equal are now made one value in bins of width `tol` about the mean, as in R. They were made one where they lay within `tol` of the smallest, which could give one unique value more or less.
- `multinom`: with a far outlier among the values of `x` in a model with `x` and `x^2` (or `x` times a factor), the fit could stop short of the maximum and report convergence without a warning (a deviance of 104.45 for 103.02). The steps now come from a least-squares problem solved by a QR decomposition that keeps the small rows accurate. Other fits are the same as before.
- `rlm`: standard errors were wrong with nearly collinear columns, such as the product or the square of covariates far from 0 (2,147,864 for 3,033,587 in one case; the coefficients were right). They now come from an orthogonal basis of the weighted columns.
- `geeglm`: standard errors were off by up to 1% with a product or a square of covariates far from 0 (x1 near 2000 and x2 near 1000; R's are off there too), and the CIC and QIC of `geeQIC` were wrong altogether (a CIC of 124, or negative, for 3.2). The fit is now made in an orthogonal basis of the columns. Coefficients and other results change only within the convergence tolerance.
- `multinom`: the warning of separated data (no maximum of the likelihood) is now decided from the data themselves (Albert and Anderson 1984). It was missing on many such data sets, as where a category of the response does not occur in a group, and `converged` was true; and it was given on some data with a far outlier whose maximum exists. The estimates are the same.
- `factanal`: where the search from the default start broke off, the function stopped with "unable to optimize from this starting value". It now tries other starts, unless `control.start` is given. Where the likelihood is nearly level the search now goes on to the maximum; a uniqueness could be off by more than 0.001, as R's is by default (on about 0.5% of random data sets). In a model with no degrees of freedom (three factors of six variables) only the maximum beside the default start was sought, as in R; about 1 in 10 of such random fits had a higher one (a criterion of 0.1451 for 0.1552). A search that had used up its 100 iterations counted as failed; it now goes on.
- `lmer` (and what refits it: `ranova`, `confintLmer`, `lmerStep` and others) and `timeROC` with `weighting: "aalen"` stopped with "Maximum call stack size exceeded" from about 125,000 rows, and `format` on an object that holds as many tables. They now work with any number of rows. The search for other maxima in the mixed models, `rmaGlmm` and `wilcoxTest` had the same form and were changed too. The results are the same as before.
- `fisherTest`: a table with two rows and thousands of columns (2 x 2,000) stopped with the same error. It is now computed; a table that would take too much work or memory is the error that says so.
- Formulas: a sum of thousands of terms stopped with the same error, and now works up to about 16,000 terms. An expression nested more deeply than can be read (over 1,000 parentheses or calls within one another) is now an error that says so.
- `emmeans` (and the functions with its options): one value in `at` that is not in an array (`at: { x: 0.5 }`) was an unclear error; it is now taken as one value, as in R.
- `geeglm`: a robust standard error could be `NaN`, or 1e8 for 1 to 10, where a group is a single cluster fitted exactly (its true value is 0) or where the data are separated, because the variance came out below 0, or as a difference of very large numbers, by rounding. The covariance is now a sum of squares over the clusters. The coefficients are the same; other standard errors change by rounding only.
- `step`, `stepAIC`: without a `scope` the default direction was `"both"`, where R's is `"backward"`, so that a term already dropped could come back and the model chosen differ from R's. With a `scope` of a lower formula alone no term is added any more, as in R. Give `direction: "both"` for the search as it was.
- `emmeans` and what is computed from its grids (`contrast`, `pairs`, `emtrends`, `jointTests` and others), for `lm` and `glm`: with a covariate far from 0 for its spread (near 1e6 with a spread of 0.1) standard errors were off by up to 0.4%, and the p-values with them; R's are off there too. They are now computed from the triangular factor of the fit and not from the entries of its inverse. On 118 random fits of this kind the largest relative error went from 4e-3 to 5e-7. The estimates are the same.
- `arima` with `xreg` (method `"CSS-ML"`, the default): where the first value of a regressor was far from the others (3710 among values near 37), the conditional sum of squares, which leaves the first innovations out, could lead the search far from the maximum (a log-likelihood of -599.68 for -357.32, with a warning and a standard error of `NaN`). The search is now also made from the starting regression, where method `"ML"` begins. Without `xreg` too, a fit can end at a higher maximum than before (4 of 2,082 random series, by up to 7.4; none lower); the candidates of `autoArima` are the same as before.
- `rmaMv` with a correlation (`AR`, `CS`, `UN` with two levels and others): a fit that ended at a correlation of 1 or -1 could miss a higher maximum close to it (a log-likelihood of -21.322 at 1 for -21.113 at 0.966). The neighbourhood of the bound is now searched too. Other fits are the same as before.
- `fisherTest`, `binomTest`, `poissonTest`, `mantelhaenTest` with `exact: true`, `boschlooTest`, and the exact p-values of `oddsRatio` and of the power of McNemar's test: outcomes up to 1e-7 more likely than the observed one were counted in the two-sided p-value, as in R, which in rare cases moved it across 0.05 (0.0525 for 0.0430 with `[[82, 83], [177, 260]]`). Fisher's and the Mantel-Haenszel test now compare close probabilities in whole numbers, without a tolerance, except with an odds ratio other than 1 and in very large tables; there and in the other tests the tolerance is 1e-11, only for rounding. Outcomes exactly as likely still count. In those cases the p-value is smaller than R's (D1764).
- `nls`: "step factor reduced below minFactor" or "singular gradient" from a start far from the solution, on about 1 in 3,000 random data sets where R's `nls` has a result. The fit is now tried again with R's rule for the length of the steps, not more than twice the last one. Fits that succeeded are unchanged.
- `glmNb` with `link: "sqrt"`: "inner loop 2; cannot correct step size" where a fitted mean is 0 at the maximum, as in a group whose only count is 0.
- `geeglm`: "singular working information matrix" where geepack has a result, on about 1 in 200 random data sets. The steps could pass far beyond the solution, and are then tried again shorter; and the fit with the independence correlation, needed for QIC only, stopped the whole where it has no solution (a group whose counts are all 0). Now only `geeQIC` is `NaN` then, with a warning. Separated data and constant responses are still an error.
- `lmCooksDistance`, `lmRstandard`, `lmRstudent`, `lmInfluenceMeasures`: a row alone in its factor level has leverage 1, and these are `NaN` for it. In about 1 in 2,000 random data sets the leverage came out as 1 - 4e-15 by rounding, with values like 5e-36.

## 1.52.0 - 2026-12-29

### Changed

- `ets` (and `holt`, `ses`, `hw`, `stlf`, `forecast` and others that use it), for additive or multiplicative errors with an additive or no trend and an additive or no season: another search. The initial states are solved for at given smoothing parameters (De Livera, Hyndman and Snyder 2010, section 3.1) and only the smoothing parameters are searched. On random series the fits take an eighth to a twentieth of the time on average, and end below the best known likelihood less often (by 0.001 or more in 2 of 408 new series, 19 before). Results change in the last digits on many series, and more where the search stopped short before. Models with a multiplicative season or trend are searched as before.

- `arima` (and `forecastArima` and others that use it): with 1 to 5 MA terms (3 with a seasonal part), also with differencing and a seasonal part of P and Q up to 1 (a seasonal AR term up to period 24), and without fixed values or `init`, the higher of several maxima of the likelihood is sought, by a search over the MA part (and the seasonal AR term) alone. 1.51.1 stopped at a lower one in 59 of 275 random series without and 30 of 165 with a seasonal part or differencing, now in 8 and 6 (with regressors, missing values or 4 or 5 MA terms: 54 of 329, now 4 of 304); R stops there too, so results differ from R's on such series: the log-likelihood is higher, also by R's own likelihood. Such a fit takes 1.5 to 2 times as long, with 4 or 5 MA terms up to 6 times (long series are fitted from the usual start alone there: above about 1,000 values with 5 terms). `autoArima` chooses and fits as before.

- `holtWinters`: the smallest of several minima of the sum of squares is sought, from a coarse grid of the smoothing parameters. 1.51.1 stopped at a higher one in 3.5% of 12,587 random series, now in 0.3%; R's `HoltWinters()` stops there too, so results differ from R's on such series, with a smaller sum of squares. Other results are the same. About 1 ms a fit for 0.4.

- `factanal`: the highest of several maxima of the likelihood is sought, also from starts with one uniqueness at its lower bound (unless `control.start` is given). 1.51.1 stopped at a lower one on 66 of 2,514 random data sets, now on 1; R's default stops there too, so the loadings, uniquenesses and test differ from R's on such data. Other results are the same. A fit takes about 7 ms for 0.7 with 5 to 12 variables, 0.2 s for 15 ms with 30.

- `nls` with a self-starting model and no `start` (and `getInitial`): the smallest of several minima of the sum of squares is sought, from a grid of the parameters of the shape alone, the others being a linear regression there (Golub and Pereyra 1973). On 3,468 random curves 1.51.1 stopped at a larger one in 199 (all but 2 of them `SSweibull`) and with an error in 849 (mostly `SSbiexp`), now in 96 and 670; R's own starts do so too. The 96 are rising `SSweibull` curves, for which only `pwr` of the sign of the first fit is looked at: with the other sign the sum of squares is smaller, but `Asym` would be the value at 0. A fit takes about 16 ms for 7.
- `glmnet` and `cvGlmnet` (gaussian, binomial and poisson): 10 to 20 times as fast (a path of 100 lambdas on 400 rows of 19 columns 0.03 s for 0.46), by the updates of Friedman, Hastie and Tibshirani (2010). The coefficients are the same to about 1e-9.
- `glmer`: about 2.5 times as fast on random data (2,000 rows with a random slope and a second factor 3 s for 12). With the logit link of the binomial and the log link of the poisson an evaluation starts from the last conditional mode, the only one there is; and a search from a further start ends where it comes to the maximum already found. The estimates are the same to about 1e-11, but for separated data, which have none. `lmer` with a random slope takes about half the time, with the same results.
- `clmm`: two to five times as fast. The gradient of the Laplace approximation is computed by its formula, and the Hessian from its differences, where both were differences of the log-likelihood. The log-likelihood is the same; standard errors move by at most about 4e-5 of their value.
- `smoothSpline`: about 40 times as fast (2,000 points 13 ms), by the banded factor and the entries of its inverse within the band (Hutchinson and de Hoog 1985). At a given `lambda` or `spar` the fit is the same to about 1e-13; where `spar` is searched for, the search can stop elsewhere within its tolerance. `lowess`: about three times as fast.
- `structTS` (and `naKalman`): without `init`, `fixed` and `optimControl`, the variances of a higher maximum of the likelihood are looked for from a grid of their ratios, and each standard deviation is moved in units of its own size. On 2,257 random series the log-likelihood was more than 0.01 below the highest one found on 9 (155 before). Takes 2 to 3 times as long (D1718).
- `smoothRoc` with the logistic or Cauchy density: the location and scale of largest likelihood also beside one very far observation.
- `omega`: the smallest of several minima of the minres fit, from starts with each uniqueness at its bound in turn, as `factanal` (at most 12 starts; 60 variables 0.5 s for 0.04) (D1719).
- `loess`: about five times as fast on 1,000 or more points (the residual degrees of freedom from traces of small matrices); the results agree to 3e-14. `rq` and `cmdscale`: a fifth to a third less time, with the same results.
- `fisherTest` for tables larger than 2 x 2: a third of the time. `arima` on long series (5,000 values): a quarter. The results are the same.

### Fixed

- `rmaMv` with three or more variance components and at most 40 estimates could stop at a lower maximum of the likelihood, by up to 0.7 in 2 of 458 random fits with an outlier; the standard error of one was 0.53 for 1.62. Up to six components. Such fits take longer (three components 9 to 14 ms on average, four 11 to 36 ms).
- `ets`: a series that a model fits exactly (1, 2, 1, 3 repeated, with `"AAA"`) gave the error "no model able to be fitted".
- `dunnettTest`, `glhtDunnett`, `kwManyOneConoverTest`, `kwManyOneDunnTest` and `manyOneUTest`: the p-values are computed about 25 times as fast (1.5 ms for 41 with three groups), by the trapezoidal rule (Trefethen and Weideman 2014). They are the same to 12 digits, except some below about 1e-90, which were far too small (1e-194 for 1.6e-131). With one group far larger than the others (n / (n + control) above 0.999) the gain is smaller or none.
- `arima`, `autoArima` and the functions that use them, and `structTS`: a shorter Kalman filter. On 240 monthly values `arima` with a seasonal part takes a fifth to a third of the time, `autoArima` 5.5 s for 35 and `structTS` 0.08 s for 1. The results are the same up to where the search stops.
- `glmnet`: with `fdev: 0`, and where every coefficient is 0, a path no longer ends early by the rounding of the deviance ratio, which is 0 for the null model (was up to 1e-16).

## 1.51.1 - 2026-12-28

### Changed

- `rCode` (`/r-code`) knows every public function, not only 64: the tests of means, ranks, proportions and correlations, linear and other regression models, survival, time series, multivariate and causal analyses, smoothing, distributions, power, linear algebra, tables of data, readers of files and the rest. 871 of the 947 functions give R code; the code of 3,089 calls was run in R 4.6.2 and its results compared, and so were about 6,700 calls with mixed settings. For 70 functions, such as the data of plots and readable output, R has nothing equivalent; for 6 (`glmConfint`, `trimfill`, `ppr`, `pprPredict`, `bootTTOST`, `powerStratify`) its result differs.
- `rCode`: a new reason in `unsupported`, `"not-in-r"`: R has nothing that computes the same. `"function"` now means only that rStats.js has no function of that name. A new code in `notes`, `"random"`: the result depends on random numbers.
- `rCode("coefci", …)`: `vcov` is written: a matrix, or the result of `vcovHC` or `vcovCL` in R as `ref("v")`.

### Fixed

- `rCode("glmAnova", …)` with `dispersion` and no `test`: the code names the test, `test = "Chisq"`. For a negative binomial family with a fixed theta and no `test`, a note says that R gives the table without a test.

No calculation changed.

## 1.51.0 - 2026-12-27

### Added

- `/r-code`, a new entry point: `rCode(name, args)` gives the R code that computes the same as a call of rStats.js, for a report or to check a result in R. `ref("data")` puts an R expression in the place of an argument. The result has the lines to run before (`setup`, such as `factor()` for the option `levels`), the call, the packages, and in `notes` where R can differ for some data; where R would give another result, `call` is null and `unsupported` says why. So far for `glm` with a formula, `glmSummary`, `glmAnova`, `glmPredict`, `glmResiduals` and `coefci`, and for the effect sizes of contingency tables `binomCI`, `binomDiffCI`, `binomRatioCI`, `oddsRatio`, `diagnosticTests`, `goodmanKruskalGamma`, `kappa2`, `kappamFleiss`, `polychor`, `esH` and `esW2`, and for the meta-analyses `escalc`, `rma`, `confintRma`, `predictRma`, `regtest`, `ranktest`, `rmaMh`, `rmaPeto`, `metagen`, `metabin`, `metacont`, `metainc`, `metacor`, `metamean`, `metarate`, `metaprop`, `metainf`, `metacum`, `metabias`, `metareg` and `baujat`; the estimated marginal means `refGrid`, `emmeans`, `contrast`, `pairs`, `emmSummary`, `emmConfint`, `emmTest`, `emtrends`, `jointTests` and `regrid`; and the mixed models `lmer`, `glmer`, `lmerSummary`, `glmerSummary`, `lmerAnova`, `glmerAnova`, `lmerContest`, `lsMeans`, `ranova`, `lmerStep`, `lmerPredict`, `glmerPredict`, `confintLmer` and `confintGlmer` (not for the methods whose limits R finds by a coarse search, such as the mid-p of `oddsRatio`, its default; the code of a meta-analysis tells R to estimate tau^2 as exactly as rStats.js, and that of a mixed model takes lme4 to the optimum; the profile intervals of `confintLmer` and `confintGlmer`, which R interpolates, have no code, the Wald and bootstrap ones have); the code was run in R 4.6.2 and its values compared.

### Fixed

- `ets`: models with multiplicative errors (`"MAN"`, `"MAM"` and others) on a series with an outlier far above its neighbours often stopped at a lower likelihood than the best (by 0.25 or more in 45 of 252 random series; most of them now reach it), or gave an error. More starting values are tried on such series, which take longer: about twice as long with a period up to 7, three times with a period of 12 or 24 (a few seconds for one model there, and more for the choice among all). A peak that comes back every season does not count as an outlier. Other series are not affected by this change. Found by comparing with R on random data.
- `ets`: the search could stop just short of the best likelihood where smoothing parameters are at a bound (`"MAA"` and `"MAM"` above all; by 0.001 or more in 13 of 324 random series, now 1). The initial states are now optimised once more at the end; a fit that does not gain is unchanged.
- `ets`: a maximum of the likelihood where every smoothing parameter is near its lower bound could be missed (by 0.25 or more in 10 of 464 random series, none of them now). One more starting value: fits take 15 to 25 % longer, with a period of 12 or more nearly twice as long.
- `corTest` with `method: "spearman"` and `continuity: true`: where the correction takes a rho just below 0 above it, the two-sided p-value is 1, as R's; it was a little less (0.986 for 7 pairs with rho = -0.009). Found by comparing with R on random data.
- `emtrends` with a covariate that a formula of `covReduce` predicts: the slopes are those at the predicted values, as emmeans; they were taken at the covariate's mean (for `log(x)` in one example 2.15, now 2.10), and other predicted covariates moved with the variable of the trends. With `nuisance` too, such a formula for the variable of the trends is an error (the slopes were wrong).
- `refGrid` with a formula of `covReduce`: the table shows the predicted values, not the mean. Means at the values of such a covariate (`emmeans(fit, "x", …)`, `by: "x"`) are an error, as in R.
- `contrast` and `pairs` with `simple` and `combine: true`: `adjust: "tukey"` is changed to `"sidak"`, with emmeans' note, since the family is no single set of pairwise comparisons (p 0.437, now 0.287 in one example); with `simple: "each"` and one variable `combine` was ignored.
- `emmSummary`, `emmConfint` and `emmTest`: a `by` variable that is not in the grid is an error, as in R; it was ignored, or gave a wrong table. Calls that passed such a name now stop.
- `emmeans`, `refGrid` and the others with that option: `nuisance` takes one name as a string too, as in R; it was an internal error.
- `lmer` and `glmer` with `subset` and `poly()`, `ns()`, `bs()` or `scale()` in the formula: the bases are those of all the rows, as in R, where the subset is taken after the calls; they were made from the rows of the subset. The coefficients and their standard errors change and, for `ns()` and `bs()`, whose knots move, the fitted values, means and trends too (the fitted values of `poly()` and `scale()` are the same). A missing value outside the subset is an error for `poly()`, as in R. For the former values leave out the rows in the data instead.

## 1.50.0 - 2026-12-27

### Added

- `lmWeightit`, `glmWeightit` and `coxphWeightit` (`/causal`): the outcome compared with the weights of `weightit`, with a variance that takes into account that the weights were estimated (WeightIt's `lm_weightit()`, `glm_weightit()` and `coxph_weightit()`, `vcov = "asympt"`), or with the weights taken as fixed (`vcov: "HC0"`). For the gaussian, binomial and quasipoisson families and the Cox model, and for every method and estimand of `weightit` with the logit link, stabilised weights too. Trimmed weights and those of another link are an error with `"asympt"`. The linear and generalised linear models agree with WeightIt 2.1.0 and 2.2.0 to about 1e-8. The `"asympt"` standard errors of the Cox model agree with WeightIt 2.2.0; those of 2.1.0 are about 1 % apart, an error of its derivative of the score in the weights that 2.2.0 corrected (docs/differences-from-r.md).
- `weightit`: the result has a field `estimation` (the design and the coefficients of the model of the weights), which those functions use; `trimWeights` sets it to null.
- `survfit`: the option `cluster` (arrays and formula), for the robust variance summed over clusters such as matched sets, as R's `survfit(cluster = )`.

### Changed

- Faster on long vectors, with the same results: `mean`, `variance`, `sd`, `cov`, `cor`, `tTest`, `onewayTest` and the functions that use their sums take a half to a quarter of the time (100,000 values; from 64 values on). The double-double sums run as four partial sums, and the checks of the arguments and of missing values take fewer passes.
- `mean` and `sum` of 64 values or more are faster with the same results (100,000 values: `mean` about 6 times, `sum` about 3 times): the values are cut in two parts that plain additions sum exactly or nearly so, and the double-double steps remain where that does not settle the last digit.
- `variance`, `sd`, `cov`, `cor`, `tTest`, `onewayTest` and the other functions that take group means and variances are faster in the same way on samples of 64 values or more (about 1.4 to 3 times at 100,000 values), with the same results.
- Faster on long data, with the same results: `wilcoxTest`, `rank` and what ranks or sorts more than 512 values (about 2.5 times, for most distributions), and `lm`, `aov` and the functions that fit with them (about 1.6 times).

### Fixed

- `glm` (and the functions that use it): with a row whose fitted mean is almost 0 or 1 and whose response is far from it (an outlying covariate, a small weight, separated data), the iterations could stop with the error "inner loop 1; cannot correct step size" or with "non-finite coefficients" and `converged: false`; now they go on to the fit, as R's. Other fits are the same.
- `arima`: some fits stopped with "the eigendecomposition did not converge" (seasonal models, about 1 in 50,000 of ordinary data) or "non-finite finite-difference value" (a series that changes seldom).
- `ets` (and `holt`, `hw`, `stlf`, `forecast` that use it): with a trend, the fit could stop at the lower of two maxima of the likelihood, with a small `beta`, and another model was then chosen (cyclic series above all: about 3 in 10 of simulated ones). The search has further starting values now, and takes 1.4 to 2.6 times as long. `beta` fixed above 0.9 (and `gamma` or `alpha` close to its limit) is fitted instead of the error "no model able to be fitted". So are models with multiplicative errors after a large outlier; with a trend they start from the best model without it too.
- `nls`: a fit that had reached the solution to about 8 digits could end in the error "step factor reduced below minFactor" (rare, long data).
- `multinom`: on separated data with a very large value the coefficients stopped halfway, with a deviance far above the limit; the warning is as before.
- `minRootModulus`: where the last coefficient is far below the others, the smallest root was off by up to 1e-4 (0 for a last coefficient of about 1e-20 or less).
- `eigen` of a matrix that is not symmetric: the iteration could go on without converging; it now takes further exceptional shifts.
- `rqSummary` with `se: "rank"`: the error "rank inversion: the path of the test could not be followed" for some data with ties, and for a response that is constant or fitted exactly; the limits are now given.
- `loess` (and `loessSmooth`): where values of x are repeated often, the cells of the interpolated surface were not R's and the fitted values differed (up to 23 % of the range of y in random data, usually far less). They are now R's (D0906).
- `smoothSpline`: where the curve goes through nearly all points (df near the number of unique x), GCV and CV were rounding, often far too small, and such a fit was chosen in place of the true minimum. They are now computed without the loss of digits there. With a knot at every x (fewer than 50 unique x values, or `allKnots: true`) it is also faster with many knots.
- `lda`: a combination of variables that is almost collinear within the groups was left out up to a slightly larger spread than R's (by `sqrt((n - 1) / (n - g))`), with other singular values as the result; the edge is now R's.
- `multinom`: with a covariate that has a far outlier and its square, the iterations could stop before the maximum, with standard errors up to 10 % too small and a wrong warning that the maximum does not exist.
- `coxph`, and `survfit` on its fit: a covariate with one value within every risk set (a variable of the strata, for example) has no estimable coefficient, but for values such as 0.2 and 0.3 the result was 0 with a standard error near 1e9, and the curves had standard errors as large. It is now always NaN, as for whole numbers, and the curves are right.
- `rq`: with many coefficients (about 12 or more on a few hundred rows, sometimes fewer with ties) the fit often stopped with "quantile regression vertex walk did not converge within maxit"; without a `maxit`, the interior point (`method: "fn"`) now takes over after 100 steps and the fit ends at a vertex as before. A `maxit` that is given is kept.
- `crr` with such a covariate could return a coefficient made of rounding (4.8 with a standard error of 0.57) and now always stops with "the system is exactly singular"; `coxme` could return Infinity and now names the covariate.
- `rma` where one or a few studies are far more precise than the others (by about 1e6 or more in the variances): the standard error of tau2 could be far too small or NaN, and `method: "DL"` could give a wrong tau2.
- `holtWinters` with `seasonal: "multiplicative"`: the error "L-BFGS-B needs finite values of 'fn'" for some series.
- Data far from 0 against their spread (timestamps, identifiers): `onewayTest`, `tTest`, `zTest`, `pairwiseTTest`, `TukeyHSD`, `tukeyTest`, `gamesHowellTest`, `tamhaneT2Test`, `scheffeTest`, `scheffePostHoc`, `dunnettTest`, `williamsTest`, `leveneTest` (about the means), `cohensD`, `hedgesG`, `tTOST`, `manova`, `scale`, `prcomp`, `princomp`, `ar` and `smoothSpline` rounded the means before subtracting them. For values a billion times their spread the statistics were off by about 1e-6, as R's still are; they are now those of the same data near 0 (D1710; claude-code-work #32). Other data give the same results, bit for bit.
- `format`, `print` and `translateWarning`: two warnings of `rmaMv` and one of `mcreg` stayed in English in the other languages.

## 1.49.3 - 2026-12-25

### Now an error

- `emmSummary`, `emmConfint`, `emmTest`: an unknown `crossAdjust` was accepted without a message where no p value is adjusted across groups (intervals only, one group, groups of unequal sizes, `joint: true`); now a RangeError.

- `loess`: `parametric` and `dropSquare` took a name or an index that is no predictor without a message; now a RangeError.

- `regtest(fit, x)`, `rma(escalcResult, x)` and `pageTest(matrix, x)`: an array in the place of the options was ignored; now a RangeError.

### Changed

- `arima` with the default `method: "CSS-ML"` no longer stops with "non-stationary AR part from CSS" (R's error): the maximum likelihood search then starts from points inside the stationary region.
- `nls`: a fit with an outlier or other large residuals ended in "number of iterations exceeded" though it was at the solution; where the Gauss-Newton iterations fail, the fit is now made again with Newton's steps. Fits that converged before are the same.
- `timeROCCompare` with `adjusted: true` and four or more times: about 1000 times faster (four times: 25 s to 0.02 s; seven: 1 s; ten: about 30 s; claude-code-work #29). The last two variables of each term are integrated in closed form and the others by a Gauss-Legendre rule. The adjusted p-values move by about 1e-6 of their value (1e-5 with eight or more times, or with correlations very near 1).
- Types: `ldaPredict` and `predictionBandData` take `newdata` as columns by name, and `lda` a `null` in `grouping` (the row is left out), as they already did at run time.
- `crossAdjust` of `emmSummary`, `emmConfint` and `emmTest`: its description says that it adjusts p values only and that confidence intervals do not change, as in emmeans. The results are the same.

- `confintGlmer` and `confintLmer` (`method: "profile"`) are 2 to 3 times faster, with the same limits (to about 1e-8 of the width of the interval).
- Dunnett's test (`dunnettTest`, `glhtDunnett`, `kwManyOneConoverTest` and the other comparisons with a control) and the `dunnettx` adjustment of emmeans: two-sided probabilities are found about 2 times faster, and with groups of equal size up to 16 times (one-sided, only with equal sizes). They are the same to rounding.
- `ar` with `method: "mle"` and `arima0` are faster (`ar` 1.3 to 2.6 times, most at high orders), with the same results to the last bit.
- `rmaGlmm` with `model: "CM.EL"`: about 3 times faster, from a more accurate conditional likelihood. The estimates change by less than 1e-5 of their standard errors.

### Fixed

- `smoothSpline`: with some numbers of distinct x (58, 64, 117, 186, ...: 114 of those from 50 to 3200) the last knot was the second largest x, and the curve was slightly wrong without a warning.
- `emmeans` with `weights: "cells"`: the mean of a combination without data was NaN where nothing is averaged over and the model gives it. The same with `"cells"` and `"flat"` where only a covariate at its mean, or a factor at one level, is averaged over.
- `lda`: nearly collinear variables stopped with "appear to be constant within groups"; now fitted at the reduced rank with the warning "variables are collinear", as in R. The directions kept at a reduced rank no longer depend on the units of the variables.
- `nlsConfint`: a profile limit was NaN, with a warning, where the response is large beside its residuals (an asymptote of 1e6 with a standard error of 0.1). The search is also up to hundreds of times faster there.
- `crr`: with an outlying covariate value of a subject that is in no risk set any more, the iterations stopped short of the maximum (`converged: false`) or gave the error "empty Fine-Gray risk set".
- `rlm`: with a group of one row the iterations could stop at once, far from the solution, with `converged: true` and no warning. (Also where another column is fitted exactly.) In other fits with such a group it warned of no convergence after 1000 steps, at the solution.
- `rlm` with a redescending `psi` ("bisquare", "hampel"): stopped with "'x' is singular" where the weights of all the rows of a small group reached 0 on the way (in about 1 of 10 fits with 10 % of large outliers and a group of two); it now goes on, as R. Where they stay 0, the error names the coefficient that cannot be estimated (NA in R).
- `coxphResiduals` (martingale, deviance, Schoenfeld, partial) and `coxZph`: a coefficient that goes to infinity and is reported as NaN (such as a group of one subject who dies first) was taken as 0, unlike in the log-likelihood and the linear predictors.
- `geeglm`: one outlying covariate value whose fitted probability or mean is almost 0 stopped the fit with "singular working information matrix".
- `survreg`: some fits stopped short of the maximum likelihood with the warning "Ran out of iterations"; the search now goes on to the maximum. Where a coefficient has none (it goes to infinity), the others are taken there and the warning stays.
- `emtrends`, `refGrid`, `emmeans` and the like: `model.fn` of the result was the name of the first of these functions called on the fit; now it is that of the call.
- `predictArima` after `method: "CSS"`: the forecasts and their standard errors were NaN where the fitted AR part is not stationary.

## 1.49.2 - 2026-12-24

A release that fixes faults, found by independent reviews of the whole library and by searches across all functions: results that were wrong without an error or a warning, and wrong input that was accepted. It has three new functions. Calls that used to return a number may now stop with an error (below), and results change where the old ones were wrong.

### Added

- `powerTransform` (car): the Box-Cox or Yeo-Johnson power that makes a sample most nearly normal, with its standard error and tests; `yjPower` (car): the Yeo-Johnson transform.
- `naKalman` (imputeTS's `na_kalman` with StructTS): missing values of a series filled in by Kalman smoothing.

### Now an error

Wrong input that used to give a number (or an unclear failure).

#### Arguments and options (all functions)

- Every function with an options object (696 functions): a number, string or boolean in its place (R's positional call, `pnorm(1, 5, 2)`, `tTest(x, y, "less")`, `cor(x, y, "spearman")`) was ignored and the defaults used; now a TypeError naming a key of the function. The arguments of a callback (`xs.map(mean)`, and those of lodash and of a Map) are let through; `null` means no options. `Array.from(xs, mean)` is now an error: write `Array.from(xs, (x) => mean(x))`.
- An unknown string for an option of literal values silently selected another method; now a RangeError (R's partial matching is kept where it worked). Function and options: `add1` (test); `ansariTest` (naAction); `arima` (hessian); `autoArima` (ic, seasonalTest); `balTab` (binary, estimand); `bartlettTest` (naAction); `bizdays` (finCenter); `boxCoxLambda` (method); `ciThresholds` (bestMethod); `classIntervals` (scalest); `corTest` (naAction); `coxph` (ties); `cusum` (stdDev); `cvGlmnet` (typeMeasure, typeMultinomial); `drop1` (test); `emmConfint`, `emmPlotData`, `emmSummary`, `emmTest` (type); `emmeans`, `emmipData` (covReduce, lmerDf, type, wtNuis); `emtrends` (lmerDf, type, wtNuis); `ets` (optCrit); `flignerTest` (naAction); `format`, `print`, `toBlocks` (as); `frdAllPairsConoverTest` (pAdjustMethod); `frdManyOneNemenyiTest` (alternative); `free1wayConfint` (test); `friedmanTest`, `kruskalTest`, `ksTest`, `moodTest`, `onewayTest`, `quadeTest`, `specPgram`, `varTest`, `wilcoxTest` (naAction); `geePredict`, `geeVcov` (type); `glmnet` (typeMultinomial); `glmnetPredict` (type); `holt`, `ses` (initial); `hw` (initial); `jointTests` (covReduce, lmerDf, mode, regrid, type, wtNuis); `kappa` (method, norm, uplo); `loess` (naAction, traceHat); `loglmResiduals` (type); `meanAD` (center); `metaSubgroup` (methodRandomCi, methodTau, methodTauCi); `mjca` (lambda); `mleConfint` (method); `mstl`, `stl` (sWindow); `ndiffs` (type); `netleague` (bracket); `netrank` (smallValues); `nsdiffs` (test); `ocsbTest` (lagMethod); `pageTest` (alternative, naAction); `powerFree1wayTest` (alternative); `powerRocTest` (method); `qcc` (stdDev); `qccOverdispersionTest` (type); `qmvnorm`, `qmvt` (tail); `rank` (naLast); `readDta`, `readPor`, `readSas`, `readSav`, `readXpt` (dates); `readXlsx` (colTypes, dates); `refGrid` (lmerDf, type, wtNuis); `rmaMv` (dfs, dist, struct, test); `rqPredictInterval` (type); `spectrum` (arMethod, naAction); `stlm` (method, sWindow); `survfit` (confType, naAction); `survfitCoxph` (confType, ties); `survivalROC` (window); `tTest` (alternative, naAction); `terasvirtaTest`, `whiteTest` (type); `zTest` (alternative).
- `runsTest`, `adfTest`, `ppTest`, `kpssTest`, `tsFilter`, `boxTest`, `ar`, `decompose`, `hw`, `holtWinters`: an unknown option string selected another method (`ar` "yw" is Yule-Walker, was MLE; an unknown `seasonal` of `holtWinters` was multiplicative).
- The meta-analysis functions, `rmaMh`, `rmaGlmm`, `rmaMv`, `escalc`, `regtest`, `predictRma`, `netrank`, `pairwise`, `metabias`, `trimfill` and the pooling of `metainf`/`metacum`: an unknown value gave another choice; `levelMa: 95` gave NaN limits.
- The `r*` functions: a distribution parameter that is not a number recursed until the stack overflowed; now a TypeError.
- The distribution functions: an object in the place of a parameter, `pt(-1, { df: 5 })`, gave a number.

#### Lengths

- `loessSmooth`, `genqInterval`, `btm` (players and outcome), `loess`, `survfit`, `pageTest` and the other blocked tests with a formula, `drop1`, `add1`, `step`, `stepAIC` (a data frame whose model columns no longer have the rows of the fit): vectors or formula columns of different lengths returned numbers; now a RangeError.
- `svyglm`: columns of unequal length. `netconnection`, `netposet`: vectors or rows of unequal length gave numbers. `accuracy`, `supsmu`: unequal lengths. `naiveBayesPredict`: unequal lengths. `tsFilter`: the length of `init`. `shewhartRules`: a `center` or limits of another length. `qccOverdispersionTest`: a `size` of another length. `loess` and `pprPredict`: `newdata` rows of another width gave a number. `seContrast`: a contrast matrix without one row for each observation. `btm`: `contestCovariates` columns of another length than the contests (contests were dropped without a word).

#### A fit of a kind the function does not take

- `predict` of a `glm` or `glmNb` fit returned the linear predictor with standard errors and limits of NaN; now an error that names `glmPredict`. `predict` without `newdata` has a clear error. `predictionBandData` of a glm fit returned NaN limits.
- `drop1`, `step`, `stepAIC`, `add1`, `extractAIC`, `predict` (also of a `coxph` fit given an array): an internal TypeError, or two NaN from `extractAIC` of `lmer`/`glmer`; now an error naming the function and the kind of fit.
- The lm influence functions of a `glm` fit returned NaN, and the glm ones of an `lm` fit failed from inside; now a TypeError that names the other family.
- `sobelTest`, `mediationMonteCarlo`, `moderatedMediation`: a model with an interaction of the mediator, however it is written (`T*M`, `I(T*M)`, `T:log(M)`), or with a curved term of it, gave the effect at one point as the indirect effect; now an error that names `mediate`. `simSlopes` and `johnsonNeyman`: a predictor without a single slope (`I(X^2)` beside it), and `mediate`: a term that is not finite at a simulated value, such as `log(M)`.
- Functions of `rma` and of the meta-analysis functions given another kind of meta-analysis, and `simSlopes`, `johnsonNeyman`, `sobelTest`, `mediationMonteCarlo`, `moderatedMediation` given a mixed model: internal TypeErrors (or "a meta-regression" from `funnelPlotData`); now an error naming the function and the kind of fit.

#### Regression, ANOVA and models

- `offset()` in the formula of `lda`, `ppr`, `loess` or the moderator formula (`mods`) of `rma`/`rmaMv`, which they do not support, was ignored; now a RangeError. In a model of `mediate` it gave wrong effects; now an error.
- `glmnetPredict` of a fit with an offset predicted with offset 0 when none was given.
- `anova.glm`, `glmNb` anova, `nlsAnova`, `rqAnova`, `geeAnova`: fits of different responses (or prior weights) were compared.
- `glm`: a response of strings is a TypeError (booleans are 0/1). `glmPredict`: `newoffset` without `newdata` was ignored. `geeglm` with `corstr` "unstructured": a repeated wave in a cluster. `geeQIC`: a variance function without a quasi-likelihood. `emtrends`: a factor as the variable.
- `bs`, `ns`: no x within the boundary knots gave NaN knots. `periodicSpline`: a system without a solution gave coefficients of size 1e13. `polySpline`: an order above 4 gave a wrong curve.
- `clogit` (`method` "exact"): `confLevel` outside (0, 1) gave NaN limits. `concordance`: negative or infinite weights. `tmerge`: a text value for `cumtdc`/`cumevent`. `coxph` with a frailty term: `confLevel` outside (0, 1), `init`, `control`, `cluster()`, start >= stop and an event at Infinity gave NaN limits, were ignored or gave a fit. `coxmeAnova` of several fits on different rows gave a p-value.
- `clmmPredict`: a conditional prediction with a factor or `log()` slope returned NaN or "object not found"; it is not supported and says so.
- `loess`: weights that are negative, NaN, infinite or all zero.
- A comparison of factors by order in a formula, `factor(g) < "b"`, compared the labels as text.
- `glmPredict` with `newdata` of a fit with an offset array, without `newoffset`: the offset was 0.
- `clmmPredict` (conditional) without the grouping factor in `newdata`: population predictions.
- `jointTests` with options of the grid beside a grid, and `at` for a variable that `counterfactuals` keep at their data: ignored.
- `coxph` with a frailty term: a weight of 0. `coxZph` (km) where the transform is constant at the events. `simulateLmer`: `newdata` without the column of weights.

#### Tests, power and ROC

- `mauchlyTest`: contrasts that are the same for every subject of a group, up to rounding.
- `ICC`: ratings with missing values where no subject has two ratings (the coefficient depended on the unit, 0.65 to 1; psych stops too).
- `ksTest`, `tTest`, `wilcoxTest`, `ansariTest`: a string `y` such as `"pnorm"` gave a result.
- `epiSssupb`, `epiSssupc`, `epiSsequb`, `epiSsequc`: a true difference on the side of the null gave a finite sample size (power near 1).
- `powerEpiInt`, `ssizeEpiInt`: probabilities that do not sum to 1. `pwrChisqTest`: no sample size can be determined for `w` 0.
- `free1way` and its summary and intervals: unknown `alternative`, `test` or `what`.
- `tamhaneT2Test` (list of samples): `levels` were ignored. `powerRocTest`: `auc` with a curve, and `ncases`/`ncontrols` with two curves, were ignored; `sigLevel: null` without `power` took 0.05.
- `tTest`, `wilcoxTest`, `corTest`, `brunnerMunzelTest`, `cohensD`, `hedgesG`: an array of groups or labels in the place of a sample gave NaN or another p-value. `varTest`, `ansariTest`, `moodTest`, `ksTest`, `bartlettTest`, `pairwiseTTest`, `pairwiseWilcoxTest`, `jonckheereTest`, `friedmanTest`, `quadeTest` given data in another test's form, and `TukeyHSD`, `tukeyTest`, `dunnettTest`, `scheffeTest` and the other functions of (x, g) given a fitted model, now name the form to use (before: a cryptic error).
- `gsdesignNormal`, `gsdesignBinomial`, `gsdesignSurvival`: looks closer than about 1e-6 of the information (the type I error was wrong).
- `roc` (formula) with `naRm: false` and missing values. `smoothRoc`: constant observations, and a discrete density mixed with a continuous one or with observations that are not integers.
- `tTest`, `tost`, `tTOST`, `logTOST` (paired): differences that are equal up to rounding ("data are essentially constant").
- `powerRocTest` with two curves: `power`, `sigLevel` or `kappa` out of range. `free1wayConfint`: `level` outside (0, 1). `powerPropTest`: no proportion in [0, 1] has the power.
- `powerStratify`, `ssizeStratify`: `timeUnit` below 1, or `gVec` that does not sum to 1 (0.04 is allowed for rounding). `pwrT2nTest`, `pwr2p2nTest`: sizes given as strings.
- `smoothRoc`, `varRoc`: points without a binormal line, a density that is infinite at a value of the data. `ICC`: every subject with the same ratings.
- `cohensD`, `hedgesG` and the group tests in the `forEach` of a Set.

#### Meta-analysis

- `netmeta`, `discomb`, `netcomb`: a multi-arm study with a missing or repeated comparison gave wrong weights (se 0, negative weights); now an error, unless a whole arm is missing. `seTE` Inf was accepted.
- `pairwise`: events > n gave an estimate. `escalc`: negative cells or `ai > n1i` gave negative variances.
- `vcalc`, `robustRma`: missing cluster labels formed one cluster.
- `confintRma` of an equal-effects or fixed-effects fit gave I^2 0 and H^2 1 (metafor refuses it). `rma` with `method` EE or FE and a sampling variance of 0 returned NaN.
- `rma` with `control.maxiter` given: a scoring iteration that runs out is an error, as metafor's; it returned the unconverged tau^2 silently. Without `maxiter`, where the iterations go to and fro over the maximum, the maximum is now found (see Fixed, Meta-analysis).
- `regtest`: a predictor that was dropped returned the moderator's test as the test of asymmetry.
- `predictRma`, `predictRmaMv`: `newmods` that cannot be matched to the moderators when the model dropped or moved a column.
- `rmaGlmm` (CM.EL): a likelihood without a finite maximum, moderators that separate the tables, or that the tables do not determine.
- `rmaMv`: fixed `rho` or `phi` that no correlation matrix has. `metaSubgroup`: a missing label. `discomb`, `netcomb`: an `inactive` name that is no component.
- `funnelPlotData` of a meta-regression used the intercept as the centre; now an error unless `reference` is a number. `boxplotData` of an array of arrays gave one box of NaN.

#### Time series, multivariate and numerics

- Forecast functions: a `level` below 0 or above 99.99 gave NaN or crossed limits. `predictHoltWinters`: `level` outside [0, 1].
- `rwf`, `snaive` (fractional lag), `stl`, `mstl`, `decompose`, `hw` (fractional frequency), `predictArima`, `predictAr`, `predictHoltWinters`, `kalmanForecast` and `forecast` of an `ar` fit (a number of steps that is negative, fractional or not a number: an empty result or another length; `predictAr(fit, 0)` stays empty), `adfTest` (too many lags), `whiteTest` (`qstar` > q - 1), `tslm` (a season never observed), `predictArima` (a short `newxreg`, or `newxreg` without regressors), `holtWinters` (a short `sStart`): they returned NaN or undefined values.
- `kmeans`: null and `""` were clustered as 0. `classIntervals`: a negative `iqrMult`, too small samples, `dpih` with an IQR of 0 (no breaks).
- `mqcc`: `newdata` of another group size or number of variables gave a number. `qccOverdispersionTest`: counts above size gave a negative statistic and p = 1. `medianChart`: no labelled row.
- `pmvnorm`, `pmvt`, `qmvnorm`, `qmvt`: a matrix that is clearly not positive semidefinite (the smallest eigenvalue below −0.005 (k − 1); a singular one rounded to a few digits is accepted) gave a number.
- `splinefunH` without points returned NaN values. `prcomp`: a given `scale` with 0 or NaN was dropped and the columns decomposed unscaled.
- `arima`, `autoArima`: collinear regressors gave NaN or meaningless standard errors. `dmTest`: a constant loss difference.
- `lda`: a variable that is constant within groups up to rounding. `psmirnov`, `qsmirnov`, `rsmirnov`: a missing value in `z`. `rank`: `naLast` "k" and other abbreviations.

### Fixed

#### All functions

- `""` among numbers used as group labels, clusters, strata, states or subject numbers (`survfit`, `coxph`, `survreg`, `concordance`, `robustRma`, `tapply`, `aggregate`, `aovEz`, `loglm`, `btm` and the tests by group) was a group of its own; it is a missing value.
- `""` in the new data of a prediction was read as 0, was an error or gave the prediction of the intercept (`ldaPredict`, `princompPredict`, `pprPredict`, `predictCrr`, `survregPredict`, `survfitCoxph`, `glmnetPredict`, `predictLoess`, `spline`, `approx`, `splinefun`, `ecdf`, `ksmooth`, offsets of new data, lm fits given a column of only `""`); it is a missing value, or a level where the fit has one.
- `""` among numbers was read as 0 (`mean`, `sum`, `lm` with a matrix, `tTest`, ...); it is now a missing value, as `null` and NaN. A numeric column of formula data with `""` was an error, as was `null` in the pilot data of `ssizeCT`, `powerCT`, `ssizeEpi`, `powerEpi` and `numDEpi`; `nlminb` read a `null` start value as 0. `completeCases`, `naOmit`, `cov`, `cor` and `aovEz` of data frames, `tableOneSmd`, `qcc`, `ewma`, `classIntervals` and `btm` treat `""` in numbers as missing too.
- A typed array (`Float64Array`, `Int32Array`, ...) as a numeric argument or as a row of a matrix gave NaN, another result or a cryptic error in several functions (`cusum`, `ewma`, `qcc`, `kappamFleiss`, `icc`, `specPgram`, `spectrum`, `balTab`, `weightit`, the Kalman filters, `glmnet`, `kmeans`, `mvfft`, the splines, the `ddf` of `kenwardRoger` and others); an `Int32Array` column of formula data or of `aggregate`, and typed rows in `loglin` and `loglm`, were refused.
- `dunif`, `punif`, `dbinom`, `plogis` and the other vectorised distribution functions truncated the results to integers for an `Int32Array`.
- `dist`, `isoMDS`, `cor`, `cov`, `prcomp`: the points of `cmdscale` (`{ rows, cols, values }`) were a TypeError.
- Columns named `T` or `F` in a formula were read as TRUE and FALSE.
- A level `""` of a factor made by a call, or kept by a fit, was reported as missing.
- A level `""` of a factor stopped the predictions of `polr`, `multinom`, `betareg` and `geeglm` and the `emmeans` of `polr`; `""` among numbers in a factor column with `levels` was an error; labels of only `""` and null were all taken as missing.
- `null` in the place of the options object gave "Cannot read properties of null" in many functions (`mean(x, null)`, `pAdjust(p, null)`); it means no options.
- `new Set([a, b]).forEach(tTest)` tested a sample against itself. A callback of (value, key, object) is now answered as f(value), or refused where the function needs a second sample.
- Large data could overflow the call stack (`drop1` and `step` of a fit without an intercept, `survPlotData` with some 100,000 times).
- A matrix whose first row is `null` was read as a vector, and `mean` was one last digit off where huge values cancel beside tiny ones.

#### offset() in formulas

- `step`, `stepAIC`, `add1` (lm and glm): the refits dropped `offset()` and reported another model's deviance and coefficients.
- `drop1`, `step`, `Anova` type II/III (lm): deviances and sums of squares were those of y, not of y minus the offset.
- `modelTables` (means): added the grand mean of y to projections of y minus the offset.
- `aov` with `Error()`: `offset()` was ignored (R's `aov` ignores it too).
- `geeglm`: offsets other than `offset(v)` and `offset(log(v))` were dropped.
- `polr`: an `offset()` not written as `+ offset(name)` was ignored.
- `coxme`: `offset()` was ignored. `survfit` (formula) still ignores it, and now warns.
- `emmeans`: counterfactual grids used the mean of the offset for every observation; `emmeans` of a `polr` fit with an offset failed; a scale holding only an offset did not divide the location offset; joint tests and `jointTests` failed on equal offsets.
- `format` of an `emmGrid` showed estimates without the offset.
- `mediate`: terms computed from the treatment or the mediator (`I(M^2)`, `I(X*M)`, `log(M)`, `poly()`) stayed at their observed values or failed, and the bootstrap with such a term threw.
- `add1`, `step`: a scope term that is a call new to the model (`log(w)`) was "object not found". `lmerStep`: the returned formula nested `offset()`. `lm` and `aov` formula fits have a new field `offset`.

#### Mixed models

- `lmer`: a random slope on a covariate far from 0 gave errors, wrong fits, wrong standard errors and wrong degrees of freedom; the fit could be a local minimum (with one scalar effect on small data, with several effects, slopes or an outlier). The search no longer depends on the origin and unit of the covariates, and is proved global for one scalar effect.
- `lmer`: a response fitted exactly by the fixed and random effects gave a residual standard deviation of 1e-9 at one origin of the covariate and an error at another; the error "decreases without bound" came for fits that have a proper minimum.
- `glmer` with a covariate far from 0 did not converge or gave wrong standard errors; the unit of a covariate changed the standard errors and the `singular` flag.
- `confintLmer`, `confintGlmer` (profile): limits too narrow or NaN where the profile has two minima, the fit is singular or a covariate lies far from 0; the last could also take minutes.
- `lmerAnova` types I and II: a covariate with a large mean was tested by another hypothesis; type III was NaN or depended on the unit of a covariate that is constant in one level.
- `ranova`, `lmerStep` compared REML fits whose `scale()` or `poly()` columns were computed on different rows.
- `glmer`: the result depended on the unit of a random-slope covariate, and a minimum away from theta 0 was missed; a binomial identity-link row of weight 0 failed the fit.
- `lmer`, `glmer`: a call in a random-effects term that the fixed part did not have, `(I(x^2)|g)`, `(1|factor(g))`, was "object not found".
- `lmerAnova` (type III): wrong F for a covariate with a large mean.
- `simulateGlmer`, `bootMerGlmer`, `confintGlmer` (bootstrap): prior weights were ignored for Gamma and gaussian.
- `bootMerLmer`, `bootMerGlmer`: a row of weight 0 failed per-row statistics in every replicate.
- `confintLmer`, `confintGlmer` (profile): limits too narrow at a fitted correlation of ±1.
- `mauchlyTest`: measurements whose differences are the same for every subject gave W and p from rounding noise (p = 0, NaN or 0.89 for the same data in other units; R does so too). Now an error, or W = 0 where only some contrasts are constant.
- `confintGlmer` (profile, binomial and poisson): separated data, whose standard errors are about 1e7, gave NaN, or a limit with 3 correct digits.
- `lmerSummary` and the other functions with Satterthwaite's degrees of freedom: wrong, NaN or an error for a response near 1e-80 and below.
- `ranova`, `lmerStep`: p-values of 1 or 0 near 1e-170 and 1e155, the linear model's log-likelihood being NaN or -Inf.
- `lmerStep`: the returned model lost `naAction` and the data.
- `lmerContest`, `lmerAnova`: a joint F test lost a degree of freedom to the units of the coefficients (as lmerTest).
- Rows of weight 0 counted in sigma, BIC and the standard errors of `glmer` and in the hypotheses of `lmerAnova`; a level only in such rows, or left out for a missing weight, was an error or was counted.
- `glmer`: a Gamma model with the inverse link stopped where a smaller starting theta gives the fit, and a `start` was ignored where the first step fails.
- A call in a random-effects term failed in `lmerAnova` and in predictions with new data; `simulateLmer` ignored the weights of new data; `lsMeans` refused a term `factor(n)`.

#### Linear models, ANOVA and model selection

- `glm`, `qr` (small tolerance): an exactly dependent column (a date beside its year, month and day) could be kept, so that `glm` gave coefficients of 1e10 and more, a wrong deviance and wrong degrees of freedom without a warning (as in R).
- `modelTables` (means) of a model without an intercept added the grand mean twice.
- `aov` with `Error()`: a covariate far from 0 (a calendar year) was left out of its stratum, and the other F tests were wrong.
- `modelTables`, `proj` (without `Error()` strata): in some row orders (about 0 to 2 % of random orders of a one-way design) the means and effects of groups came out under other groups' names. Coefficients, fitted values and ANOVA tables were right.
- `aov` fits (without `Error()`): `predict`, `predictionBandData`, `emmeans`, `refGrid`, `emtrends`, `jointTests` and, with weights, `drop1`/`step` refused them although they take the `lm` fit; `dummyCoef` of a fit with `contrasts` gave wrong effects.
- `dummyCoef`, `modelTables`, `proj`: the levels and the intercept of the fit were not used.
- `seContrast`: weights were not used in the matrix form; wrong residual scale at extreme responses.
- `anova`, `step`, `drop1`, `add1`, the residual standard deviation: under- or overflow at extreme scales of the response; `step` now counts the rows of the fit.
- `lmDffits`, `lmCovratio`, `lmDfbetas`, `lmRstudent`, `lmInfluence`, `lmInfluenceMeasures`: a response near 1e-161 or below gave wrong digits, then NaN. `lm`/`glmInfluenceMeasures`: `isInfluential.dfbetas` was false where dfbetas is NaN (now null).
- A formula stopped, or was wrong, for: a logical column compared with a string (never equal), `levels` inside a call (ignored), column names that are not ASCII in `aggregate`, `manova` and the block tests, an empty string in a weights column, `poly()` of several variables with an unnamed degree.
- `drop1`, `step`, `stepAIC` of a model without an intercept dropped a term into a model that is not the formula without it (R does so too).
- `anova` of `lm` fits gave an F test for models whose offsets differ.
- `predict` (lm, glm): no warning of a prediction that is not estimable when a predictor has large values; a level only in left-out rows stopped it.
- `vcovHC` and the tests on it lost digits for a covariate far from 0.
- `mauchlyTest`, `aovEz`: the p-value of Mauchly's test used a wrong third term of its expansion for more than three measurements (by up to 1.7e-3 in the cases seen; R does so too).
- The studentized residual of the one wrong point of an exact line was NaN or rounding noise (`lmRstudent`, `lmInfluence` and others); it is Infinity.

#### Generalized linear models, GEE, survey, robust and nonlinear regression

- A level of a factor and a variable whose columns have one name (level 2 of g beside a variable g2) were mixed up: `coeftest`, `coefci`, `polr`, `clm`, `clmm`, `multinom`, `betareg`, `rlm`, `rq`, the predictions and `emmeans` of `lmer`, `polr` and `clmm`, `simSlopes` and the mediation functions could use the coefficient or standard error of the other, or lose one. The later one is now called g2.1, with a warning.
- `rq` ("br") could stop above the minimum of the check loss, without a warning, for covariates far from 0 (calendar years), their squares and products; `rqPredictInterval`, `rqAnova` and `rqSummary` ("nid", "ker") were wrong on such data.
- `nlsConfint` (profile): the limits depended on the units of the response and of the predictor, or were NaN, or too narrow where the profile has another branch.
- `clmConfint` (profile): an error of the root search, or limits where the likelihood ratio does not have the level: with a scale model (2.61 for 5.95), with cloglog and loglog and a covariate far from 0, with the cauchit link in small samples, and a finite limit where the profile levels off. With nominal effects and a category missing in one group the call failed or all limits were NaN.
- `clmm`: a random slope on, or products and squares of, a covariate far from 0 stopped below the maximum, with NaN standard errors or standard errors up to 50 times too small without a message; a slope on a covariate of small values stopped at a local optimum.
- `geeSummary`: the p-values of large statistics were 0 below about 1e-16.
- `geeglm`: unstructured correlation ignored the waves. `geeAnova`: lost the levels of the fit.
- `geeQIC`: the wrong quasi-likelihood for quasi families.
- `svyglm`: rows dropped for missing values were counted; aliased columns had standard errors.
- `rq`, `geeglm`: a level declared in `levels` without a row stopped with a singular matrix; it is left out, as in `lm`.
- `rq`: method "br" could stop above the minimum on tied data; method "fn" failed on some tied integer data; rank intervals were wrong or an error for a response near 1e-8 or a covariate near 1e12, and an error for 0/1 and factor covariates; `covariance: true` without `se` gives "nid".
- `rlm`: the tolerances were set by the largest value in the data.
- `nls` (port): bounds relative to the value, and derivatives at a limit; `SSlogis` had no start for decreasing data, and `SSfpl` failed for about half of such data.
- `mleProfile`, `mleConfint`: wrong subset of `parscale` and `ndeps`, tolerances not by scale; a warning when the profile finds a higher likelihood than the estimates.
- `clm`: a call in `nominal` (`log(x)`, `factor(k)`, `I()`) was "object not found".
- `multinom`: a stack overflow from about 130,000 rows. `tobitSummary`: an aliased column was counted in the degrees of freedom of the Wald test.
- `polrSummary`, `polrConfint`: SE Inf or 0 for a covariate near 1e±200; `polrConfint` (profile) NaN limits for a covariate with values above about 1e20. `polrPredict`: `factor(x)` in the formula was "object not found".
- `clmm`: a single slope term `(0 + x | s)` with `abs(nAGQ) > 1` dropped the rows with x = 0 from the likelihood.
- `clmmPredict`: a logical grouping factor gave population predictions.
- `btm` with random effects: a contest without an outcome made the fit NaN or "separated"; it is left out.
- `simulateGlm`: the residual scale of gaussian models at extreme scales, and `glm.nb` with infinite theta.
- `rqSummary` (se "rank") on tied data stopped with an error, or its limits changed with the order of the rows, the unit or the sign of a covariate.
- `rqAnova` left the first column out of the test even where it was not the constant; bootstrap standard errors of `rqSummary` depended on rounding.
- `glm` (Gamma with the inverse link, poisson and binomial with identity or log) stopped with "no valid set of coefficients" although the maximum exists, as R does.
- `glmPredict` took the offset of new data as 0 without a word for a fit with an offset array; it is an error unless `newoffset` is given. An offset of zeros no longer needs one.
- `rlm` (`wtMethod` "inv") counted rows of weight 0 as residuals of 0, which shrank the scale and the standard errors (as in MASS).
- `geeAnova` used the sandwich covariance for some rows of the table of a fit with jackknife standard errors (as geepack).
- `glmnet`, `cvGlmnet`: the null deviance was not that of the intercept model with an offset or weights; the multinomial path did not start at the unpenalised fit; folds of weight 0 counted in the standard error.
- `clm`, `polr` with a covariate far from 0 in the scale part or in products: NaN standard errors, short of the maximum, `polrConfint` NaN, and `clm` called a valid fit invalid (code −3); `clmPredict` and `emmeans` of a scale model gave 0 or NaN.
- `clm`, `clmm` dropped the square of a date without a warning; they keep it, or warn.
- `clmm` without an intercept fitted a parameter that the data do not identify; `clmmPredict` (conditional) without the grouping factor gave population predictions without a word.
- `multinomSummary`: the pseudo R² of weighted data took n as the number of rows; it is the sum of the weights.
- `nls`: "port" stopped with "step factor reduced below minFactor" where the bounded minimum exists (7 % of random problems); self-starting models of falling or negative curves stopped or ended in a local minimum.
- `glm` (cloglog) did not warn of a group that is all 1; `multinom` reported separated data for an outlying row.
- `clmConvergence` stopped with a singular matrix and `clmScaleTest` gave NaN for covariates far from 0 or in large or small units.
- `cvGlmnet`, `glmnetPredict`: a probability of exactly 0.5 gave the second class.

#### Estimated marginal means

- Contrasts of log2 and log10 responses were back-transformed with exp; `log(y, base)` was not back-transformed.
- The weights of `lmer`, `glmer` and `coxme` fits were not used for the frequencies of the grid.
- Rows of weight 0 entered the estimability check; `coxph` grids without an intercept called estimable means non-estimable or the reverse; the case weights of `clm`, `clmm`, `polr` and `coxph` were not used for the grid.
- Polynomial contrasts of 21 or more levels were not scaled to integers for many degrees (their t and p are the same).
- `emtrends`: other terms in the variable, higher degrees; labels of nested contrasts; non-estimable rows on the response scale.
- `dunnettx` adjustment: wrong at large residual degrees of freedom (p 0.268 for 0.254 at n = 1e6) and for |t| >= 13.
- `format` of a grid: showed numbers for non-estimable means, link-scale values for type "response" and no warnings.
- `coxph`, `survreg`, `coxme` with `contrasts`: `survfitCoxph(newdata)`, `survregPredict(newdata)`, `emmeans` and `jointTests` stopped with "the model matrix of newdata has the columns ...".
- The means of the grid (covariates, an `offset` argument, `counterfactuals`) counted rows of weight 0, so that a grid depended on rows that take no part in the fit (R counts them).
- The `offset` option for `clm`, `clmm` and `polr` had the wrong sign, or was ignored.
- Tukey's adjustment over several sets of comparisons (`by: null`) used the family size of one set; it is changed to "sidak" with a note, as in R.
- `emmeans` with a covariate far from 0: NaN beside an aliased column, off by up to 25 % for a nominal interaction of `clm`, and with lost digits for x² (`polr`, `clmm`, `glmer`).
- `emmeans` of `lmer` and `glmer` with a cell of only weight 0: estimable means were NaN.
- `jointTests` ignored grid options given with a grid, and `at` was ignored for variables that a counterfactual grid keeps at their data; both are errors.
- `emmeans` of a `clmm` fit with a missing weight stopped with an unclear error or took other rows.

#### Survival analysis

- `coxme`: the fit of a random slope depended on the unit and origin of its covariate (the variance could be 0) or did not end; nested groups whose joined labels agree were taken for one.
- `survreg`, `tobit` dropped log(scale) or a covariate as aliased, depending on a covariate's unit: wrong scale, standard errors and log-likelihood without a warning.
- `coxph`, `survreg`, `crr`, `clogit` with the square or products of a covariate far from 0 dropped columns (NaN), stopped below the maximum or gave wrong standard errors; the curves of `survfitCoxph` and `predictCrr` were 0, 1 or NaN.
- `tmerge` read `""` in a numeric value column as 0.
- `clogit` (exact): NaN and a wrong coefficient for covariates in very different units.
- `coxph` with `frailty`: standard errors, degrees of freedom and tests inflated when theta is 0; all coefficients 0 or infinite errors for a constant or collinear covariate.
- `coxph` with `tt()`: the robust variance summed over the split rows as if independent (R does so), `rsq` counted split rows, and `robust: true` was an error.
- `coxmeAnova` of one fit: intermediate models were refitted without `strata()`, or on more rows when a later term had missing values.
- `survfit`: robust variance with `id` and weights changing within a subject; with `ctype` 2 and `stype` 1 the limits were too narrow (R does the same); `se(rmean)` 0 or Infinity for weights 1e±200.
- `survfitCoxph`: `init` for a column rescaled inside gave wrong curves; NaN before the first event for a very large risk score.
- `survregPredict`: standard errors of a robust or cluster fit were the model-based ones. `survreg`: NaN or 0 for responses of size 1e±200; type `interval2` rows (0, u] were read as left censored (gaussian, logistic, t, extreme). `survregPredict` of a `tobit` fit: a standard error of NaN or 0 for a response near 1e200 or 1e-200.
- `coxphResiduals`: wrong for covariates near 1e±200 (also `scaledsch` and `dfbetas` of robust fits); weighted deviance residuals of events were not sqrt(w) d, and NaN where w m > 1 (as R).
- `concordance`: a missing status counted as censored; times censored at Infinity, a NaN stratum and times equal up to rounding were handled unlike `coxph`.
- `tmerge`: text values of `tdc`/`event` gave NaN and no split; `cumevent` after a record of value 0 returned the running count.
- `crr`: could diverge ("empty Fine-Gray risk set"), and its time grew as n^4 (45 s at n = 1000, now about 1.5 s).
- `cvGlmnet` (`typeMeasure` "auc"): returned 1 - AUC; with weights or unequal folds, unweighted pairs and a plain mean.
- `survdiff`: the result now records `rho`, so a report can name the G-rho test.
- `survreg` with a stratum without an event gave a fit below the null model or below the attainable likelihood without a warning.
- `survfitCoxph`: curves and standard errors were NaN where the baseline hazard underflows (one row far from the others).
- `survfit`: se(rmean) of a curve with a robust variance was not robust (as in R); it is the jackknife's.
- `coxphResiduals`: `collapse` ordered numeric ids as text and was refused for a right-censored fit with `id`. `coxph` with frailty accepted a weight of 0. `survreg` kept a missing cluster label.
- `coxph` gave no warning for some separated data; `coxZph` (km) gave rounding noise where the transform is constant (now an error); `coxmeAnova` depended on the order of the models.
- `clogit` (exact) gave NaN and a wrong Wald statistic without a warning for separated data with a product of a covariate far from 0.

#### Hypothesis tests, agreement and effect sizes

- `ICC` with missing ratings and as many ratings as effects: a residual variance of about 1e-9 from rounding in the place of 0, which changed ICC1 and ICC2 in the 5th digit with the unit and between processors.
- `wilcoxTest`, `pairwiseWilcoxTest`, `wilcoxTOST`, `flignerTest`, `quadeTest`, `ansariTest`: differences, deviations and ranges of decimals that are equal up to rounding were not ties, so that p changed with the unit of the data (paired `wilcoxTest`: 0.0391 in tenths, 0.0313 in whole numbers; R does so).
- `tTOST`, `tsumTOST`: the interval of Glass's delta left out its own estimate for unequal standard deviations, and the paired one ignored the correlation of the pairs (as TOSTER).
- `bootTTOST`: studentized limits of 1e13 for data with decimals, and limits that depended on the unit where a resample is constant; resamples with the observed statistic were counted by rounding.
- `mcreg` (Passing-Bablok and the others) on decimal data: slopes equal to −1 or to each other up to rounding changed the slope, the interval, the standard errors and the cusum test with the unit.
- `mcreg` (bootstrap): the BCa interval could leave out the estimate on data in whole numbers (0.8452 to 0.8541 for the slope 1); "tBoot" gave limits of 1e14 or stopped where one resample has no standard error; a resample with covariance 0 had a Deming slope of 1e16.
- `wilcoxTest`: the exact interval of data with ties or zeros was not the inverse of the test, so that it could hold rejected values and did not mirror (R 4.6's rule differs too).
- `manyOneUTest`: wrong z with unequal group sizes.
- `dunnettTest`, two-sided: the p-value was min(1, 2 P(max T >= |t|)), too large (0.839 for 0.777; 1 for 0.928); now P(max |T| >= |t|).
- `pageTest`: the continuity correction ignored the alternative.
- `quadeTest`: a p-value where the statistic is not defined. `williamsTest`: "not rejected" where there is no decision (df < 5).
- `free1way`, `free1waySummary`: one-sided permutation p-values used the wrong tail; large exact, fractional-weight and weighted Monte Carlo cases were wrong, and `exact: true` left out ties when the statistic was 0 or nearly so. `free1wayConfint`: a finite limit from rounding noise.
- `mantelhaenTest` (exact): underflow on large tables.
- `polyserial`: the chi-square merged categories; ML could return the bound where the maximum is interior. `polychor`: negative variances and wrong estimates for nearly perfect tables.
- `ICC` with missing ratings: a variance component could stay at 0.
- `tTOST`, `bootTTOST` (paired): standard errors depended on the units for pairs on a line.
- `aov(x, g)`: a group label `""` was an error. `aovEz`: `dataUsage` named the wrong columns for a missing response.
- `blandAltmanRepeated`: a missing subject label counted as a subject; a warning for a negative between-subject variance with "zou". `blandAltmanRegression`: a slope of 7e15 for means equal up to rounding.
- `flignerTest` gave a p-value of rounding noise where all absolute deviations are equal; it is NaN.
- `tTest`, `tost`, `tTOST`, `logTOST`, `cohensD` (paired): differences constant up to rounding gave t of 1e14 and more; they are the error of constant data. `leveneTest`: F from rounding noise where all deviations are equal.
- `poissonTest`: the expected count of a comparison with a ratio `r` other than 1 was wrong (7.97 for 11.80 in one case; as R). The p-value was right.
- `propTest` with two groups and given `p`: the continuity correction exceeded the distance (X² 0.15 for a perfect fit; as R).
- `shirleyWilliamsTest` (permutations): the two-sided p-value differed between x and −x (as PMCMRplus), and permutations equal to the observed statistic were not all counted.
- `ansariTest` (`confInt`): the estimate could be an end of the search range, NaN or depend on the unit; 8000 values per group took 100 s and 3 GB.
- The asymptotic intervals of `wilcoxTest`, `wilcoxTOST` and `ansariTest` were useless for data in small units, their roots being found to an absolute 1e-4 (as in R); `tolRoot: 1e-4` gives R's.
- `wilcoxTest` with infinite values and ties: an interval could have a finite end where no finite shift is rejected.
- `free1way` with `mu` other than 0: exact and Monte Carlo permutation p-values were given for residuals that are not exchangeable; the asymptotic one is now given with a warning, and its variance has changed.
- `free1wayConfint`: PI, AUC and OVL depended on `mu`, OVL was wrong for large loglog and cloglog shifts, and `level` was not checked.
- `gamesHowellTest`, `emmeans`, `tTOST`: p was NaN where 2 degrees of freedom rounded to just below 2.
- `chisqTest`: a typed array `y` was taken for the options, and a simulated p-value was given for an undefined statistic. `pairwisePropTest`: one undefined pair stopped the whole table. `dunnTest`: chi² counted rows with a missing label as a group.
- `pearsonTest` (normality): values equal to the mean changed their class with the unit of the data. `shapiroTest` lost digits for data far from 0.
- `ICC` with missing ratings could stop at a local minimum. `icc`: NaN bounds and p for perfect agreement. `kappa2`: a z of rounding noise with a constant rater.
- `grubbsTest`: the end tested at a tie depended on the unit. `jonckheereTest`: the label `""` was an error. `bartlettTest`, `TukeyHSD`: no warning when every group is constant.
- `frdAllPairsConoverTest`, `frdManyOneNemenyiTest`, `pageTest` refused labels in a typed array.

#### Power and sample size

- `wpCorrelation`: a negative `r` with `rho0` other than 0 used |r|, and `r` could not be solved.
- `powerTTest`, `powerPropTest`, `powerAnovaTest` and the `pwr*` functions: a quantity solved for could have a power far from the one asked for, as R's search stops at an absolute 1.2e-4: a significance level of 1.1e-4 for 1e-6, variances and differences in small units. It is R's where its power is within 0.5 % of the one asked for, else the exact one.
- `powerPaired2x2`: the wrong direction for a null odds ratio other than 1.
- `epiSss*`: the power of superiority; `epiSssupb`, `epiSssupc` also counted rejections in the wrong direction on and just above the margin (twice alpha on it). `gsdesignNormal`, `gsdesignBinomial`, `gsdesignSurvival`: a lost type I error for narrow densities.
- `pwrRTest` (one-sided): `sigLevel` above 0.5 gave the power of 1 - sigLevel, and solving for `sigLevel` always failed.
- `powerFree1wayTest`: `delta` could not be solved for "less" or a large `mu`.
- `powerPropTest`: an unknown proportion could be below 0 or above 1 (p2 1.0226), or on the other side of the given one without a warning.
- `powerCT`, `ssizeCT`: an error when every control of the pilot data has the event, and hazards above 1 for a risk ratio above 1. `powerStratify`, `ssizeStratify`: `timeUnit` below 1 and `gVec` that does not sum to 1 gave numbers.
- `powerFree1wayTest`: wrong or NaN with a class of probability 0, and no `n` for a fractional `allocRatio`.
- The `epi*` sample sizes: a whole group size was rounded up by one, and a true difference on the margin in decimals gave an error or 1e33.

#### ROC analysis

- `rocTest` ("venkatraman") with tied values depended on the order of the rows and rejected far too often (up to 35 % at 5 %; as pROC).
- The default points of `ciSe` and `ciSp` missed the points of the curve at 0.3, 0.6 and 0.7 by rounding (as R's `seq`).
- `rocTest`, `covRoc`, `powerRocTest` with formula curves and missing markers paired different subjects.
- `varRoc`, `covRoc`, `rocTest`, `powerRocTest` ("obuchowski"): the standard deviations of A and B were exchanged, partial areas lay over the mirrored range, and curves of opposite directions gave the covariance with the wrong sign.
- `smoothRoc` (`fitdistr`): logistic and Cauchy fits depended on the units (Cauchy AUC 0.82 for 0.50); poisson and geometric depended on n. `auc` with `partialAuc` of a smoothed curve threw.
- `timeROCCompare` (adjusted): a NaN AUC changed the other p-values. `timeROCConfint`: no `dataUsage` without competing risks.
- `mcreg` (jackknife): NaN standard errors without a warning.
- `powerRocTest`: `kappa` had no effect on the number of cases of two unpaired curves, an undefined one counted as 1, and `power`, `sigLevel` and `kappa` were not checked for two curves.
- `smoothRoc`, `varRoc`: numbers of rounding noise, NaN curves or a NaN AUC for points without a binormal line or a density that is infinite at a value of the data; now an error.
- `smoothRoc` with a fitted Weibull density was wrong for values far from 0 relative to their spread.

#### Meta-analysis

- `predictRma`, `predictRmaMv`, `metareg`: a row of `newmods` in the order of the columns given was read in the order of the model when a constant or redundant column had been moved or dropped: wrong predictions without a message.
- `rma`, `metagen` (ML, REML) could return the lower of two maxima of the likelihood of tau², and stopped far from the maximum for effects in small units; `rma` gave a rank error for moderators in large units.
- `predictRma`, `predictRmaMv`, `robustRma` with the cube of a year: standard errors off by 20 %, predictions by 8 %; powers of a year were dropped as redundant although the data determine them.
- `predictRmaMv` of a robust fit (CR2) used the degrees of freedom of the intercept for every prediction.
- `rmaMv` stopped below the maximum of the likelihood: struct GEN in most fits with 3 or more columns (by up to 6.5), pairs of levels that never occur together (UN, GEN), spatial structures with a second term, HCS and HAR with few estimates.
- `rmaMv` (UN, GEN) could return correlations that no correlation matrix has where some were fixed or a start was given.
- `rmaMv` with a spatial structure and estimates with a trend: tau² and the range ran to 1e14, where the coefficients and the likelihood were rounding error; the fit could depend on the order of the rows or the unit. `robustRma` of such a fit was rounding error too.
- `confintRmaMv`, `profileRmaMv`: profiles that were not maximised over the other components (NaN, or limits too near the estimate: tau² 0.651 for 2.694), and limits near 1e15 for Infinity.
- `rmaGlmm` (CM.EL): wrong likelihood, estimates and standard errors for some tables without a message, NaN heterogeneity tests with rare control events, and an arbitrary tau² or slope where the likelihood has no finite maximum (now an error).
- `pWeightedChisq`, and with it the tau² intervals and the GENQ and GENQM estimates, was far too small with many unequal weights, and off by up to 1e-3 with a few very unequal ones.
- `trimfill` named the side trimmed as the side filled, and an explicit `side` filled the opposite side.
- `robustRma` (clubSandwich): a study that the fixed effects fit exactly (the only one of a level) added a rounding error to the standard errors, degrees of freedom and QM; beside a very large variance between clusters the standard error was near 0.
- `metagen` (and the functions on it), `metaSubgroup`, `rma` (REML, ML): on about 0.2 % of small data sets the scoring iterations went to and fro over the maximum and the last value was given as tau^2 without a warning (p 5e-6 for 0.033 in one case); now the maximum. There `rma` does not stop with "Fisher scoring algorithm did not converge", as metafor does, unless `control.maxiter` is given.
- `metainf`, `metacum`, `trimfill`, `metaSubgroup`: an option given as `undefined` replaced the fit's own setting by the library's default.
- `metareg`: a moderator vector was a TypeError ("mods[i].some is not a function").
- `metainf`, `metacum`, `trimfill` (proportions, rates, means, correlations): the fit's null effect was dropped and 0 tested. They now also take `levelPredict` and `levelHetstat`.
- `metaSubgroup` (`tauCommon`): the random intervals were classic 95 % ones.
- `discomb`, `netcomb`: wrong degrees of freedom and tau^2 with multi-arm studies.
- `metainf`, `metacum` of `metapropGlmm`: inverse-variance pooling instead of GLMM refits.
- `rmaGlmm` (CM.EL): tau^2 1681 on sparse tables (about 6).
- `predictRma`: wrong standard errors for moderators with a large common value; `newmods` as an object, a number or an empty array returned empty results (now an error).
- `metareg`: 95 % intervals for a fit with another level. `trimfill`: `methodTauCi` "BJ" became "QP".
- `confintRmaMv`: upper limit equal to the estimate for data of a tiny scale. `decompDesign`: df -1 for a treatment name with ":".
- `escalc`: ±Inf of SMD and ZCOR are NaN with the warning. `rma` takes `mods` as a typed array.
- `cumulRmaMh`, `leave1outRmaMh`, `baujatPlotData`: threw when a step had no events or on typed arrays. `baujatPlotData` uses the study labels.
- `metagen`: `dataUsage` recorded `seTE` 0 as "missing" (now "invalidValue"). `metabin`: a study without events (or with only events) in both groups was recorded as missing (now "noEvents").
- `rmaGlmm`: the Wald test QE was rounding noise where the tables with positive weight do not identify every coefficient; a study with an empty group counted as a table at the end of its range.
- `metapropGlmm`, `metacum`, `metainf` stopped or lost steps for equal proportions.
- `metainc`, `metacont`, `metaprop`, `metacor`, `metamean`, `metarate` did not keep the effect measure, so that `format` showed ratios as logarithms.
- `rma`: an own column of 1 that is not first was not the intercept; with equal estimates through the origin QE was 0 (as metafor). `regtest` ("lm") lost digits for a moderator far from 0.
- `metaSubgroup` took a missing label for a subgroup, `discomb` and `netcomb` ignored an unknown `inactive` component: now errors. `metacont` (SMD) lost accuracy for groups of millions; `pairwise` gave a standard error with an sd of 0 in one arm.
- `predictRmaMv` stopped at a missing value in `newmods`; `rma` with `control.maxiter: 1000` was an error where the default gives an estimate.

#### Time series

- `arima` with regressors: standard errors (and a little the coefficients) depended on the origin of a regressor; with dates a standard error was 6 times too large, NaN or 20 times too small without a warning. With a seasonal difference and missing values, or a fixed coefficient, the fit could stop below the maximum.
- `arima` (ML, d + D of 1 or more) could end beside a unit root, 3 to 7 log-likelihood units below the maximum, with a standard error near 0; or at the lower of two maxima.
- `forecastArima`, `autoArima`: the residual variance, and so the intervals, grew with the level of a differenced series and depended on the origin of a regressor.
- `autoArima` gave an exact seasonal pattern a drift of the step per season, not per observation, and removed missing values before the seasonal differencing, so that d could be wrong.
- `predictHoltWinters`: the intervals of a multiplicative fit were too narrow (as in R).
- `thetaf` of a seasonal series with values at or below 0: lower limits above the upper ones or forecasts of 1e14 without a warning.
- `arima0` with differencing: forecasts of the differenced series.
- `rwf` with lag > 1 and drift: the forecasts had no drift.
- `cvLm`: wrong CV and AIC with constant or collinear columns or large column offsets; a short y dropped rows.
- `autoArima` with `xreg` or `lambda`: d and D were chosen from the raw series.
- Forecast functions: `level: 0.95` was 0.95 %; it is now 95 %.
- `ets` (`damped: true`): could return a model without a trend. `forecastEts` with `lambda` and `biasadj` threw; `forecastStlm` ignored `biasadj`.
- `bizdays`, `monthdays`, `easter`: other frequencies read as quarterly, wrong periods for `startPeriod` <= 0; New York is closed on 2018-12-05 and 2025-01-09.
- `specPgram`, `cpgram`, `findfrequency`, `boxCoxLambda`: wrong at extreme or particular values. `supsmu`: 0 for a window without weight. `hw` (simple) failed with a missing first value. `fourier`: a fractional n. `predictAr` with 0 ahead.
- `arima` with d + D of 2 or more: the log-likelihood, sigma2 and standard errors depended on the level of the series, and counted a past level as an observation or left an observation out after a long gap. Seasonal series at a level of some thousands stopped with "non-finite value supplied by optim".
- `arima` (CSS) with missing values left out seasonal differences whose two values are observed.
- `ets`, `ses`, `holt`: sigma2 and the intervals shrank with the share of missing values (as in forecast); `ses` and `holt` with a simple start failed on a missing first value; `holt` and `hw` with `damped` used the simple start.
- `arima`, `autoArima`, `arima0` with a frequency that is not an integer: "Invalid array length", or every seasonal model silently dropped. `ar` (mle) silently cut a given `orderMax` to 12.
- `boxCox` with a negative `lambda` gave a number for a negative value; the forecast functions now warn of values without a transform.
- `accuracy`: ACF1 paired errors that are not neighbours when a value is missing. `forecast` of a long-period series with missing values differed from `stlf`. `dmTest` gave p 1e-143 for a constant loss difference.
- `terasvirtaTest`, `whiteTest` (type "F") rejected 11 % at 5 % for 20 values (as in tseries). `cpgram` of a constant series drew rounding noise. A forecast level of 0.005 gave the 50 % limits. `structTS` could return a variance of −1e-13.

#### Multivariate analysis

- `naiveBayesPredict` replaced a density that underflows by 0.001, more than the densities of a variable in large units: an impossible class won and the answer depended on the unit (as in e1071). A declared class without rows made every posterior NaN.
- `naiveBayes` of a matrix ignored `naAction`, while `dataUsage` said that rows were dropped.
- `manova`: `as.numeric(y)` with a null or `""` replaced y by the codes of its values sorted as text.
- `classIntervals` ("fixed") threw `fixedBreaks` away when the default number of classes reached the number of distinct values (as classInt).
- `ckmeans`: the variance of a cluster of equal decimals was 1e-33, not 0, and too many clusters were chosen (6 for 1); values of weight 0 changed the number chosen; the best partition could be missed where groups lie far apart (also `classIntervals` "fisher" and "jenks").
- `factanal`: the regression scores of a promax rotation left out the correlations of the factors (as in R); scores of integer typed arrays were truncated.
- `mjca`: `rowdist` and `rowinertia` were not the chi-square distances and inertias of the rows (as in R's ca).
- `lda` (cross-validation) with an unused class: the posterior columns were mislabelled; `dataUsage` missed a row without a class. `ldaPredict` with named columns returned nothing.
- `classIntervals`: empty or NaN breaks (infinite values are now left out with a warning).
- `isoMDS` rejected a square matrix; `ckmeans` with zero weights gave NaN; `caCoord` with a smaller `nd` threw; `dist` of typed arrays had size 0; `naiveBayesPredict` warns about missing matrix columns.
- `mjca` ("indicator"): the principal coordinates and correlations of supplementary categories were too small (as in ca).
- `lda` accepted a variable that is constant within groups up to rounding (scalings of 5e16). `ldaPredict` returned nothing for data with a predictor named `values`.
- `kmeans` refused centers in a typed array; `classIntervals` ("sd") with an unsorted `sdM` gave breaks that do not increase.

#### Quality control, smoothing and distributions

- `loess` (default surface): fitted values far outside the data for near-ties of x (127.85 for y 33.1), values of x that differ by rounding (0.3 and 0.1 + 0.2: predictions of 1e14), a point at the bandwidth (125 for a constant series of 100), or a value of x that many rows share (even a straight line was missed); fits drawn towards 0 where the neighbours have too few distinct values. R's surface does the same in part.
- `loess` with prior weights: the residual scale, the standard errors of `predictLoess` and the F of `anovaLoess` ignored the weights or did not belong to the weighted fit (in part as in R).
- `qcc` (np) kept the centre of the calibration data for new groups of another size, with false violating runs (as qcc).
- `qcc`, `cusum`, `ewma`, `ocCurves`: groups of exactly 25 (R charts: 50) gave NaN limits. `ocCurves` left out a count on a limit. `shewhartRules` ignored a one-element center. `medianChart` made a group of null labels.
- `loess` (symmetric) returned 0 where half the residuals are 0; a local fit without observations was 0 (now the mean of the nearest values, or NaN with a warning); wrong far from the data and for x near 1e±80. `smoothSpline` for y near 1e±160, `tukeySmooth` for tiny data, `runmed` with Infinity and NaN, `lowess` with one infinite y.
- `ppoints` of an array of one value.
- `qmvnorm`, `qmvt`, `pmvt`: wrong or NaN quantiles and probabilities for small variances or degrees of freedom and very large ones.
- `pbirthday`, `qbirthday`: negative or wrong probabilities with many classes.
- `pf`, `pbeta`, `qf`, `distSummary` ("kumar"): wrong at extreme parameters. `rt`, `rf`, `rbeta` (noncentral) with vector parameters gave NaN.
- `digamma` just above a negative integer, `besselY` for tiny arguments, and the quantile search of `qf` and others.
- `loess` with several predictors: a rare 0/1 predictor gave another fit than the same one coded 1/2; `enpTarget` counted dropped squares; nearly collinear predictors gave a fit up to 1 off; `s` was NaN for x near 1e160. The last value of `loessSmooth` could be NaN.
- `ppr` lost the direction for predictors of very different units. `lowess` with a small `f`, and `supsmu` ("cv"), jumped with the unit or the origin of the data.
- `processCapability`: the interval of Cpm was too wide away from the target (as qcc). `mqcc` read one-column matrices of `newdata` transposed. The charts counted `""` in `newdata` as 0.
- Values on a border were put on one side by rounding: `quantile` types 1 to 3 (`quantile(1:100, 0.07)` type 1: 8 for 7), `boxplotStats` (the fence), `cut`, `mean` (`trim`), `qcc` and `shewhartRules` (the centre). R does so.
- `paretoChart` joined `""` to the total as text; `xtabs` summed `""` among the weights as 0. `rank` took `naLast` "k" or "f" as "last".
- An integer or 32-bit typed array as a parameter of a distribution function gave a wrong number, NaN or no return; an object there, `pt(-1, { df: 5 })`, gave a number and is an error.
- `pmvt` with few degrees of freedom and limits far out missed the tail; `qmvt` stopped at −3.6e21 and was only as accurate as `abseps` in one dimension; `pbvnorm` lost a lower tail beside an unbounded coordinate.
- `cusum`, `ewma`: no warning where a missing value ends the chart. `fromRows`, `pivotLonger`, `pivotWider`, `tapply`, `aggregate`, `split` refused `""` among numbers or some typed arrays.
- `pf`, `qf`: wrong for degrees of freedom above about 1e28. `pweibull`, `pexp`: a log probability of −Infinity for an ordinary value (as in R). `distSummary` of F: the mean for `df2` up to 2 is Infinity. `psmirnov`, `qsmirnov`, `rsmirnov`: a missing value in `z` counted as a value (now an error).
- `besselY`, and `besselJ` of a negative order, were up to 1.6e-3 off for an order next to an integer and x below 1; `besselY` was NaN and `besselI` Infinity for x below 1e-308. `sample` without replacement could draw an element of weight 0 beside tiny weights.
- `cor`, `cov` of a vector of booleans gave an empty matrix; booleans count 1 and 0. `predictLoess` gave NaN for some numbers written as strings. `classIntervals` ("maximum") gave another number of classes in another unit.

#### Optimisation, splines and linear algebra

- `nlminb` stopped far from the minimum with convergence 0 for regressions on covariates of different units, for a parameter starting at 0 with a large objective and for objectives above 1e30; a parameter could lie one unit in the last place outside its bounds (also `optim` "L-BFGS-B").
- `nlminb`: stopped far from the minimum with convergence 0 for small objectives, after a failed step, outside the domain or with far-off parameters.
- `nlm`: stopped far from the minimum for parameters of very different curvature or objectives of size 1e±200; called f with NaN.
- `nlm`, `nlminb`, `constrOptim`, `ode`: a function that writes to its argument changed the solver's state.
- `optim` (BFGS, CG): a point outside the domain, or `par` and `value` of different points.
- `splinefun` (`monoH.FC`) rose above monotone data; `splinefun`'s third derivative at NaN; `barylag`, `grad`, `polyroot`, `eigen`, `schur`, `kappa`, `svd` of a matrix without columns, and `chol` with pivoting (tolerance) at extreme scales or edge cases.
- `polyroot` merged distinct roots up to 6 % apart into double roots. `splinefun` ("monoH.FC") could still fall between increasing data.
- `det`, `determinant` overflowed or lost digits for entries near 1e308 or of very different size; `qr` with tolerance 0 and a zero column gave a Q that is not orthogonal; `rbind` kept null and `""` in its result; the derivative of a `periodicSpline` was wrong where it is 0.

#### Reading data

- `readPor` read `? : # @ ' =` and the double quote as other characters.
- `readXlsx` took number formats with blanks such as `_D` for dates.
- `readXpt`: later members of a file came out as rows of the first.
- `readPor`: a missing range followed by a discrete value was lost. `readSav`, `readPor`: string missing values and value labels lost leading blanks.
- `readSav`: some files were unreadable (CP932, non-ASCII set names, variable set names); long-string labels were reordered. `readSas`: two Japanese names taken as the same.
- `readSav`, `readPor`, `readDta`: value labels and missing values of date and time columns stayed in file units; 59.9999999 s became "00:00:59".
- `readXlsx`: rows without a number were put two apart, `_xHHHH_` escapes stayed, duplicate `colNames` lost a column, names for unskipped columns were refused. A column `__proto__` was missing (also `readCsv` and relatives and the haven readers).
- `readSav`, `readSas`: Shift_JIS files that declare "UTF-8" in capitals or only "ASCII", UTF-8 files that declare "ASCII", and files that declare CP936, CP949 or CP950 were read as windows-1252 or refused; Shift_JIS names that differ in one letter were refused.
- `readXlsx`, `excelSheets` could not read a workbook with a chart sheet. `readSav`, `readPor`, `readXpt` refused files of more than 10 million cells.
- `readXlsx`: the doubled apostrophe of a sheet name in a range, and escapes in the text of a formula, were not undone. `allowEscapes` did not read octal and hexadecimal escapes.

#### format(), print(), report() and plot data

- The API reference of 27 plot data functions lacked the description of the first argument, and their examples ran into it.
- `format` of a `tost` called its 90 % interval a 95 % one.
- `format` put variance components of `rmaMv`, scales of `survreg`, residual quantiles of `glmer` and cluster sizes on the rows of coefficients.
- `coxphForestData` took every contrast for a treatment contrast: reference rows in the place of coefficients.
- `format`: a count or proportion named `p` was labelled "p-value"; unrelated vectors of one length were put on coefficient or variable rows; ARIMA standard errors shifted with fixed coefficients; robust standard errors of `coxph` were not shown; `rma` with "knha" was headed z and QM for t and F; heterogeneity of two studies and `aovSummary` with strata showed no numbers; a variable such as `pA` was shown as a p-value; confidence levels were rounded ("98 percent" for 97.5).
- `format` of `multinom`, `multinomSummary`, `multinomConfint`, `survfitCoxph` and `mle`: tables without the names of classes, terms, columns or parameters (the multinom results have `levels` and `columnNames`).
- `report`: a Wilcoxon location shift called a CI for the mean difference; `fisherTest` was a TypeError; achieved levels with all decimals; `survdiff` with `rho` called a log-rank test.
- `survPlotData`, `survTableData` did not read `survfitCoxph` results. `emmPlotData`, `emmipData`: arrows, standard errors or values on the link scale. `ordinalProbData` held `factor(x)` at its mean.
- `forestPlotData`: studies renumbered and `studlab`/`slab` ignored; `rma.mh` weights from uncorrected tables. `forestPlotData`, `funnelPlotData`: study intervals at 95 % whatever the level of the fit.
- `qccPlotData` (np, `newdata`), `predictionBandData` with a data frame, `biplotData` of a truncated `prcomp`: wrong or empty.
- `moderatedMediation`: the default values included rows of weight 0.
- `format`: log coefficients of `clogit` and `crr` beside exponentiated limits; t statistics of `rmaMv`, `rmaGlmm` and robust fits headed z; coefficients with the name of a result's property left out or renamed; unrelated vectors joined in one table (`crr`, `netmeta`, `cancor`, `princomp`).
- `report` called the odds ratio of `clogit` a hazard ratio, did not say that a test is one-sided for several tests, and wrote (NA) degrees of freedom.
- `forestPlotData` of `rmaMh` rates gave wrong weights, and labelled fixed-effect models "RE Model". `predictionBandData` gave the first letter of a factor's level, an offset or the response as x. `coefPlotData` of a glm fit stopped with an unrelated error.

#### Causal inference

- `sobelTest`, `mediationMonteCarlo`, `moderatedMediation`, `simSlopes`, `johnsonNeyman`: the effect of M took the coefficient of M alone where another term reads M too, such as `I(C - M)` or an `offset()` (a slope of 0.739 for 0.951), and an interaction or a curved term written with a call, `X:log(M)`, passed without a word. Such terms count; where there is no single effect the call is an error.
- `moderatedMediation` (`monteCarlo`): silently wrong for boolean moderators, unused terms and logistic models (now right for booleans, otherwise an error).
- `simSlopes`, `johnsonNeyman`: covariates interacting with the predictor were held at 0, not at their means; a weighted fit's moderator values were unweighted; an interaction with a call such as `X:sqrt(Z)` was held at 0 when the data had a string column whose name begins the call.
- `balTab`, `weightSummary`: weights of an extreme size; `balTab` took negative or missing weights. `trimWeights` (count) with NaN. `mediate` refused a model without an intercept. `tableOneSmd` failed on a missing group.
- `mediate`: the effect of a treatment with contrasts was in units of the contrast; an interaction inside a call was not recognised; `bootCiType: "bca"` gave NaN limits where all draws are equal.
- `simSlopes`, `johnsonNeyman`: rows of weight 0 counted in the means and standard deviations; an aliased term stopped them although the slope is defined.
- `match`: distances of decimals that are equal up to rounding were not ties, so that the unit decided the matches.

### Changed

#### Slower and faster

- `lmer` takes 1.3 to 3 times as long and `glmer` with random slopes about 5 times (300 rows: `lmer` 5 to 60 ms, `glmer` 0.5 s), as they search from more starting points.
- `rmaMv` with an inner factor takes 3 to 30 times as long (60 estimates: under 0.15 s), with a spatial structure about 4 times; its intervals and profiles 1.5 to 3 times. It finds higher maxima.
- `arima` takes about twice as long over random data and models (mean 35 to 70 ms; one with 194 values 45 to 460 ms) and `autoArima` of a monthly series 1.5 times. `rq` takes 2 to 3 times as long (3 to 8 ms).
- `wilcoxTest` with `confInt` and ties, two groups of 20 to 49 values: 0.02 to 1 s, at most 1.8 s, as the exact interval now agrees with the test.
- `clmConfint` with a scale model (0.04 to 3 s, rarely up to 54 s) and some `nlsConfint` are slower too.
- `mcreg` with "TS" and a bootstrap takes 1.6 times as long (3000 points: 0.7 s per fit), as ties up to rounding are looked for in every pair.
- `loess` takes half the time; with `surface: "direct"` a fraction of it at 2000 points.

#### Results that change

Beside the corrected ones above, these change for some data on which the old result was R's:

- Tests of ranks, `quantile` types 1 to 3, `boxplotStats`, `cut` and `mean` (`trim`): values equal up to rounding are equal, whatever the unit. `digitsRank: Infinity` gives R's ranks in the Wilcoxon functions.
- `loess`: the direct surface for the whole fit where the interpolated one is unstable, with a warning; other `s` and standard errors with prior weights.
- `arima` with differencing and `forecastArima`: another log-likelihood and sigma2 where R's depend on the level of the series.
- `rma`, `rmaMv`, `lmer`: the higher maximum of the likelihood. `emmeans`: the covariates' means without the rows of weight 0. `drop1`, `step` without an intercept: the models of the formulas.
- `wilcoxTest`: exact intervals of data with ties or zeros. `multinomSummary`: the pseudo R² of weighted data. `wilcoxTest`, `wilcoxTOST`, `ansariTest`: asymptotic intervals of data with a range below 0.1 (`tolRoot: 1e-4` gives the old ones). `mauchlyTest`, `poissonTest` (the expected count), `propTest` (two groups with `p`), `factanal` (promax scores), `predictHoltWinters` (multiplicative), `ets` with missing values, `terasvirtaTest` and `whiteTest` ("F"), `processCapability` (Cpm), `tTOST` (Glass's delta): the corrected formula in the place of R's.
- `boxCox`, `invBoxCox`, `naInterp`, `tsclean`, `smoothEnds` and `add`, `subtract`, `multiply`, `divide` with typed rows return plain arrays, as declared (a typed array gave a typed array).

#### New warnings

- `loess`, `loessSmooth`: the interpolated surface is unstable (the direct one is used), or the curve is far more uncertain between the values of x than at them.
- `clmConfint`: the profile jumps at the limit, does not reach it (the limit is infinite) or could not be followed (NaN). `clm`, `clmm`: a dropped column; `clm`: coefficients at a value 0 of a scale covariate far from 0 are out of the range of the numbers. `clmm`: the standard errors cannot be relied on. `rq`: the solution could not be verified; the columns cannot be told apart.
- `polr`, `clm`, `clmm`, `multinom`, `betareg`, `rlm`, `rq`: two columns of one name, the later called g2.1.
- `arima`: the likelihood is highest beside a unit root; no standard error for a coefficient. `thetaf`: an additive seasonal adjustment. `ets` and the other forecast functions: values without a Box-Cox transform.
- `rmaMv`: the likelihood is flat or still rising (spatial structures); two levels never occur together; fixed correlations multiplied to fit.
- `free1way`: no permutation p-value with `mu`. `mcreg`: resamples left out. `powerPropTest`: a proportion on the other side of the given one. `bartlettTest`, `TukeyHSD`: every group is constant. `powerRocTest`: `partialAuc` with one curve.
- `naiveBayesPredict`: a class with one row. `cusum`, `ewma`: a missing value ends the chart. `readSav`: a file that only declares "ASCII". `survfit`: `offset()` is ignored. `survreg`: a fit that did not converge (a stratum without an event). `clogit`: a coefficient may be infinite.

## 1.49.1 - 2026-12-23

Speed only: work that a function did twice. No estimate, test or p-value changes, not in the last bit.

### Changed

- `tTest`, `tTOST`, `cohensD` and its relatives and `icc` take the mean and the variance of a sample in one pass; the mean was
  computed twice (`tTOST` also ran the whole t test besides its own computation). The results have the same bits.
- The scaling of the data by a power of 2 before the moments (`scaleToUnit`, `center`, used by most of the tests, `variance`, `cov` and
  `cor`) takes the power once, not for every value. With the change above, `tTest` takes about a third less time from 1,000
  observations on. The results have the same bits.
- The same work done again inside one call is removed elsewhere, the results having the same bits: `cov`, `cor`, `cronbachAlpha` and
  `partialR` of a matrix centre (and rank) each column once (500 rows, 10 columns: 5 to 12 times faster); `polychor` with `ML`
  takes about a third of the time; also `clmConfint`, `rma` and what refits it, `cuminc` by group, `survfitCoxph`, `step` and
  `stepAIC` when adding terms, the influence measures, `glmConfint`, `wilcoxTOST`, `ppr`, `arima`, `thetaf`, `sfTest`, `zTest` and `cv`,
  by less, and for some of them hardly at all on the data tried.
- `median` and `quantile` (up to 8 probabilities) select the values they need from long data (64 values or more) instead of sorting all of
  them: about a tenth of the time from 1,000 values on. The trimmed `mean` sorts long data as a typed array. The results have the same
  bits (data with a -0 are sorted as before, so that the sign of a zero stays). `blandAltman` takes the mean once.
- `rank` and the rank tests (`wilcoxTest`, `kruskalTest`, `friedmanTest`, `dunnTest`, `corTest` with Spearman's rho, the all-pairs tests, ...)
  take the ranks and the ties from one sort, and `ksTest` merges the two sorted samples: 100,000 values take a third to two thirds
  less time.
- `aov` and `lm` with a formula hold the double-double numbers of the fit in typed arrays instead of a pair per value, and read numeric
  columns in one pass: 20 to 35% less time on long data. The rows of a model matrix are formed faster, which halves the time of
  `mediate`.

## 1.49.0 - 2026-12-23

Words and sources. An English word with several meanings (power, frequency, phase, order, ...) had been translated in the
wrong one in places, in the output of `format()` and in the texts of the forms; the texts of the forms now belong to rStats-CS in
all eight languages on the same footing, with a table of the ambiguous words' meanings for whoever translates next. The
API pages cite the literature behind each function. No estimate, test or p-value changes; the one change of numbers is
`cumulRmaMh` with a missing key in `order`.

### Added

- **References.** `docs/references` holds the bibliography of the public functions (annotated in eight languages) and the map from each function to its references, with their role (source of the method, background, software lineage, manual) and what they apply to. The English and Japanese API pages show them in a section "References". They are not in the npm package.
- **rStats-CS: the texts of the forms in eight languages.** `spec/rstats-cs/locales/` holds the labels and help of every input and choice in English and seven translations (ja, zh-Hans, ko, es, de, fr, pt-BR), in the same place, form and rules; `scripts/rstats-cs/locales.mjs` checks, exports and imports them, and `locales/terms/concepts.json` defines the words that have more than one meaning.
- `format()`: words for the headings `complete` and `partial` of `alias()`, for `sides` and for other common properties that were shown in English in the other seven languages.

### Changed

- `toBlocks()`: a label may have a second field, `sense`, the key of the word for the sense meant; a locale of your own without that key keeps its word for the property.
- `format()`, `print()`: the English text changes (the values do not) where an English word named the wrong thing: `distance` → `distribution` (`dist`), `specification` → `spectral density` (`spec`), `continuity correction` → `partial AUC standardised` (`auc`'s `correct`), `thresholds` → `scale coefficients` (`clm`'s `zeta`), `fixed components` → `fixed effects` (`lmerStep`), `mode` → `direction of differences` and `package` → `BlandAltmanLeh approximation` (`blandAltman`), and `varCorr` and `ranef`, both "random effects" until now, are "variances and correlations of random effects" and "random effects by group" (in all eight languages).
- rStats-CS: `localized` is removed from the function contracts, their schema and the UI manifest, which are English only; a translation is joined by its message ID.

### Fixed

- `lmer` and `glmer`: `dataUsage` recorded a row left out for a missing `offset` (glmer: also `mustart`, `etastart`) as `"missingWeight"` of `"(weights)"`; it is now `"missing"` of `"(offset)"` (`"(mustart)"`, `"(etastart)"`). The rows used and the estimates are unchanged.
- `cumulRmaMh` with a missing key in `order` (NaN or null): the study is left out of the steps, as metafor's `cumul()` does, and `dataUsage` records it. Before, null was read as 0 and NaN left the studies in a wrong order, without an error.
- `ciSe` (`specificities`) and `ciSp` (`sensitivities`) given `null`: a RangeError that says the values must be numbers, instead of a TypeError from inside.
- `format()`, `print()`: words of the other seven languages that had the wrong one of an English word's meanings are corrected: the spectrum's frequencies, phases and densities; the sides of a proportion's interval (upper and lower limit, not right and left); the seasonal period (`frequency`); `survreg`'s distribution (`dist`); the order of `hclust`'s leaves; the mode of `blandAltman`; `auc`'s `correct`; `clm`'s `zeta`; `lmerStep`'s fixed effects; the rank of a matrix; control groups; complete linkage; `package` of `blandAltman`; counts above and below the line of `mcreg`; and a few words of one language (pivot, uniquenesses, loadings, span, trace). No value of any result changes.
- rStats-CS's texts of the forms: statistical power was rendered as an exponent in zh-Hans, ko and de; a few other words in the wrong sense; one Japanese wording per English label; the help taken from `@param x - text` no longer starts with "- ".

## 1.48.0 - 2026-12-22

The release that takes up what 1.47.0 left open (the plan briefs/w148/plan.ja.md; the log is experiments/w148-log.md with one
log per part under experiments/w148/): the requests of rStats Studio, the mixed models' control and options, the survival
models' residuals and exact ties, the ROC and meta-analysis functions that were not offered, the random number
generators, vector parameters of the distribution functions, the comparisons with forecast 9.1.0 and the fixes they found.
What the ledger of unsupported items still held (about 35 entries) was narrowed to what a request or a comparison asked
for; the rest is closed as not supported, each with its reason in the differences database. An independent review of the
change (a Claude agent without the work's context, reading the diff of src and calling the functions) found four
minor faults and three suspicions, which R and R-devel confirmed; all were fixed before the release but one, a
reason's label in lmer's and glmer's `dataUsage` (a missing offset is recorded as a missing weight; experiments/w148-log.md).

### Added

- **Data frames and network meta-analysis for rStats Studio.** `cor`, `cov` and `covWt` take a data frame (an object of columns), as R's `cor(d)`, `cov(d)` and `cov.wt(d)`: the result is a named matrix (`rowNames`, `colNames`, `values`), and `cor(d1, d2)` / `cov(d1, d2)` have the columns of `d1` as rows and those of `d2` as columns (D1565: a data frame with a vector or matrix is not supported). `cov2cor` keeps the names of a named matrix. `netmeta` takes `sm`, kept in its result and in `netsplit`'s; `format()`'s `exponentiate` applies to `netmeta` and `netsplit` (the network estimates, limits and ratios of ratios, with the measure shown first), and `netleague` takes `exponentiate` ("auto", "always", "never"), its cells agreeing with netmeta's (D1566).
- **Mixed models.** `lmer` takes `weights`, `offset` (an array, a column name or an `offset()` term), `start` and `control`; `lmer` and `glmer` take `subset`, and `glmer` takes `mustart` and `etastart` (the options of lme4's `lmerControl()` / `glmerControl()`: the checking options, `check.conv.singular`, and for glmer `calc.derivs`, `check.conv.nobsmax` and `check.conv.nparmax`; the optimiser's options are accepted and change nothing). The weights and offset carry through `lmerSummary`, `lmerAnova`, `lmerContest`, `kenwardRoger`, emmeans, `lmerPredict` (with `newoffset`), `simulateLmer`, `bootMerLmer` and `confintLmer` (D1567 to D1573). `lmerSummary`, `lmerAnova` and `lmerContest` take `ddf: "Kenward-Roger"` (REML fits), `kenwardRoger()` gains `fScaling(L)`, and `bootMerLmer` takes `type: "semiparametric"` with `useU: true`. New functions `ranova`, `lsMeans` and `lmerStep` (lmerTest's `ranova()`, `ls_means()` and `step()`) (D1574 to D1578).
- **Survival models.** `coxphResiduals` takes the types `"martingale"`, `"deviance"`, `"schoenfeld"`, `"scaledsch"` and `"partial"`, with strata, case weights, Efron's and Breslow's ties, counting-process data, offsets and factor terms. `coxph` takes `ties: "exact"` (the discrete-time partial likelihood; D1581). New `concordance` (Harrell's concordance of a survival time with a score, or of a Cox fit with its linear predictor, with the pair counts, the infinitesimal-jackknife variance and the standard error). `survfitCoxph` takes the option `scale`, fits stratified and counting-process Cox models (one baseline hazard per stratum; the result gains `strata`, `strataNames`, `strataSummary` and `at.strata`; D0834), and `survfit` with `id` returns `nId`. `survreg` takes `cluster` and `robust` (the sandwich variance, with `naiveVar`, `usedRobust` and `nCluster`).
- **Regression.** `rqSummary` takes `se: "ker"` and `se: "boot"` (`R`, `bsmethod: "xy"`, with R's random stream). `geeglm` takes `std.err: "jack"`, `"j1s"` and `"fij"`. `svyglm` takes the negative binomial and quasi families, `weightit(method: "cbps")` takes the links `"cauchit"` and `"cloglog"`, and `regtest` with `model: "lm"` and `retFit` returns the weighted lm fit. `glmNb` has no `epsilon` (D1583).
- **emmeans and ordinal models.** `contrast`/`pairs` take `exclude` and `include` with `interaction`, `simple` as a list of sets of variables and `combine: true` (D1541); `emmeans`, `refGrid`, `emtrends` and `jointTests` take `covReduce` as a formula string (D0843); `manova` takes `singularResiduals` (D1111). New `clmSlice` and `clmConvergence` (ordinal's `slice.clm` and `convergence`; D0862).
- **ROC and tests.** New `ciSe`, `ciSp` and `ciThresholds` (pROC's `ci.se`, `ci.sp` and `ci.thresholds`, with R's random stream; D0891, D1584, D1585); `coords` and `ciCoords` take `input: "specificity" | "sensitivity"`; `smoothRoc` takes `method: "fitdistr"` with `density`, `densityControls` and `densityCases`; `wilcoxTest` and `pairwiseWilcoxTest` take `digitsRank` (D0614); `kappa` takes `invZ` (D0615).
- **Meta-analysis.** `confintRma` takes `type: "HT"`; new `leave1outRmaMh` and `cumulRmaMh` (D1587); `rmaMv` takes `cvvc: true` (`vvc`, `vvcNames`) and `dist: "gcd"` (great-circle distances; D1586).
- **Random numbers and distributions.** The `r` functions recycle their distribution parameters as R does (`rnorm(6, { mean: [0, 10, 100] })`; D0612), and the `d`, `p` and `q` functions (77 functions) accept vectors for their distribution parameters, recycled as in R (new types `RecycledParam`, `Recycled`, `RecycledOut`; calls with numbers give the same type and bits as before). `RNGkind({ kind })` accepts `"Wichmann-Hill"`, `"Marsaglia-Multicarry"`, `"Super-Duper"`, `"Knuth-TAOCP"` and `"Knuth-TAOCP-2002"`, and the new `normalKind` option `"Box-Muller"`, `"Kinderman-Ramage"` (and `"Inversion"`) (D0613); `psmirnov` and `qsmirnov` take `simulate` and `B`, and `qsmirnov` takes `exact: false` (D0899). New `rnegbin(n, mu, theta)` (MASS's; D1588), and `simulateLm(fit)` and `simulateGlm(fit)` (R's `simulate()` of an lm, glm and glm.nb fit; D1589).
- `report` takes the summary of a fit with `Error()` strata (`aovSummary`): the F tests of every stratum and an effect-size table matched by the rows' strata, in the eight locales.
- The comparisons with forecast use forecast 9.1.0 (CRAN, 2026-12-10) in a new image (rstats-oracle-amd64:4.6.2-w147b); `scripts/oracle.sh` reads an oracle's own image from a line `# oracle-image: <image>`.
- The demo falls back to the previous release when the files of its release do not load within 30 s, and says so on the status line.

### Changed

- `format()` shows a named matrix (`{ rowNames, colNames, values }`, such as `alias`'s `complete` and `partial`) as a table with its names. `exponentiate: "always"` or `"never"` (or `backtransf: false`) for a result that does not use it (`metareg`, `metabias`, a test, a model, `netleague`'s table) is a RangeError; before, it was ignored.
- `survfit` with `id`: the summary table's column `n.max` is `n.id`, as R's. `survfitCoxph` no longer refuses strata and counting-process fits (clusters, offsets, newdata naming a strata variable and the curves of one subject over several rows are still refused; D0834).
- The types of the `r` functions' distribution parameters are `number | readonly number[] | Float64Array`; `RNGkind()` returns the normal kind in effect (it was always `"Inversion"`).
- `emmSummary` and the functions on it: a row whose df is NaN is tested with the normal distribution while the other rows keep their df, as emmeans.
- `rlm` with `method: "MM"` ignores `init`, as R does (it was refused).
- `wilcoxTest`: the exact conditional confidence interval (ties, or zeros for one sample) follows R-devel r91087 (PR#19404; the null distribution of the scores of the data at `mu`); R 4.6.2 gives other ends and levels in many such cases (D0079). The distribution is built once, so large exact intervals are faster. Kendall's pair count (`cor`, `cov` and the correlation tests) takes O(n log n) from 64 observations, with the same integers.
- `lmer`: a fit whose minimiser stopped on the way to theta = infinity now gives the error "the criterion decreases without bound as theta grows" (D0988); under REML with one residual degree of freedom it warns that the parameters are not uniquely determined (D1551). `glmer`'s error "pwrssUpdate did not converge in (maxit) iterations" says what it means and what to do (D1591). The R keys `weights`, `offset`, `subset`, `control`, `start`, `mustart` and `etastart` are no longer "not supported" errors.
- The forecast functions give forecast 9.1.0's wording of its messages (the alpha limits, seasonality, differences, damping and the errors of `nsdiffs`, `ocsbTest`, `seasonaldummy`, `stlm`, `stlf`, `dmTest`, `croston` and `autoArima`), and `croston`'s fitted values are missing up to and including the first demand, as 9.1.0's. `autoArima` fits one observed value as 9.1.0 does (ARIMA(0,0,0) with the value as its mean), `ets` with a model string that is not three characters stops with 9.1.0's message, and `stlm` with a seasonal `etsModel` fits the non-seasonal model with its warning.

### Fixed

- `grubbsTest` with `twoSided: true`: the two-sided p-value is min(1, 2p) of the one-sided p; before, it was 2 min(p, 1 - p), so a sample without outliers got p 0 (reported by rStats Studio; D1564).
- `lmerAnova` and `lmerContest` with `ddf: "Kenward-Roger"`: Sum Sq and Mean Sq of a test of 2 or more df are lmerTest's (they were off by pbkrtest's scaling factor, 0.4 % to 8 %). `lmerStep` lists the terms of `keep` and the aliased terms as lmerTest does, and an aliased term no longer stops the elimination. `lsMeans` takes the means over the full grid of the factors' levels (a mean over an empty cell is NaN, and `pairwise: true` with a non-estimable difference was a TypeError). `lmer` with a criterion that does not depend on theta was an error from the rounding at theta = 1e8; it is now the fit.
- `ets` with missing values and multiplicative errors: the log-likelihood counts log|mu| at the missing times, as R's, so the choice between additive and multiplicative models no longer depends on the scale of the series (D1557); `ets` with a fixed `alpha` stopped at a worse point than forecast's. `ocsbTest` lag selection on short series, and `nsdiffs(test = "ocsb")` on 10 to 14 values of frequency 4, are forecast 9.1.0's (D1555). `nsdiffs` warns as forecast when its test fails (it was silent).
- `mjca` with `lambda` "adjusted" and `subsetcat`: the total inertia is the ca package's. `tobit`, `autoArima` and `arima0` keep the numeric state of their inner fits, so that standard errors, dfbeta residuals and forecast intervals are right for series and covariates near 1e+-300 (they were NaN or infinite). `trimfill` stopped by `maxiter` mirrors the filled studies about the last iteration's estimate, as meta. `emmeans`, `refGrid` and `emmipData` with `regrid`, `biasAdjust` and `sigma` together no longer warn or adjust twice (D1560). `rqSummary` with `se: "rank"` on a response fitted exactly with one residual degree of freedom gives the estimates as both endpoints (D1553).
- The TSDoc of `naOmit` and `aggregate` had duplicate `@param` tags.

### Differences from R and the comparisons

- New entries D1555 to D1593 in differences/ (docs/differences-from-r.md), and about 30 entries rewritten for what is now supported or still left out (D0079, D0531, D0534, D0537, D0612 to D0615, D0617, D0618, D0621, D0732, D0834, D0843, D0862, D0884, D0891, D0899, D0971, D0988, D1111, D1174, D1418, D1541; D1007 removed as resolved). Among them: R's own faults that the comparisons found (D1558 and D1559 `mjca`'s subset analyses, D1560 emmeans adjusting twice, D1564 outliers' `grubbs.test`, D1562 R's `gamma`, `lgamma`, `pgamma` and `qgamma` at hard points) and the choices of this release: D1566 (the back transformation of network meta-analyses through `exponentiate`), D1567 to D1578 (mixed-model weights, subset, Kenward-Roger and lmerTest's functions), D1581 (`coxph` exact), D1583 to D1585, D1586 and D1587, D1588 and D1589, D1590 and D1591, D1592 and D1593.
- forecast 9.1.0 agrees with rStats.js where 9.0.2 did not (croston and easter, meanf, dm.test with a missing end, stlm's bias adjustment, the OCSB lag selection, auto.arima's stepwise search, ses on constant series: D0801 to D0814, D1242, D1247, D1257, D1442), and the comparisons now use it.

### Repository (not in the npm package)

- `scripts/api-ja-extract.mjs`: a key that moves to another category keeps its translation, the file of a category that no longer exists is removed, and the script stops when a key is in two files (1.47.0's Pages build of the Japanese API stopped on other.json's leftovers).
- Warnings in the eight languages for the warnings added in this release and the changed English of forecast 9.1.0's messages; rStats-CS's contracts for the new functions and their fields.

## 1.47.0 - 2026-12-21

The release that finishes, for now, what was known to be left undone (the plan briefs/w147/completion-plan.ja.md and
its triage): warnings in eight languages and result sentences (`report`); the faults and differences of numbers that
the comparisons with R had left open; the UNRESOLVED differences of the randomized comparisons, each fixed, recorded
with its reason in the differences database, or narrowed; every option and option value of the comparisons' list
compared with R (a new area, `gaps`); and the descriptions of the specification rStats-CS. An independent review of the
change (claude-haiku-5.5) found six faults, fixed before the release (experiments/review147-haiku-summary.md). The log
is experiments/w147-log.md with one log per part under experiments/w147/.

### Added

- `report(result, options)` creates APA-style result sentences for hypothesis tests, ANOVA, linear/GLM coefficients, meta-analysis, log-rank tests and Cox models. It supports eight locales, text/Markdown, explicit effect-size results, and explicit common/random pooling for meta-analysis.
- `format()`, `toBlocks()` and `print()` accept `exponentiate: "auto" | "always" | "never"` for meta-analysis effect estimates and confidence limits. The deprecated `backtransf` option remains an alias; specifying both is an error.
- **Warning translation at the display boundary.** `translateWarning()` translates exact catalogued warning messages in the eight built-in locales; `format()`, `print()` and `toBlocks()` translate only warning lists. Unknown messages and all source result/handler warnings remain unchanged. The catalogue also holds the warnings that a run of the whole test suite emitted without a translation (227 shapes, `npm run warning:audit`).

### Changed

- `glmSummary` retains the fitted family, null and residual deviances, their degrees of freedom, AIC and iteration count; `format()` prints these fit statistics after the coefficient table, with quasi-family AIC shown as `NA`.
- `format()` displays `timepoints()` results as separate estimate and variance tables, preserving the numeric result and rendering its NaN cells as `NA` only in the display.
- `metainf()` and `metacum()` results retain the actual usable-study count for each step; `format()` uses it in cumulative labels and prints heterogeneity fields as `.` when fewer than two studies are usable.
- `CoxphResult` retains the confidence level used to calculate its exponentiated coefficient intervals so `report()` does not assume 95%.
- The texts of `format` in its six other languages were reviewed (wording and terms); the Chinese uses half-width parentheses and colons, and its alternative hypothesis joins a Chinese name without spaces (真实的 rho 不等于 0), as the Japanese.
- `metagen`, `metabin`, `metacont`, `metaprop`, `metapropGlmm`, `metamean`, `metarate`, `metacor` and `metainc` leave out a study with a missing value (NaN) as meta does: k counts the other studies, `dataUsage` records the study as missing in its variable, its weights are 0, and with every study missing the pooled values are NaN with k 0 (before, a missing value was an error); `escalc` gives NaN where the missing value enters, as metafor's NA (MD and SMD stopped). The Mantel-Haenszel estimates of `metabin` and `metainc` are those of the studies without a missing value (meta's keeps such a study in one of its two sums, D1496) (D1425, D1497, D1498).
- `nls` keeps the rows of weight 0 in `residuals`, `fitted`, `y` and `weights` (their fitted values at their x), as R's; `nobs` and the residual degrees of freedom still count the rows of positive weight (before, those rows were left out and `naResid` padded them with NaN) (D1447).
- `geeglm` gives the rows of weight 0 their fitted values, linear predictors and response residuals, and Pearson residuals of 0, as geepack's (were NaN) (D1448).
- `geeglm`'s `fittedValues`, `linearPredictors`, `residuals` and `pearsonResiduals` have one value per row of the model frame (the rows left out for a missing value are not in them), as geepack's under na.omit; `geePredict` without new data and `naResid` pad them with NaN under `naAction: "exclude"` (before, they had one value per input row with NaN, whatever `naAction`) (D1436).
- `glmnet` (multinomial): the intercepts sum to 0, as R's (an unpenalised constant; the probabilities are unchanged).
- `lm` and the analyses built on its double-double least squares (anova, aovEz, car's Anova, aov with strata) are about 1.75 times faster for wide model matrices (a factor of 300 levels on 3000 rows: 5.0 s to 2.8 s), with bit-identical results.

### Fixed

- **`forecastFromArima` accepts stats `arima` fits directly.** The forecast-only Box-Cox fields are normalised to no transformation for stats fits, and `forecast()` uses the same path; this prevents an omitted `lambda` from being treated as a transformation and producing `NaN`. Its input check lets sigma2 overflow to Infinity and the state follow the series' scale (a series near 2^1000).
- `dnbinom` with `mu`: a size so large that size + x loses x is the Poisson's to O(1/size) (`dnbinom(1e100, 1e300, { mu: 1e100, log: true })` was -3.6e34; now -116.048, where R gives +5e-101).
- `qccGroups` with every sample label missing is an error, as R's (it gave an empty result); `ranktest`'s `reported()` is given the fit it received, not the inner rank correlation.
- `dataUsage`: the rows of the survival formulas' `Surv` event, `strata()`, `cluster()` and `frailty()` whose value is not among the levels given are `notInLevels` (they were `missing`); `survfit`'s formula form records the rows left out for a group or a missing id with their variable.
- `rlm` with a column above about 1.27e308 in magnitude: the power of 2 that scales the columns for the covariance (and, from this release, the fit and its stopping criterion) is at most 2^1023 (it was 2^1024 = Infinity, so that the column became 0 and the fit "singular").
- `glmConfint` gives the limits when the prior weights are all far from 1 (all 1e100: the estimate to double precision; R stops with an error), profiling with the weights divided by a power of 2; with weights far below 1 under a fixed dispersion, a limit beyond where the fits can be computed in double precision is NaN instead of a wrong value (all 1e-10: was -116.7 for an intercept whose limit is near -8.7e8) (D1495).
- `aovEz` takes factor columns whose names are not syntactic (`__proto__`, `my grp`, `_g`, `1g`, `g-h`), as afex: the row names give them in R's backquotes (`` `my grp`:t ``); before, such a name was an error of the formula, and a between factor named `__proto__` was lost.
- `mcreg` makes an `errorRatio` of 0 or below (or infinite) an error with every regression method, not only Deming and weighted Deming (mcr stops for Deming, WDeming and LinReg and ignores it for Passing-Bablok) (D1364).
- `lmer` with a random-effects column beyond 2^±500 (a slope on x near 1e-301): the deviance, the REML criterion, the random effects and the variance components are computed on the rescaled columns, where θ was minimised (the REML criterion was 19.56 for 19.909 and the ML deviance 71.13 for 19.80 with x a constant of 2^-1000, the slope's SD Infinity and its correlation 0 for -1) (D1095).
- `pmvt` (and `qmvt` and the `mvt` adjustment of emmeans) computes the two-dimensional t by a one-dimensional quadrature over the chi factor, accurate to about 1e-13 relative whatever `abseps` and `maxpts`: the lattice rule with a small `maxpts` gave 3.2e-13 for a far-tail probability of 3.94e-11 (D1120); mvtnorm's own two-dimensional t is 1e-13 to 5e-7 relative off in places (D1119, D1120). The TSDoc example of `pmvt` gave ≈ 0.8807 for 0.87281.
- `gamma(x)` for |x| > 33 is correctly rounded but for about 1 in 400 points (1 ulp) for x > 33 and within 2 ulp for x < -33 (Stirling's form and the reflection in double-double; were up to 2 and 4 ulp).
- `besselJ` and `besselY` of a large order below the turning point return 0 and -Infinity at once where the result leaves the double range (Kapteyn's inequality, Debye's expansion): `besselY(0.9e8, 1e8)` took 2.1 s.
- `naInterp` follows forecast's na.interp in full: the polynomial's degree is at least 1, a cycle position never observed no longer makes the filling NaN (it recursed until the stack ran out), the result falls back to the linear interpolation when it leaves half the observed range beyond either end, and the observed values are returned as given; `tsoutliers` (and so `tsclean`) runs each pass on the series the pass before interpolated, as forecast's, so that missing values no longer change which outliers are found and their replacements; `nsdiffs` keeps missing values in place instead of dropping them (which moved the later values to other seasons). The values differ from R's only where R's stl takes a wrong robustness scale on series of even length (D0800) (D1444).
- `decompose` accepts missing values at the start and the end of the series, as R's (an internal one is R's error "time series contains internal NAs"); `thetaf` without a seasonal period accepts missing values (ets skips them, as R's; R's warning "n missing values deleted") and stops with one, as R's; `ppTest` accepts one missing value at the end, computed as tseries' (D1443).
- `ksmooth` gives NaN at the evaluation points whose kernel window holds the x of a missing y, as R's (from 1.43.0 the pair was left out); a pair with a missing x is still left out (R counts its y at the upper points) (D1429).
- `pageTest` ranks a missing value after the observed values of its block (several in their order), as PMCMRplus's pageTest, in the matrix, long and formula forms (before, an error; the formula form dropped the row); one block keeps giving R's value (D0678, D1325).
- `glmConfint` checks that every limit is a root of the profile: where the profile is flat up to where its fits leave the double range (separated or saturated binomial data) the limit is infinite (it was the point where the fits broke down, such as 745.14 or 2e13); where the computed profile jumps over the cutoff (restricted fits reaching other maxima) it is NaN; for an exact fit with an estimated dispersion the Wald limits, which the profile's tend to (D1500).
- `spline` and `splinefun` with knots whose range is outside [2^-100, 2^100] (about 1e±30 and beyond) build the spline in x / 2^k, so that the squares and cubes of the spacings no longer overflow or underflow (NaN, infinities or wrong values before, as in R; D1504); a derivative of a spline so rescaled is no longer NaN where it is 0.
- `constrOptim` stops, as R, where f moves against the barrier's direction between outer iterations (convergence 11, "Objective function increased (decreased) at outer iteration i"), and its `value` is f evaluated at the solution (it lost f where f was far below the barrier, e.g. 0 for f of 1e-300); D1510.
- `nlm` takes `ndigit` as R: truncated to an integer, 0 an error ("minimization function has no good digits in nlm"), a negative value 15 digits (D1508).
- `density` with `from` and `to` inside the data leaves out the points beyond `to + 4 bw`, as R (they added their kernel's tail before: 1.4e-5 relative off R).
- `lowess` decides which points are fitted (the `delta` cut) on the x given, as R: the x centred first made `x + delta` round otherwise, so that on a grid such as 0, 0.01, ... the fits were at other points than R's (3.8e-3 relative off R).
- `chol` scales each row by the reciprocal of its pivot, as LAPACK behind R, so that a matrix whose leading minor is 0 up to rounding is decided as R decides it; `rWishart` of such a Sigma stops with R's "'scal' matrix is not positive-definite" (it drew from it before).
- `rmaGlmm` and `rmaMv` compute AICc as metafor, AIC + 2q(q + 1) / max(n − q − 1, 1): with as many parameters as observations (n − q − 1 ≤ 0) it was 2q (q + 1 − n) smaller.
- `rmaGlmm` notes "Some yi/vi values are NA." after a study estimate escalc recoded from ±Inf or a table drop00 leaves out, and counts the tables left out ("1 study with NAs omitted from model fitting.", as metafor; it said "Studies with NAs omitted ...").
- `rmaMv`: a correlation (rho, phi) whose fit ends on a bound of its range is fitted once more from the other side and the better fit kept: GEN on equal estimates went to rho −1, a lower maximum than metafor's +1.
- `powerRocTest` of binormal parameters refuses some but not all of `FPR11`, `FPR12`, `FPR21`, `FPR22` ("FPR11, FPR12, FPR21 and FPR22 must all be given for partial areas (or none of them)", as pROC's help requires): it took a missing upper limit as 1 and a missing lower one as 0 (D1522).
- `density` (and `smoothRoc`'s density smoothing) with a bandwidth outside [2^−100, 2^100] computes on the data times a power of 2 and brings the result back exactly: near 1e−306 the kernel's 1/bw overflowed to NaN; the result no longer depends on the units (D1524).
- Venkatraman's tests in `rocTest` count a permutation whose E ties the observed E (up to rounding) as at least as extreme: the side of an exact tie was the sums' rounding before (pROC has the same, D1523).
- `timeROC`'s TP and FP at the cut below every marker are NaN (R's NA) when the group is empty at that time (no case of the cause, or no control left); they were 1.
- `metareg` of effects far larger than their standard errors (equal effects near 1e293, standard errors near 1e−7) takes the effects relative to their common value and adds it back to the intercept: it stopped with an error about non-positive sampling variances (their squares underflowed under one scale for both); where the effects themselves differ by more than 2^1000 times their standard errors it stops with "metareg: the effects and their standard errors are too far apart in scale (more than 2^1000) for the variances to be represented" (D1528).
- `mjca` with the adjusted lambda computes colcor from each active category's adjusted inertia (its share of the off-diagonal tables of the Burt matrix) as the ca package: on small data, where some of the indicator's J − Q dimensions have singular value 0, colcor exceeded 1 (1.427 where R has 0.908).
- `seSpPPVNPV` with `iid` gives R's warnings ("no non-missing arguments to max; returning -Inf", "NAs introduced by coercion to integer range") where an evaluation time comes before every observed time, as R; it gave them at every time without a case (also after a censoring or an event of another cause).
- `glmConfint` gives an infinite limit where the profile levels off below the cutoff (the same signed root at a point and at twice its distance): an inverse Gaussian fit with the log link whose group coefficient's profile stays at 1.77 < 1.96 gave a limit 1178 standard errors out, where its fits overflowed; separated poisson data give ±Inf where they gave NaN (D1500).
- `isoMDS` is MASS's optimizer: optim's BFGS on Kruskal's stress with `reltol` = `tol` and `abstol` 0.01 (a stress of 0.01 per cent counts as a perfect fit). It stopped at its own tolerance test where R goes on (3.2603 where R reaches 3.2155) and went on to 0 where R stops below 0.01 per cent; its trace and result are now R's, line by line (D0709).
- `rlm` takes its stopping criterion and its weighted least squares over the columns divided by powers of 2: with a column near 1e300 and a case weight of 1e8 the criterion overflowed to NaN, so the fit never stopped and ended with "'x' is singular"; it now converges as on the same data times 2^−1005 (D1261).
- `survreg` and `tobit` take a trial cut back from a worse one without the convergence test when it improves on the last accepted point, as R's survreg: with a coarse `relTolerance` (0.5) the fit stopped at the cut-back point, within the tolerance of the last one, where R goes on (−92.77 where R reaches −80.89).
- `mjca` with `subsetcat` keeps the rows that hold no category of the subset and up to min(J_sub, J − Q) dimensions (the subset matrix is centred with the full table's masses): it stopped with "empty active category" on such a row and kept J_sub − Q_sub dimensions, none where the subset has one category of each variable; the Burt subset analysis now has the ca package's singular values, inertias and column results.
- `coxph` (and `survfitCoxph`, which fits one): the warning "For numerical accuracy, tolerance should be < eps" where
  `control.tolerChol` is not below `control.eps`, as R's `coxph.control` (the fit goes on, as R's).
- `survreg`: a scale given with the `rayleigh` distribution gives R's warning "Rayleigh has a fixed scale, user
  specified value ignored", as the exponential distribution already did.
- `coxZph` of a fit from a formula with the user's `terms` groups: a group that is exactly the columns of one formula
  term is named by the term and a single column by its coefficient's name, as R names them (they were `g<k>` and
  `x<column>`, the names of a fit from arrays).
- `contrast`: `reverse` now reverses trt.vs.ctrl, trt.vs.ctrl1, trt.vs.ctrlk and dunnett (the control minus each
  treatment), consec (each level minus the next) and mean_chg (the changes negated), as emmeans; it was ignored there.
  `simple = "each"` gives the simple contrasts of each variable within the levels of the others, bound into one grid
  as emmeans' data frame of its list of them ("." in the columns a part has none of; each part keeps its families and
  adjustment, and the summaries list the notes of only some parts after "The following messages apply only to some
  rows:"); it gave an empty table. A name in `simple` that is not a variable of the grid (`"all"` too) is an error (it
  gave an empty table).
- `emtrends`: the trends of the ordinal probability modes (cum.prob, exc.prob, prob, mean.class; clm, clmm, polr) and
  of a clm with a scale model in every mode are the difference quotients of the mode's values, with the delta-method
  standard errors from their Jacobians, as emmeans (they were 0 with standard errors 0); `regrid` other than
  "response" gives the trends of the values on that scale, as emmeans (it was an error), and "identity" is "response".
- `emmTest` with `joint: true`: a group with non-estimable rows is tested on its estimable part, with the note "e",
  as emmeans and `jointTests` (it was NaN, "nonEst").
- `emmeans`, `refGrid` and the other grids: a covariate kept as a factor (`covKeep`) takes part in the detection of
  nesting from the data, as emmeans (`x %in% (A*B)` for a covariate whose values each occur with one combination);
  the summaries say "Results are averaged over the levels of: 1 nuisance factors" and "Degrees-of-freedom method:
  user-specified" as emmeans.
- `rmaMh` and `rmaPeto` take `bi` or `n1i` and `di` or `n2i` independently, as metafor (a mixed form was an error);
  `rma`'s EB estimator no longer bounds its root by `control.tau2Max` (PM's and PMM's bound in metafor; a root beyond
  it gave NaN); `metabias` defaults to the Harbord test for the odds ratio when `counts` are given, as meta (Egger
  before).

### Differences from R and the comparisons

- New entries D1495 to D1554 in differences/ (docs/differences-from-r.md): R's own faults that the comparisons found (rStats.js computes the right values), deliberate differences, and the differences left unexplained, each with its experiments.
- Comparisons with R: every option and option value of the randomized comparisons' list that no comparison reached
  before (236 options, 265 values and naResid at the start of W4) is now compared on covering arrays, in a new area of
  experiments, `gaps` (experiments/fuzz1351-gaps-*.R, test/fuzz1351-gaps-*.test.ts, fixture
  test/fixtures/fuzz1351/gaps.json), or exempt with its reason (briefs/check-1.35.1/exempt.json).
- Differences from R: D1536 (`glmer` fits where lme4's penalised IRLS ends in NaN), D1537 (`survfitCoxph`'s
  `at.stdErr` is the standard error of the cumulative hazard; R's `summary(fit, times)` gives that of the survival),
  D1538 (emmeans' emtrends adds the offset argument to the trends), D1539 to D1545 (emmeans: contrast's reverse with
  pairwise, regrid "identity", the contrasts not supported (exclude/include with interaction contrasts, simple as a
  list, combine), the df of a joint test, the mean of the class probabilities, joint_tests' errors, the static offset
  column), D1546 (netmeta's reference group when none is given), D1548 (emmeans' emtrends of a clm with a scale model
  in the latent, linear.predictor and mean.class modes are not the difference quotients of its own emmeans;
  rStats.js's are).
- D1547: the far-tail p-value of Grubbs' test type 10 is R's cancellation (issue #551); D0616 corrected (`glm` takes formulas since 1.15.0).

### Repository (not in the npm package)

- rStats-CS (repository only; no change to src or the npm package): the fields that tools fill. Overloads carry their
  own TSDoc summary (also in `ui-api-metadata.json` as an optional overload `description`); options of inline type
  literals are documented from their `/** */` comments, dotted `@param options.x` tags and "`x`: ..." prose; an
  argument of a later overload takes the `@param` of the same name in another overload. Object results list their
  fields from the TypeScript return types (5429 fields, with `tsType`, `required` and the overloads that return them).
  `errors.warnings` lists the catalogued warnings each function can emit (`spec/rstats-cs/warning-evidence.json`, built
  by `scripts/rstats-cs/build-warning-evidence.mjs` from the warning sites reached through the call graph and the
  `npm run warning:audit` capture; empty for the 450 functions that reach no warning machinery). Option defaults: none
  for a required option or a `null` "not given", none read from an options bag's prose ("omit") or from alternatives
  ("Default 8 or 4.685"); densityPlotData's cut 3 restored. `check-exports.mjs --unverified` lists the shape checks it
  cannot decide (84 -> 1: conditional types, open strings and named recursive types are now checked).
- rStats-CS: every result field has a description (the fields documented as `/** @internal text */` now put the text before `@internal`); a default stated for some cases only ("default X for A, else Y", "Default 1 with robust, otherwise 2") or followed by more of an expression ("Default 2^-39", "default 1/2") is no default (20 options read wrongly before, among them the meta functions' `methodTauCi`, `stl`'s `inner` and `outer`, `coxph`'s `control.tolerChol` and `escalc`'s `add`; found by rstats-ui's round trip); the judgement fields of 188 contracts and the `when` of the 401 catalogued warnings filled by `llm-fill` and `scripts/rstats-cs/fill-warning-when.mjs`.
- The documents (README in English and Japanese, llms.txt, the analysis guide's chapter 12 on warnings in other languages, `report` and `exponentiate`), the glossary and the Japanese API reviewed and brought up to date.

## 1.46.0 - 2026-12-17

### Added

- **`levels`: the coding and the order of categories.** An option `levels`, a record from an argument's name (or, in a
  formula, a column's) to its values in order, as R's `factor(x, levels = ...)` (briefs/levels/design-a-levels.ja.md):
  two values `[<0 value>, <1 value>]` for the event of the survival functions (`status` of `survfit`, `survdiff`,
  `coxph`, `survfitCoxph`, `rmst2` (and its `arm`) and `survivalROC`, `event` of `survreg`, the event column of
  `Surv()` in the formulas of `coxph`, `survreg`, `survfit`, `coxme` and `survSplit`), the response of `clogit`, `glm`
  (matrix form, binomial),
  `svyglm`, `glmnet` and `cvGlmnet` (binomial), `geeglm`, `btm` (`outcome`) and `cochranQTest`, the treatment of
  `match`, `weightit`, `balTab` (`tr`) and `trimWeights` (`treat`), and the pilot data of `ssizeCT`, `powerCT`,
  `ssizeEpi`, `powerEpi` and `numDEpi`; an order, whose first value is the control of the many-to-one tests
  (`dunnettTest`, `kwManyOneDunnTest`, `manyOneUTest`, `kwManyOneConoverTest`, `glhtDunnett`, `frdManyOneNemenyiTest`,
  `williamsTest`, `shirleyWilliamsTest`), sets the direction of the pairs of the all-pairs tests (`pairwiseTTest`,
  `pairwiseWilcoxTest`, `TukeyHSD`, `kwAllPairsDunnTest` and the other `kwAllPairs*`, `dunnTest`, `tukeyTest`,
  `gamesHowell`, `dscf`, `scheffeTest`, `tamhaneT2`, `frdAllPairsConoverTest`), the first sample (`x`) of the formulas
  of `tTest`, `wilcoxTest`, `varTest`, `ansariTest`, `moodTest` and `ksTest`, the treatments of `pageTest` and
  `free1way` (`groups`), the rows and columns of `chisqTest` and `mcnemarTest` (two factors), the weights of `kappa2`,
  the causes and groups of `cuminc`, the groups of `survfit` and `survdiff`, the classes of `naiveBayes`, `lda` and
  `glmnet` (multinomial), and the order of the output of `tableOneSmd`, `tapply`, `split` and `aggregate`. Values are
  matched as R's `as.character` (numbers by their 15 significant digits, booleans as `"TRUE"` and `"FALSE"`); `null`,
  `undefined`, NaN and the empty string stay missing (D1488). In the array forms a value not listed is an error (a
  RangeError named `LevelsError`, with `messageId` and `params`; D1489); in a formula it is missing, as with R's
  `factor()`, and its row is left out (`dataUsage`'s reason `notInLevels`; an error with `naAction: "fail"`). A key
  that is neither a column of the data nor a variable of the formula gives a warning. The existing `levels` options
  (`glm`, `glmer`, `multinom`, `polr`, `clm`, `clmm`, `lda`, `modelMatrix`, `jonckheereTest`, `xtabs`, `loglm`,
  `balTab`, `btm`, `multiclassRoc`) take numbers and booleans too, with the same meaning; `lda`'s `groupLevels` stays.
  Compared with R on the data coded by `factor(x, levels = ...)` (experiments/levels146/01-05), and every function's
  call with labels and `levels` against its call on the data recoded by hand, whole results
  (test/levels146Same.test.ts). Where R differs: `geeglm` takes a factor response that R's stops on (D1490); a control
  group without observations is an error, where PMCMRplus takes the next level as the control (D1491); `kappa2`
  weighs the categories in the order given, where irr sorts them as text (D1492). The types `LevelValue`,
  `LevelsOption` and `LevelsErrorId`; new options arguments for `cochranQTest`, `dscf`, `gamesHowell`, `tukeyTest`,
  `scheffeTest`, `tapply`, `split` and `aggregate`.
- **`dataUsage`: the observations used and left out.** Every hypothesis test and model fit (299 functions:
  `experiments/levels146/06-datausage/targets.json`), and every result made from a fit (summaries, analyses of
  variance, confidence intervals, predictions, estimated marginal means, ...), reports in its field `dataUsage` what it
  counts (`unit`: rows, pairs of a paired test, blocks, studies of a meta-analysis, subjects, series, the cells of a
  table of counts, groups of counts of successes and trials or of a mixed model's grouping factor), how many units it
  was given (`nInput`) and used (`nUsed`), and those left out by reason (`missing`, `missingWeight`, `zeroWeight`,
  `nonFinite`, `missingLabel`, `notInLevels`, `incompletePair`, `incompleteBlock`, `emptyGroup`, `invalidValue`, and
  `unmatched`: the units `match` found no match for, in no pair) and variable, with their 0-based rows (`dropped`), and the counts of each sample, group, fit of a comparison, subject or
  grouping factor's levels (`parts`). Also when nothing was left out (`dropped: []`). Not an R object: its counts were
  compared with R's `nobs()`, `naprint(na.action)`, the degrees of freedom of the complete cases, `n.id` and `ngrps()`
  (experiments/levels146/06-datausage/01-counts). `nUsed` of a Cox model is the rows used (R's `fit$n`), not R's
  `nobs()` (the number of events). The types `DataUsage`, `DataDrop`, `DataUsageUnit`, `DataDropReason` and
  `DataUsageResult`.
- **`format`, `print` and `toBlocks`:** the counts in one line at the end of a result, in the 8 languages ("n = 48 (2
  rows left out for missing values: 1 row in x, 1 row in group)", "n = 50 (none left out)", "n = 4 cells (none left
  out)"); `toBlocks` gives it as one block (`{ type: "line", text: { msg: "usageLine", ... } }`). It replaces R's line
  "(2 observations deleted due to missingness)" where a fit had it.
- **rStats-CS:** the shared type `data-usage` (with `data-usage-unit`, `data-drop`, `data-drop-reason`) and the result
  field `dataUsage` in the contracts of 297 functions (written by the scaffold from TypeScript; the hand-written
  contracts and their record types list it too); the check of the TypeScript shapes verifies recursive types. For
  `levels`, the shared type `level-list` (with `count`, `meaning`: binary, ordered or reference-first, and
  `valuesFrom`), `level-list-map` and its `keys` (`key` or `keysFrom`) in the contracts of 80 functions; the unused
  `factor-level-map` is removed.
- **rStats-CS: the roles and scales of the data inputs** (for an application's column pickers and `rstats-ui` 0.2.0):
  the shared types `data-role` (response, predictor, covariate, group, time, event, strata, subject, cluster, weight,
  offset, exposure, frequency, success-count, failure-count) and `data-scale` (continuous, ordinal, binary, count,
  nominal, survival-time); `dataRole` and `acceptedScales` on 728 arguments and options; `columnRoles` on 94 selectors
  of the formula overloads (the left side, a simple column of the right side, or a position of `Surv()`, `strata()`,
  ... ; transformations and interactions are left undecided); and the `role` of the 38 keys of `levels` taken from the
  data's columns. Written as reviewed overlays (`spec/rstats-cs/overlays/roles`) and copied into the contracts by
  `scripts/rstats-cs/apply-overlays.mjs`; every value records its source and evidence.
- **rStats-CS: preflight rules for every error condition** (2597): a condition has either a `preflight` block (906: the
  overloads, an expression in a small language without `eval`, the inputs it reads, and its status) or a reason why it
  cannot be checked before the computation (`preflightUnsupported`, 1691: 610 of them are checks of the choices that the
  form's own validation does). `scripts/rstats-cs/lib/preflight-expr.mjs` evaluates the expressions (comparisons,
  arithmetic, `and`/`or`/`not` and 15 predicates such as `allFinite`, `sameLength`, `countDistinct`, `anyMissing`;
  an input that is not given takes its default, or makes the rule not apply), and
  `scripts/rstats-cs/verify-preflight.mjs` checks each expression against the verified call that raises the error and
  the valid calls of the overload: 752 rules are verified (an application should treat only those as errors).
- The analysis guide's chapter 14 (missing values) has a section on `dataUsage`, and the new chapter 16 is on `levels`
  (the labels of events, the control group, and the options that existed before, such as `roc`'s `levels`).
- **`pageTest`'s formula form takes `naAction`** (`"omit"`, the default, or `"fail"`), as the formula forms of
  `friedmanTest` and `quadeTest` (PMCMRplus's `pageTest` has no formula form; experiments/levels146/09-fixes/01).
- **`coxph`'s formula form takes `id`** (an array parallel to the rows of the data, or a column's name), as survival's
  `coxph(..., id = id)`: rows with a missing id are left out (an error with `naAction: "fail"`), `nId` is R's `n.id`,
  an id with more than one event among the rows used makes the variance robust, clustered by id unless the formula
  has `cluster()`, and with `Surv(start, stop, status)` `dataUsage` counts the subjects. Not with a frailty() or tt()
  term, and `survfitCoxph` refuses a fit whose variance the ids made robust (D1493). experiments/levels146/09-fixes/02,
  03.


- **Meta-analysis formatting:** summaries include study counts, heterogeneity intervals/tests and pooled estimates; leave-one-out and cumulative tables include study names, tau², tau and I². Subgroup summaries show common/random effects, confidence intervals and subgroup tests. `metagen` accepts `sm` as display metadata without changing calculations.
- **Meta-analysis study labels:** `studlab` is accepted by the meta-analysis functions as one non-empty label per input study (duplicates are allowed). Results retain the labels; `metainf`, `metacum` and `trimfill` carry them into their step and filled-study rows. The formatted meta-analysis output uses them as row names.
- **`format`, `print` and `toBlocks` back-transformation:** ratio measures (OR, RR, HR, IRR and ROM) are exponentiated for display by default; `backtransf: false` keeps the logarithmic scale.

### Changed

- The results of `confint`, `predict`, `glmConfint`, `glmPredict`, `confintRma`, `predictRma`, `predictRmaMv`,
  `regtest`, `netmeasures`, `netsplit`, `predictLoess`, `boxTest`, `dmTest` and `checkresiduals` declare `dataUsage` in
  their types.

### Fixed

- **`emmeans`** (and the reference grid) of an `lm` or `glm` fit whose numeric column the formula's `levels` made a
  factor took the column as a covariate, reduced it to its mean and stopped on "factor dose has new level ..."; the
  grid now reads the fit's factors in the order of `levels`, as R's emmeans (experiments/levels146/05; EM1).
- **`metamean`** left out a study with a missing mean without a word, where a missing study value is an error in the
  other meta functions (D1425); a missing or infinite mean is now the error "metamean: means must be finite" (DU1).
- **`coxph` with `id` and without `start`** (one or more rows per subject, right-censored) gave the model-based
  variance when an id had more than one event, and `robust: true` clustered by row; as R, the variance is now robust
  and clustered by id with or without `start` (experiments/levels146/09-fixes/02, 03; DU2).
- **`qccGroups`** made an observation whose sample id is NaN a group of its own ("NaN") but left it out with a `null`
  id; a NaN id is now missing too, as R's NA (R makes its NaN a group; D1494, DU3).

## 1.45.1 - 2026-12-16

A debugging release: no new functions. The event indicator of the survival functions' array forms is read as R's
`Surv()` reads it, as the formulas already did: 0/1 (1 an event), 1/2 (2 an event; the coding when the largest value is
2) or true/false (true an event), with one shared reader (`src/internal/eventCode.ts`) for the formulas, `survSplit`
and the array forms of `survfit`, `survdiff`, `coxph` (with and without `start`), `survfitCoxph`, `clogit` (its `y`),
`survivalROC`, `survreg` (right and left censoring) and `rmst2` (per arm). A value no coding defines stays an error in
the array forms and names the values found (R makes it NA with a warning; D1481). A second audit, of the order of
categories (briefs/levels/order-audit.md), found four faults, each checked against R first; and `format` and `print`
show the missing cells of analysis-of-variance and model-comparison tables empty, as R's `print.anova`. The audits are
briefs/levels/audit.md and order-audit.md, the R comparisons experiments/levels/ and experiments/levels-log.md;
reliability/bugs.json EV1-EV7, OR1-OR6, PF1, differences D1481-D1487. The independent review (a Sonnet agent)
found the numeric order of classes still as text in `lda` (OR5); `loglm` had it too (OR6).

### Changed

- **1/2 and logical status in the array forms:** `survfit`, `survdiff`, `coxph`, `survfitCoxph`, `clogit`, `survivalROC`
  and `rmst2` accept the 1/2 coding and booleans (before, 0/1 only; `survreg` already did). Their results equal R's for
  the 0/1, 1/2 and logical codings of the same data, but for `survivalROC`, whose R version reads a 1 as the event
  whatever the coding (D1483). The reading is of the whole vector, as R's before rows are dropped.
- **Errors:** a status no coding defines (`[0, 1, 2]`, a 3, 0.5) is a RangeError naming the values found, a status of
  strings or one mixing numbers and booleans a TypeError, in every array form. `coxph` with `start` and `survreg`
  dropped such rows with R's warning before; `clogit`'s message no longer names the element.
- **Survival formulas:** `Surv()` chooses the 1/2 coding when the largest value is 2, as R (before: only when every
  value was 1 or 2), so a status of 0, 1 and 2 makes the 0s missing, with R's warning, as R.
- **`format` and `print` of analysis-of-variance and model-comparison tables:** missing cells are empty, as R's
  `print.anova` (the first model's test of `lmerAnova` and `glmerAnova` of several fits, `nlsAnova`, `polrAnova`,
  `drop1`, `add1`, `step`, `glmNbAnova`, `multinomAnova`, `clmAnova`, `anovaLoess`, `coxmeAnova`, `loglmAnova`; NaN or
  NA before; the anova of lm and glm already were). Recognised by their columns: a degrees-of-freedom column beside a
  p-value or AIC column, two rows or more, no estimate column (PF1).
- **Unchanged, as R (checked):** `qccGroups` sorts the sample IDs ("S1", "S10", "S2"; D1485), `rmaMv`'s AR and HAR take
  the sorted levels of a text inner variable as the times (D1486), `jonckheereTest` with an empty listed level gives
  the test without it (DescTools, PMCMRplus; clinfun stops, D1487).

### Fixed

- **`coxph` with `start`** (counting-process data) took a 1/2-coded status as 0/1: the 2s (events) were dropped with
  a warning and the 1s (censorings) counted as events (EV1).
- **`survSplit`** made a status of strings silently missing; it is now Surv()'s TypeError. A status value no coding
  defines is NaN with R's warning (before: copied), and the 1/2 coding is chosen as R's (EV2).
- **`btm`** read an outcome of strings with `Number()`, so other text silently made the contest missing; the outcome
  must be numbers or booleans (TypeError naming the values; R's BTm stops too) (EV3).
- **`trimWeights`** took any `treat` value other than 1 and true as a control; `treat` is now 0/1 or booleans, other
  values an error as `weightit`'s `tr` (EV4).
- **`rmst2`'s default tau** counted a raw 1 as an event also in a 1/2-coded arm, where 1 is a censoring, as survRM2:
  when both arms end with a censoring it took the larger largest time. It now reads the arm's coding, so the three
  codings give the same tau (D1482, EV5).
- **`Surv()` in the formulas** with a status of 0, 1 and 2 made the 2s missing where R makes the 0s missing (EV6).
- **`survreg`'s array form** made a string event silently missing and chose the 1/2 coding whenever a 2 was present
  (EV7).
- **`lda` with `groupLevels`** that leave out an observed class kept those rows out of the class means but in n (a
  wrong fit, silently); they are now missing, dropped as R's `lda` with `factor(g, levels =)` in a formula drops them
  (an error with `naAction: "fail"`; R's `lda` on a matrix stops, D1484) (OR1).
- **`naiveBayes`, `glmnet` and `cvGlmnet` (multinomial)** sorted numeric classes as text (1, 10, 2); they are in
  numeric order (1, 2, 10), as e1071 and glmnet (OR2, OR3).
- **`contrast`** ignored `ref` with `trt.vs.ctrl1` and `trt.vs.ctrlk`; a given `ref` now overrides their first or last
  level, as emmeans, also with `exclude` and `include` (OR4).
- **`lda`** (matrix and formula forms) sorted numeric classes as text (1, 10, 2): `lev`, `prior`, the class means and the
  posterior columns are now in numeric order (1, 2, 10), as R's `lda` (OR5).
- **`loglm`** on a data frame sorted the levels of a column of numbers as text: the fitted values, the table and the
  parameters are now in numeric order, as R's (OR6; the deviance and the tests were not affected).

## 1.45.0 - 2026-12-15

rStats-CS, a language-neutral, machine-readable specification of every public function, now lives in the repository
(`spec/rstats-cs/`, not in the npm package), and the checks of the library that built it found and fixed 19 faults.
The calculations of valid inputs are unchanged apart from the fixes below.

### Added

- **rStats-CS** (`spec/rstats-cs/`): one JSON contract per public function (923 functions, 1036 overloads), checked by
  JSON Schemas (draft 2020-12) and against the TypeScript declarations (`npm run spec:validate`, also in CI). Each
  contract gives the arguments and options with their types, defaults and the shared types of `common-types.json`, the
  result type, the implementation and the tests, R comparisons and random-input cases that check it; and, for user
  interfaces, labels (English and Japanese), help texts, option applicability, value ranges and the error conditions.
  Every field records where it came from (`typescript`, `tsdoc`, `scaffold`, `human`, `llm`, `verified`): the
  judgement fields were drafted by an LLM (anthropic/claude-haiku-5.5) and every claim that can be run was checked by
  running the library (`scripts/rstats-cs/verify-claims.mjs`): verified claims are marked so, refuted ones removed,
  the rest stays marked `llm`. Tools: `npm run spec:scaffold` (regenerates the machine fields, keeps the others),
  `spec:inventory`, `spec:coverage`, `spec:ui-metadata`, `spec:ui-gaps`. A package that builds settings screens from
  these contracts is planned separately.
- Parameter descriptions (`@param`) for many functions, and named options interfaces in place of inline object types
  (no change to what they accept), with their Japanese translations.

### Fixed

- `sampleInt` (and `sample`) without weights and without replacement: a size of 2^32 or more now fails with rStats.js's
  message "n must be less than 2^31 to sample without replacement with size above n / 2"; the output was allocated
  before that check, so the engine's "Invalid array length" came first. No draw is taken before the error, and every
  other sample is the same as before (reliability/bugs.json SI1).
- `pretty` with an `n` near 2^31 and `tabulate` with `nbins` (or a bin) near 2^31 killed the whole process (V8's
  "invalid table size", heap out of memory); a result of more than 2^27 values is now a RangeError before it is
  allocated (R stops on its memory there; D1475; LB1, LB2).
- `smoothSpline` with a fractional `nknots` is the error "'nknots' must be an integer" (it failed with the engine's
  "Invalid array length"; R fits nonsense with "should never happen!": D1476); `diffinv` truncates a fractional `lag`
  or `differences`, as R (it failed the same way) (LB3, LB4).
- `contrast` with `trt.vs.ctrl` or `dunnett` and a fractional `ref` is an error, as emmeans' (it gave contrasts
  against an undefined level, "a - undefined") (LB5).
- `epiSsninfb`, `epiSsninfc`, `epiSssupb` and `epiSssupc` check `type` (an unknown one was ignored), and the epiR
  sample sizes and powers refuse `alpha` 0 or 1, as D1314 says (`epiSssupb` gave the power 2 at `alpha: 1`) (LB6, LB7).
- metafor's `level` outside [0, 100] is an error in `confintRma`, `predictRma`, `regtest`, `predictRmaMv`,
  `confintRmaMv` and `rmaGlmm`, as metafor's (a negative level swapped the interval's ends); `rmaMv` checks `Rscale`
  also without `R` (LB8, LB9).
- `loglin` and `loglm` refuse a negative `start` (it gave a negative deviance), as R; `mleProfile` refuses an `alpha`
  above 1 without `zmax`, as R (LB10, LB11).
- `contrasts` that is not an object is a TypeError in every formula model (`lm`, `glm`, `multinom`, `polr`, ...): the
  characters of a string were read as variable names (R ignores it with a warning; D1477) (LB12).
- `lmDiagnosticsData`'s `idN` is truncated and must be from 0 to the number of points, as plot.lm's `id.n`;
  `funnelPlotData` refuses an unknown `reference` (and an abbreviation selects the reference it matches);
  `powerRocTest` refuses an unknown `focus` in every form (D1477) (LB13-LB15). The default `idN` (3) is cut to the
  number of points, so a fit of one or two points still works.
- `ocsbTest` refuses a negative or fractional `maxlag`, as forecast's (-1 gave a statistic); `monthdays`, `bizdays`
  and `easter` refuse a fractional `startYear`, `startPeriod` or `n` (a year 2000.5 counted a leap February); `ppr`
  truncates a fractional `optlevel`, as R (it rounded 0.5 to 1) (LB16-LB18).

## 1.44.7 - 2026-12-15

A debugging release: no new functions. Obuchowski's variance of a ROC curve (`varRoc` with `method: "obuchowski"`, and
the two curves' variances of `powerRocTest` with Obuchowski's method, from roc objects and from parameter lists) is
Obuchowski and McClish's (1997) equation 4 again, as pROC's `var`: it leaves out the covariance term 2 f g Cov(A, B) of
the delta method on purpose, to make planned sample sizes conservative (the paper's pp. 1532 and 1534; pROC documents
it in its issue #168). From 1.28.0 to 1.44.6 rStats.js added the term, taking pROC's omission for an oversight (Choice
16 of oracle/tests128-behaviour.md, the report R005); the paper was checked by an outside reader
(experiments/r005-obuchowski-paper.md). The variances and powers now equal R's; `covRoc` is unchanged (equation 5 keeps
the cross terms, as pROC). reliability/bugs.json OB1; D0890 rewritten without the term.

### Changed results

- **`varRoc(r, { method: "obuchowski" })`** is R's `var(r, method = "obuchowski")`: for a full AUC larger than before
  (0.005466 instead of 0.004872 in 1.28.0's experiment 8, about 12 %), for a partial AUC sometimes smaller. It no
  longer equals `covRoc(r, r, { method: "obuchowski" })`.
- **`powerRocTest` with Obuchowski's variances** (a list of binormal parameters, or two curves with
  `method: "obuchowski"`) gives R's power, sample size and level: for a full AUC a lower power and a larger sample size
  than before (0.4304 instead of 0.5826 in experiment 9).

## 1.44.6 - 2026-12-15

A debugging release: no new functions. A number given by position as `NaN` (R's `NA`) does not pass checkOptions,
which sees only options. Every numeric positional argument of the exported functions (`scripts/positional-null-sweep.mjs
--numeric`, 472) was given `NaN` where it is not data or a distribution's parameter: the 12 optional ones of 1.44.4's
sweep, compared with the argument left out, and 293 calls of 122 functions (the power and sample size functions, the
selfStart models, uniroot, ma, nextn, kmeans, the random numbers' n and others), each in a worker with a time limit
(experiments/posnan1446). Four failed inside or gave another value; the rest were already an error or `NaN`, as R's
`NA` (shewhartRules' center gives no runs, as qcc's `shewhart.rules`). The log is experiments/posnan1446-log.md;
reliability/bugs.json PA1-PA3. GLM-5.3 Flash's review of the change found two more (kpssStatistic's negative lag,
powerFree1wayTest's n = 10.5), fixed here.

### Changed results

- **`ma`'s order** NaN, below 1 or not whole is an error (`argument 'order' is NaN (R's NA)`, `'order' must be a positive
  integer`, forecast's `order must be an integer`); it failed with an invalid array length.
- **`powerFree1wayTest`'s n** NaN is an error, as R's `power.free1way.test(n = NA)`, and so is an n not a positive
  whole number ("'n' must be a positive integer", the check that rfree1way has; R takes 10.5, D1474); both failed with an
  invalid array length (`null` still solves for n).
- **`kpssStatistic`'s lag** NaN, negative or not whole is an error; NaN, negative and 0.5 gave the statistic of lag 0.
- **`kmeans`' centers** NaN is an error naming `centers`; the message named an inner function's option.

## 1.44.5 - 2026-12-15

A debugging release: no new functions. An option given as `NaN` is R's `NA`, as a `null` one since 1.44.3: the
contract audit's new property option-nan (each numeric option set to NaN, against the option left out) found 65 pairs
of a function and an option where NaN silently became the default and 3 where it failed inside. The log is
experiments/nan1445-log.md; reliability/bugs.json NA1.

### Changed results

- **An option given as NaN is an error** (`option 'eps' of naiveBayesPredict is NaN (R's NA); leave it out for its
  default`), as a null option: naiveBayesPredict's eps and threshold, the meta-analyses' levelMa, levelPredict and
  levelHetstat, confintRma's and predictRma's level, boxTest's fitdf, ppoints' a, ksmooth's bandwidth, qmvt's and
  qmvnorm's maxpts, the control charts' centres and standard deviations (qcc, cusum, ewma, processCapability, ocCurves),
  monthdays' and easter's periods, and the others; kmeans' nstart, specPgram's pad and ar's orderMax failed inside
  (TypeError, invalid array length). Not an error: a distribution's or random numbers' parameter (NaN propagates), an
  option whose NaN has a meaning of its own (approx's yleft and yright, tmerge's tdcstart, the nullEffect of metamean,
  metarate and metaprop, rmaMv's fixed components, pivotWider's valuesFill, the haven readers' nMax), mad's and meanAD's
  centre (NaN), and an option the function checks itself (its message is kept). The list is generated
  (src/internal/nullableOptions.ts, NAN_OPTIONS; briefs/debug/nan-handled.json). D1473; guide chapter 14.

## 1.44.4 - 2026-12-14

A debugging release: no new functions. The findings held over from 1.44.3's GLM reviews are settled with designed
inputs run in R (experiments/hold1444), the parts GLM-5.3 Flash could not finish in 1.44.3 (the special functions,
the deep review of the second half of the time series) are reviewed in smaller parts, and the 77 pairs that the
contract audit's option-null left are traced to the library: none of them was the library's, but the search found that
a null positional argument passed the check of the options. Each fix is in reliability/bugs.json (HL, PN and GD
entries); the log is experiments/review1444-log.md.

### Changed results

- **A null positional argument is R's NA and an error**, as a null option is since 1.44.3: `cohenES("r", null)` and
  `glmResiduals(fit, null)` (every function whose optional arguments may be given by position), `seq(null, 5)`,
  `predictAr` and `predictArima` with a null or NaN horizon, `solve(a, null)`. They gave the default, no predictions or
  a TypeError. scripts/positional-null-sweep.mjs lists the optional positional arguments.
- `cpgram` leaves out the Nyquist frequency of an even length and keeps every Fourier frequency of an odd one. R drops
  the last ordinate when their number is even, which drops a Fourier frequency for n = 3 (mod 4) and keeps the Nyquist
  for n = 0 (mod 4); the curve and the band (m) change for those lengths (D1472). Guide chapter 10 is updated (lh:
  crit 0.275).
- `tukeySmooth` with kind "3" applies Tukey's end-point rule to three values, as kind "3R" (it left the ends; R's
  answer there does not shift with the data, D1219).

### Fixed

- `constrOptim`'s value is f at par and its barrierValue is that of the last inner minimisation, as R (with one outer
  iteration: 0.85010, it was 0.85102).
- `caSummary` with nd below the rank: qlt and cor are shares of each point's whole inertia (every active point had
  1000; R stops for an explicit nd, D1471).
- `nlminb` with an objective that is NaN during the run warns "NA/NaN function evaluation" and reports false
  convergence (8) where its line search failed (it reported X-convergence with convergence 0).
- `naiveBayesPredict` warns as R when a fitted predictor is missing from newdata.
- `supsmu` with weights scales x as without them (unit weights changed the fit at x near 1e300).

## 1.44.3 - 2026-12-13

A debugging release: no new functions. Independent reviews of the CSV readers, the mixed models, the regression
models, the meta-analysis and every hypothesis test (one agent per part, each finding run and compared with R), GLM-5.3
Flash's reviews of the remaining areas (descriptive statistics, multivariate analysis, time series, smoothing, plots,
distributions, random numbers, numerical routines, linear algebra, special functions) checked by Claude, and a new
property of the contract audit (option-null) over every fuzz case. About 150 faults are fixed; each is in
reliability/bugs.json (CS, MX, RG, MT, TS and GL entries) and in docs/reliability.md, with the logs
experiments/review1443-log.md and experiments/review1443-glm-triage.md.

### Changed results

- **An option given as null is R's NA and an error** (`option 'paired' of tTest is null (R's NA); leave it out for its
  default`), unless its type allows null (a meaning of its own, such as the quantity a power function solves for), the
  function deals with null itself, or it is a parameter of a distribution or of the random numbers (NaN there, as
  `dnorm(1, mean = NA)` is NA in R). It silently became the default in about 580 pairs of a function and an option.
  Leaving the option out (or undefined) still gives the default. The list is generated (src/internal/nullableOptions.ts).
- Unknown choices are errors with R's match.arg message, where they were taken as another choice: `hist`'s breaks,
  `rank`'s tiesMethod (abbreviations accepted), `loess`'s surface and statistics, `arima`'s method, `croston`'s type,
  `dmTest`'s alternative, `ndiffs`' test, `ets`' ic, `regtest`'s predictor (which also gains "ni", "sqrtni" and
  "sqrtninv"), `spline` and `splinefun` (abbreviated methods accepted).
- `fisherTest`'s exact test of a table larger than 2 x 2 stops with an error that suggests `simulatePValue` beyond 1e8
  steps of the network algorithm (about 1.5 GB and 9 s): a 5 x 5 table of n = 250 ran out of memory and crashed the
  process (D1462).
- `cronbachAlpha` deletes a constant item before every quantity, as psych and its warning say (raw alpha and the
  others were wrong).
- `aov(x, g)` returns the residuals, fitted values and rows in the input order (they were sorted by group).
- `qqPlotData`'s axis labels are "Theoretical Quantiles" and "Sample Quantiles", as R's qqnorm.

### Fixed

- Rows out of step: paired ROC curves with missing values at different rows (`rocTest`, `covRoc`, `powerRocTest`),
  `timeROCCompare` of fits that kept different rows (an error, D1465), `multiclassRoc`'s missing scores, `free1way`'s
  missing groups, blocks, events and weights, `loess`'s missing weights with a formula, the moderators of `rma`,
  `rmaMv`, `rmaGlmm` and `metareg` with missing values (D1460), `naiveBayes`'s naAction on the (x, y) form, the CSV
  readers, the mixed models' data paths, `polr`'s offsets, `glmnet`'s limits and folds, `btm`'s missing players.
- Options ignored on one form or branch: `trimfill`, `metainf` and `metacum` keep the fit's level and Hartung-Knapp,
  `metaSubgroup`'s common tau2 uses the fit's estimator, `regtest` keeps the fit's moderators, `predictRma`'s vector
  newmods, `aov`'s Error() strata with naAction "fail", the transformed responses of `friedmanTest`, `quadeTest`,
  `pageTest` and `Pair()`.
- Wrong values or missing errors: the power functions' searches (`pwrAnovaTest`, `pwrF2Test`, `wpRmanova`, D1466),
  `powerTTest`'s sigLevel outside [0, 1] (a warning, D1467), `gsdesign` with a power at or below the level (D1468),
  `epiSsninfb`/`epiSsninfc` for a given n, `dhyper` outside the support in its binomial limit, `jonckheereTest`'s
  repeated levels, counts as strings in the table tests, `lda` with CV and a class of one observation, `cut` with one
  break, `dist`'s empty strings, `tTOST` with constant differences (D1470), `polyserial`'s constant x (D1318),
  `arima`'s xreg of another length, `caCoord`'s dims beyond nd, element-wise operations with a zero-length vector,
  `netmeta`'s reference group, and the length checks of `metabias`, `metareg` and `rmaMv`.

## 1.44.2 - 2026-12-12

A debugging release of the readable output (`format`, `print`, `toBlocks`, the locales of `/locales`): no new
functions. `format` is not compared with R string by string, so these faults had escaped the comparisons; they were
found by a machine check of the dictionaries, by Jev (a judging model) over every value of the doc examples and about
85 edge cases in the 8 languages, and by an independent review (experiments/format1442-log.md).

### Changed results

- The column names of the user's data are shown as they are: the results of `readCsv` and the other readers of `/io`,
  `fromRows`, `toRows`, `merge`, `subset`, `rbind`/`cbind` of data frames, `pivotLonger`, `pivotWider`, `aggregate`,
  `split`, `survSplit` and `tmerge` carry a mark (non-enumerable, invisible to `toEqual`, JSON and `Object.keys`), and
  their columns are neither translated (a column `df` was 自由度 in Japanese, `p` a p-value) nor split into words
  (`Sepal.Length` was "sepal length"), nor taken as row names (`names`, `levels`). `split`'s groups likewise.
- A name in no dictionary is shown as it is (it was split into words, "residDf" → "resid df"); every property that the
  doc examples show has a label in the 8 languages (about 470 were English in every language: glmAnova's Deviance and
  Resid. Df, silhouette's sil width and neighbor, mediate's ACME, balTab's treated, ...). R's names of statistics and
  symbols (t, df, X-squared, P, STATISTIC, PVAL, dof) stay as they are; worded names are translated (number of successes,
  num df).
- A test with two parameters names them one by one, as R: `num df = 4, denom df = 4` (it was `num df,denom df = 4, 4`).
- Aliased coefficients show NA, as R (NaN).
- `emmSummary` with a model variable named as one of its columns (`df`, `SE`, `p.value`, ...) is an error: the variable
  was overwritten by the column.
- `rma` with a moderator given as a vector names its coefficient "mods", as metafor (it was "").
- `localeEn()`, `localeJa()` and the locales of `/locales` return copies: editing one no longer changes the library's
  words. A locale of one's own without `labels`, `messages` or `terms` (from JavaScript, unchecked by the type) no
  longer fails.

### Fixed

- `emmeans(fit, "pairwise ~ g")` (the means and the contrasts) was formatted as an empty string; each part is now shown
  under its name.
- Contingency tables (`xtabs`, `propTable`, `addmargins`, `marginTable`) and `tapply`'s arrays were shown without their
  level names, and without their values past four (`addmargins` showed no count at all); they are tables as in R.
- Matrices given as `{ rows, columns, values }` (`rlmSummary`, `rlmVcov`, the `confint` of polr and nls) were shown
  numbered [1,], [,1] without their names; a result shown as a table alone lost its warnings.
- A matrix named `P` that is not p-values (kalmanLike's covariance) was labelled "p-value" and could be printed as
  "< 0.0001": p-values are formatted so only when every value is in [0, 1].
- medpolish's row effects, column effects and trace were joined in one table when they had one length.
- An alternative other than two.sided, less and greater (jonckheereTest's increasing) printed a dictionary key.
- 9999.7 was printed as `1.000e+4`; CJK extension characters, emoji and combining marks misaligned tables; a line break
  in a cell broke the table (now `\n` in text, `<br>` in Markdown); `prop 3` and the word `parameter` were English;
  a one-column data frame named `warnings` was shown twice; `resolveText({ msg: "toString" })` threw.
- Label collisions after the new dictionary entries were checked: `margin` (a test's margin), `within` and `between`
  (subjects), `fn` (kept as coords' abbreviation).

### Not changed

- `wilcox.test`'s exact conditional interval with ties keeps its achieved level (R018, PR#19404): the maintainer's
  answer explains the reported example, but in x = (1, 2, 2, 4), y = (2, 3, 5, 5) R still reports 1 where the original
  data's null distribution gives 2/70 beyond the ends (docs/differences-from-r.md, experiments/r018-144).

## 1.44.1 - 2026-12-12

A debugging release: no new functions. Bugs that the comparisons with R did not catch, found by independent reviews
of the model-fitting core, the readers of binary data files, emmeans and survival analysis, by a contract audit of
every public function (inputs changed in place, determinism, missing rows, zero weights, short and empty inputs,
`null` against `NaN`, the engine's own errors, slow calls) and by the NIST StRD datasets
(experiments/debug144-log.md).

### Changed results

- A missing value given as `null` (and `undefined` in an array) is a missing value in every public function's numeric
  input, as the documentation says and as the data-file readers return it: it was counted as 0 by about 330 functions
  (`mean([1, null, 3])` was 4/3; `mean`, `quantile`, `t.test`, `cor.test`, `dnorm` and others).
- A distribution parameter given as `null` in the options is `NaN`, as R's `NA` (`dnorm(1, { mean: null })` was the
  default `mean: 0`); `undefined` still means the default. The other number options are unchanged.
- `anova`, `aovSummary` and car's `Anova`: a residual sum of squares is taken as rounding only below 1e-30 of the
  squared response (it was 1e-24): the NIST data SmLs07 to SmLs09 (y near 1e12) gave sums of squares 0 and F NaN.
- `survSplit` writes the event as Surv reads the status, as R: a 1/2 coding as 0/1, TRUE/FALSE as the numbers 1/0;
  a row with only its status missing is split (NaN on its last piece).
- `survfit`'s robust variance is one computation for every size (the last digits of small curves may change, within
  about 3e-15).
- `arima` truncates a fractional order as R (an order of 1.5 is 1); errors where it fitted or failed (below).
- New errors where a wrong value or the engine's error came before (see Fixed).

### Fixed

- Model fitting: `glm`'s formula form evaluated the calls in the formula (`scale(x)`, `poly`, `ns`, `bs`) after
  dropping the rows with a missing weight or offset, unlike `lm` and R (other estimates); `predict` took the number of
  new rows from the first column of newdata, also a column the model does not use (predictions became null); a matrix
  newdata dropped an `offset()` term silently; new factor levels were matched on other text than the fit's (`Infinity`,
  `0.1 + 0.2`, `1` against `"1.0"`); `glm`'s formula form ignored `intercept: false`; `factor(g)` and a text column
  ordered their levels differently; an undefined weight was not missing; an undefined column made glm throw; an offset
  column of newdata shorter than the rows was filled with 0 (`glmPredict` and the mixed models' predictions);
  `lmerPredict` and `glmerPredict` took the rows of newdata from its first column too.
- Data files: xlsx put the furigana (`<rPh>`) into the shared strings ("山田" read as "山田ヤマダ"), read `<t/>` as raw
  XML, took quadratic time on rows without closing tags and dropped them, could use up the memory on a sheet range such
  as A1:XFD20000, and did not take the East Asian built-in date formats 27 to 36 and 50 to 58 as dates; `dates: "iso"`
  wrote "0NaN-NaN-NaN" for dates outside JavaScript's Date (now toISOString's rule: "+012345", "-000001"); SAS XPT V8
  returned fewer rows silently from a file cut at a record boundary; a Stata file of 0-byte rows looped `nobs` times;
  merging value labels was quadratic; a declared size beyond what deflate can expand to is an error before allocating;
  engine errors on some damaged files.
- emmeans: the grid's factor levels follow the fit's levels and order (`levels`, clm, polr, lmer, glmer); glmer's
  vector offset was 0 on the grid and a named offset column an error; `emtrends` with `regrid` other than "response",
  or with "response" and `maxDegree` 2 or more, ignored it or gave NaN (now an error), and with "response" ignored the
  transformation of `var` such as "log(x)"; `emmConfint` with an unknown `adjust` gave unadjusted intervals labelled
  Tukey; `emmeans` of a grid ignored the grid's options (now an error); quadratic or exponential time in `pairs` of many
  levels and in `jointTests` of many factors; the note "Results may be misleading due to involvement in interactions"
  also for nuisance factors and factors averaged by an earlier emmeans, and once.
- Survival analysis: the vector forms of `survdiff`, `coxph`, `survfitCoxph`, `survreg` and `tmerge` counted a `null`
  time, status, covariate or stratum as 0 or as a stratum "null"; `survreg` made its strata from rows it had dropped;
  `survreg` ordered numeric strata as text (1, 10, 11, 2); `survregPredict` without `seFit` did not pad excluded rows; `survfitCoxph` grouped tied times with the fit's dropped
  rows; `survfit`'s formula form did not record the rows dropped for a missing weight or id; an infinite censoring time
  made the default `rmean` an error (now NaN with a warning, R's definition otherwise); the variance of `rmean` took
  cubic time (n = 2000: 3.4 s, now milliseconds); the robust variance of more than 300 subjects overflowed for weights
  near 1e200 or 1e-200 (NaN); `survfitCoxph` with a missing value in `times` (now an error).
- `qccGroups` leaves out a row with a missing label, as R (it made a group "null"); a NaN label is a group of its own.
- `coxme` checks the lengths of the variables the formula uses and of `weights` ("variable lengths differ"); `regtest`
  refuses missing or infinite estimates and variances, as `rma`.
- Calls on data of more than about 100,000 values that spread an array into arguments (`Math.max(...x)`) failed with
  "Maximum call stack size exceeded" (`survfit` and `survreg` of 300,000 rows, `rbind` and `cbind` of 200,000 rows,
  `lda`).
- `arima` fitted a negative order such as (-1, 0, 0) and failed with the engine's error on an empty or fractional order;
  now R's error "'order' must be a non-negative numeric vector of length 3" (and "'seasonal$order'").
- Empty input gave the engine's error ("Cannot read properties of undefined"); now a meaningful one, R's where R has
  one: `cov` and `cor` of a matrix without columns (an empty matrix, as R), `netmeta` and `discomb`, `betareg`, `rq`,
  `rma.mv`, `rma.glmm`, `manova`, `terasvirtaTest`, and `predictSpline` and `polySpline` with a spline object whose
  knots and coefficients do not fit together.

### How it differs from R

- The interaction note of `emmeans` also with `by` when a nuisance factor interacts with the means' variables; R leaves
  it out there although the factor is averaged over all the same.
- D0458 rewritten (1.44.1): between the two rounding thresholds R's QR loses digits (car's type II `Anova` with y near
  1e8 differs from R by 1e-4 relative; rStats.js gives the same F for y and y - 1e8).

## 1.44.0 - 2026-12-12

Sample size and power: TrialSize's comparison trials and McNemar's test, WebPower's correlation and repeated-measures
ANOVA, and the randomized phase II selection design, so that the sample-size menus of EZR and ReactiveStat are all
covered (the analysis guide's chapter 15 maps them).

### Added

- TrialSize (Chow, Shao and Wang 2003; the normal approximation, the sample size unrounded, R's arguments in R's order):
  `twoSampleProportionEquality`, `twoSampleProportionEquivalence`, `twoSampleProportionNis`, `twoSampleMeanEquality`,
  `twoSampleMeanEquivalence`, `twoSampleMeanNis`, `twoSampleSurvivalEquality`, `twoSampleSurvivalEquivalence`,
  `twoSampleSurvivalNis` (exponential hazards with uniform or exponential entry), `coxEquality`, `coxEquivalence`,
  `coxNis`, and `mcnemarSampleSize` (R's `McNemar.Test`, Connor 1987).
- WebPower: `wpRmanova` (repeated-measures ANOVA: the between-group, within-subject and interaction effects with the
  nonsphericity correction) and `wpCorrelation` (Fisher's z with WebPower's finite-sample terms, a partial correlation,
  a null correlation other than 0), each solving for the one of n, the effect, the power (and the level) left out.
- `selectionDesign`: the randomized phase II selection design of Simon, Wittes and Ellenberg (1985), the sample size per
  arm for a probability of choosing the best arm, or that probability for a given size; exact binomial sums, ties
  broken at random. Not an R function.
- Compared with R on 5370 cases (oracle/ssize144.R; the selection design against a sum over every outcome), and demo
  examples of the new functions.
- `format` and `print` translate t.test's formula form ("mean in group drug", "difference in means between group drug
  and group placebo") in the eight languages: a locale's `terms` may have keys with placeholders
  (`"mean in group {a}"`), the matched parts kept.
- The analysis guide's chapter 15, "Sample size and power" (English and Japanese; its numbers checked against R by
  test/guide15.test.ts), with a table from the menus of EZR and ReactiveStat to the functions.

### How it differs from R

- TrialSize's survival functions return NaN at `gamma = 0` (uniform entry, as their help says) and at `gamma` equal to
  a hazard; rStats.js computes the limits.
- A true difference on the null side (non-inferiority) or not inside the margin (equivalence): R's number, which no
  sample size reaches, with a warning.
- Errors where R returns a number or NaN: a power not above the level (alpha and beta both near 1); WebPower's
  degenerate designs (one group for a between or interaction effect, n ≤ ng, nm < 2, nscor outside [1/(nm − 1), 1],
  n ≤ 3 + p).
- WebPower's solved values carry R's root-finding tolerance (about 1e-4); rStats.js solves to the last digits.
- The differences from R D1450 to D1455, and D0163 extended (docs/differences-from-r.md).

### Fixed

- `pbeta` with a large a (15 or more) and b near 1.4 or 1.8, x in the bulk (the expansion for one large and one small
  parameter): up to 3.0e-9 relative off near b = 1.4 (and 4e-14 near 1.8), and through it `pf`, `qf` and the
  noncentral `pf` with the numerator df near 2.8 or 3.6 (`qf(0.05, 2.8, 51.8, upper)` was 2e-11 off). A coefficient of
  the expansion vanishes there and the series stopped one term early; now within 1.4e-15 (oracle/pbetaPnZeros.R,
  1568 cases with Rmpfr references; experiments/pbeta144-log.md). Found while comparing WebPower's wp.rmanova.
- `format` with `localeJa()` and the other locales left t.test's formula-form names in English, run into the
  sentence ("真のdifference in means between group drug and group placeboは 0 と等しくない"; since 1.39.0).

### Documentation

- The guide for JavaScript developers (English and Japanese) brought up to 1.43.0: reading data files, `naAction` and
  `naResid`, `format`, `print` and warnings, copies of fits, subpaths, more questions in the table of functions.
- The API reference's front page: the guide's chapters 12 to 15, sections on negative binomial regression, data files
  and readable output, the clustering and classification of 1.38.0, `naAction`.
- Accuracy: which inputs are compared (covering arrays from 1.35.1, missing values, edges, the invariance audit,
  Linux x86_64).
- Model formulas: rows with missing values and `naAction`. README: `naResid`, and the files `/io` reads.
- Japanese: one term each, as the glossary says or the owner chose: 欠測値 (not 欠損値), 形状パラメータ for theta,
  事前の重み, 作業用の重み, 一致の限界, 尺度化された残差; the glossary gains the terms of 1.39.0 to 1.43.0.

## 1.43.0 - 2026-12-11

Missing values: R's `na.action` on the fitting functions, and missing group labels.

### Added

- Option `naAction: "omit" | "exclude" | "fail"` (R's `na.omit`, the default, `na.exclude` and `na.fail`) on the
  formula forms of 24 fitting functions: `lm`, `glm`, `aov`, `glmNb`, `rlm`, `nls`, `loess`, `rq`, `betareg`,
  `tobit`, `survreg`, `coxph`, `polr`, `clm`, `multinom`, `lda`, `naiveBayes`, `lmer`, `glmer`, `clmm`, `geeglm`,
  `coxme`, `survfit`, `manova`. With `"exclude"` the per-row extractors pad their output with NaN at the rows left
  out (as R's `naresid`/`napredict`; hat values and dfbeta(s) with 0, as R): the residuals, influence and
  hat-value functions of lm and glm, `glmResiduals`, `coxphResiduals`, `survregResiduals`, `betaregResiduals`, and
  the predictions without new data (`glmPredict`, `lmerPredict`, `glmerPredict`, `clmPredict`, `clmmPredict`,
  `polrPredict`, `multinomPredict`, `survregPredict`, `geePredict`, `betaregPredict`, `coxmePredict`). `"fail"`
  throws R's "missing values in object". `lmer` and `glmer` accepted no `naAction` before.
- A fit that left rows out records them in a field `naAction` (`{ type, omitted, nInput }`, R's attribute
  `na.action`); `format` and `print` show "(k observations deleted due to missingness)" (in the 8 languages).
- `naResid(fit, values)`: pads any per-row vector of a fit made with `naAction: "exclude"` (R's `naresid()`).
- Option `naAction: "omit" | "fail"` on the formula forms of `tTest`, `wilcoxTest`, `varTest`, `ksTest`,
  `ansariTest`, `moodTest`, `onewayTest`, `corTest`, and (a third argument) `kruskalTest`, `friedmanTest`,
  `quadeTest`, `flignerTest` and `bartlettTest`, whose formula methods in R take `na.action` (`pageTest`'s has none).
- The comparisons with R on missing values (briefs/na-143.ja.md): 7 experiments fuzz1351-na-* (elementwise functions,
  vectors, group labels, models with naAction, new data, time series, matrices; 4664 cases of 273 functions), in
  test/fixtures/fuzz1351/na.json; the differences found are in the database (D1421 to D1446).
- The analysis guide's chapter 14, "Missing values and naAction" (English and Japanese; its numbers checked against R by
  test/guide14.test.ts).

### Fixed

- `lmInfluence` and `glmInfluence` of a fit with `naAction: "exclude"` pad as R's `lm.influence()`: `hat` and
  `coefficients` with 0, `sigma` with the fit's residual standard error, `wtRes` with NaN (they padded all with NaN).
- A NaN or `undefined` in a string column of a data frame threw "column 'g' mixes string and number values" in the
  functions that build a model frame (the formula tests and fits); it is a missing value, as documented (and as
  `null`). `chisqTest(x, y)` takes a NaN label as missing, `tapply` and `completeCases` an `undefined` one.
- Predictions on new data with a missing value: `betaregPredict` threw, `multinomPredict` and `geePredict` dropped
  the row, `ldaPredict` threw; each now returns NaN for that row (the class `null`), as R's NA and as the other
  predictions. `predict`, `glmPredict`, `rqPredict` and `survregPredict` took an `undefined` label in new data for a
  new level.
- `geePredict` coded the factors of new data on the new data's own levels, so that new data with only some of the
  levels got wrong predictions; it now uses the fit's levels (a level the fit did not see is an error).
- `findfrequency` of a series with missing values renumbered the times of the values left; it now regresses on the
  observed times and takes the longest stretch without a missing value, as forecast's.
- A `null` or `undefined` group label in the x, g forms (`kruskalTest`, `aov`, `pairwiseTTest`,
  `pairwiseWilcoxTest`, `flignerTest`, `onewayTest`, `TukeyHSD`, the PMCMRplus-style tests, `jonckheereTest`,
  `lda`, ...) was a group of its own; it is now a missing value that drops its observation, as NaN already did and
  as R's `NA` (found by the 1.42.2 survey, briefs/na-143.ja.md).
- `rq`, `nls` and `geeglm` recorded the rows of weight 0 as rows left out for a missing value (in `naAction`, with
  no missing value at all), and `naAction: "fail"` threw for them; only the rows with a missing value are recorded
  now, as `lm` and `glm` (found by an independent review of 1.43.0). Under `naAction: "exclude"`, `naResid` pads
  `nls`'s residuals and fitted values with NaN at both the rows with a missing value and the rows of weight 0 (which
  `nls` leaves out of them; R keeps them, D1447), one value per input row.
- `geePredict` with new data that have the response's column used that column: a missing response made the row's
  prediction NaN. The response of new data is ignored now, as in `glmPredict` and `predict`.
- `lmInfluenceMeasures` and `glmInfluenceMeasures` of a fit with `naAction: "exclude"` left `isInfluential`
  unpadded, padded `dfbetas` and `hat` with NaN, and padded `names` when the rows used were as many as the
  coefficients (the padding took every field of the length of the rows). Each per-row field is now padded by name, as
  R's `influence.measures()`: `dfbetas` and `hat` 0, `dffit` and `cookD` NaN, `covRatio` 1 for lm and NaN for glm,
  the flags `false` (`null` where R has NA). The predictions of `clmPredict`, `clmmPredict` (whose `rows` now counts
  the padded rows), `polrPredict` (the rows left out labelled by their row number), `lmerPredict` and `glmerPredict`
  are padded by name too.
- With weights of 0 and `naAction: "exclude"`, the outputs of lm and glm that leave out the rows of weight 0
  (`lmHatvalues`, `lmRstandard`, `lmRstudent`, `lmCooksDistance`, `lmDfbeta(s)`, `lmDffits`, `lmCovratio`, the
  influence measures and their glm counterparts) were not padded at all; they are padded at the rows with a missing
  value, the rows of weight 0 staying out, as R's (length n minus the rows of weight 0).
- The matrix forms of `lm`, `glm` and `lda` accepted `naAction` but ignored it. `lm(x, y)` and `glm(x, y)` now take
  it as their formula forms (R's `lm(y ~ X)` and `glm(y ~ X)` with a matrix `X`): `"fail"` throws, `"exclude"` pads.
  `lda(x, grouping)` with `naAction` leaves out the rows with a missing value in `x` or in the grouping (`"fail"`
  throws); without it a missing value in `x` stays R's error. R's `lda(x, grouping, na.action = na.omit)` with a
  matrix errs ("non-conformable arrays").
- `naAction: "fail"` of the tests' formula forms found the formula's columns by their names in its text: the columns
  of `.` were missed and a column named as a function (`log` in `log(y) ~ g`) was checked. It now takes the variables
  of the parsed formula (the response's, `Pair(a, b)`'s, the right-hand side's, `.`, the block of `y ~ g | b`).
- `naAction: "fail"` of `coxph`, `survreg`, `tobit`, `glmer`, `clmm` and `coxme` was decided after the fit, so that
  another error of the fit (for instance no rows left) could come first; a missing value in a variable of the
  formula now throws before the fit, as R's.

### Changed results

- Results of the x, g forms with a `null` or `undefined` label (see Fixed).
- `betareg` with `naAction: "exclude"` pads its residuals and predictions; R's betareg ignores `na.exclude`.
- `ksmooth` with a missing x or y leaves out that pair (it returned NaN at every point for a missing x, and a
  missing y made the points near it NaN); R's values are NA from some evaluation point on (D1429).
- The fixes above change the results of those inputs (they threw or returned other values before).
- `naiveBayes` without `naAction` keeps its behaviour (each variable's missing values skipped on their own, R's
  default `na.pass`); with `"omit"` or `"exclude"` the incomplete rows are left out.

## 1.42.1 - 2026-12-11

A review of glm's iterations (the halving of a step that increases the deviance) and of the negative binomial family
under glm against R on covering arrays of glm's options.

### Fixed

- `glm`: where the halving of a step that increases the deviance fails ("inner loop 3; cannot correct step size"),
  the fit is the previous iterate, the best of the path; it was the last halved step, whose deviance was above that
  iterate's and above R's fit (fits at the rounding floor of an ill-conditioned deviance).
- `glm`: no halving in an iteration whose least-squares rank fell below the previous iteration's (a column aliased
  when the working weights of separated data underflow): the step goes to another parametrisation, as in R. On such
  data glm stopped, "converged", far short of R's fit (deviance 0.0056 where R's is 5.3e-10).
- `glm` (and `svyglm`, which fits with it): a `maxit` between 0 and 1 runs one iteration, as R's `1:maxit`; it threw
  "maximum number of iterations must be > 0".

### Changed results

- `glm` fits that stopped through the halving's failure, and fits of separated data where the rank of the step fell,
  now end at lower deviances (see Fixed); other fits are unchanged.
- The difference D1419 (1.42.0) turned out to be R's rounding of a row of weight 1e8 fitted to within 1e-8 (R's
  deviance contribution -2.8e-8): rStats.js's fit was the better one; the entry was rewritten (`r-inaccurate`).

## 1.42.0 - 2026-12-11

Negative binomial regression: MASS's `glm.nb`, its family and the estimators of theta (Issue #595; the user's decisions
of 2026-12-10).

### Added

- `glmNb` (MASS's `glm.nb`): negative binomial regression with the shape theta estimated by maximum likelihood, from a
  formula and a data frame or from a matrix; weights, offsets, contrasts, levels, `link` (log, sqrt, identity, any
  named link, or a power link `{ power: lambda }`), `initTheta` and `maxit`. The result is the `glm` fit at the
  estimated theta with `theta`, `seTheta` and `twoLogLik`, and the functions on a glm fit take it with the dispersion
  held at 1, as R's summary of a `negbin` fit: `glmSummary`, `glmConfint`, `glmPredict`, `glmResiduals`, the influence
  measures, `glmAnova` (theta held, with R's warning), `drop1`, `add1`, `step` and `stepAIC` (the chosen model refitted
  with `glmNb`), `extractAIC` (theta not counted, as R), `emmeans`, `vcovHC` and `coeftest`.
- `negativeBinomial(theta, link)` (MASS's `negative.binomial`): the family of a negative binomial `glm` with a known
  theta, also as `family: { family: "negative.binomial", theta }`; `Infinity` is the Poisson family.
- `thetaMl`, `thetaMd` and `thetaMm` (MASS's `theta.ml`, `theta.md` and `theta.mm`): the maximum likelihood, deviance
  and moment estimates of theta for given means, or for a fitted `glm` (its prior weights used).
- `glmNbAnova` (MASS's `anova.negbin`): likelihood ratio tests between nested negative binomial fits.
- `format` and `print` of a negative binomial fit: theta, its standard error and 2 x log-likelihood, in the seven
  languages.
- Compared with R on 50 cases (oracle/glmnb142.R; with R's tight control to 2e-8, `seTheta` to 2e-5), on references in
  300 to 2400 bits for the edges (oracle/glmnb142edge.R) and on covering arrays of the options and input axes (817
  cases, experiments/fuzz1351-regression-glmnb.R). Differences D1406 to D1419; reports to MASS's maintainer drafted
  (R071 to R074: theta.ml's Newton steps that leave the maximum, theta.* ignoring a fit's prior weights, theta.md's 0
  where there is no root, `theta.ml(limit = 1)`'s error; R075 a candidate).

### How it differs from R

- theta is the root of the score to the last digits, and where the likelihood of theta has more than one maximum (or
  one beside the Poisson limit) every one is found and the highest returned; R's Newton steps can leave the maximum
  (D1406). Where the data show no overdispersion the fit is the Poisson limit, `theta = Infinity` with a warning, where
  R stops with an error or at its iteration limit (D1410, D1411).
- `thetaMl(fit)` and the others use the fit's prior weights (R: weights 1, D1407); the deviance of responses between 0
  and 1 is y log(y/mu) (R: y log(max(1, y)/mu), D1409); counts above 1e153 are an error.

### Changed

- `glm`'s `link` option takes `{ power: lambda }` for the negative.binomial family as well as quasi.
- `svyglm` and `geeglm` refuse the negative.binomial family (geepack does too; survey's svyglm takes it: D1418).

## 1.41.1 - 2026-12-10

The survey of the functions that gave a NaN or a wrong number without an error near the ends of the range of doubles
(experiments/scalesilent-log.md: of 102, 50 only where a sum of squares leaves the range near 1e±300, 48 the audit's
own false alarms or warned, 4 real), the edges of `format`'s numbers, two small fixes of the demo, the analysis guide's
chapter 12 rewritten for readers from R, and `localeEn` and `resolveText` for renderers of one's own.

### Changed results

- `coxme` (and `coxmePredict`, `coxmeAnova`, emmeans on a coxme fit) merged times within rounding error of each other
  into ties, as `coxph` and `survfit` do (survival's `timefix`). R's coxme does not: it compares times exactly, for
  right-censored and for (start, stop] data. So times closer than about 1.5e-8 (most times of a
  data set below about 1e-7) became ties and the fit changed without a warning, and close but distinct times (a start 4 ulp below another subject's
  stop) gave other risk sets than R's. `coxme` now takes the times as given: R's null log-likelihoods, and the same
  fit for times scaled by any power of 2. `coxph` and `survfit` keep the merge (R's do it too).
- `tobit`'s summary: where the response is fitted divided by a power of 2 inside (its largest absolute value beyond
  2^30, about 1.07e9, or below 2^-30), the row `Log(scale)` reported the z statistic and p value of the divided fit.
  They are now its value over its standard error (the estimates, standard errors and the coefficients' rows were
  right). R's survreg gives no summary there ("This model has zero rank").

### Added

- `localeEn` and `resolveText` (`/format`): the English words of `format` and `print` (their default), and a text of
  `toBlocks`' blocks in the words of a locale, as `format` writes it (a word the locale lacks taken from English). A
  renderer of one's own needed both, and neither was exported. The analysis guide's chapter 12 shows them in its small
  HTML renderer.

### Fixed

- `format` and `print`, the edges of the numbers shown:
  - a coefficient table with an aliased coefficient (`lm` with a column that is a multiple of another) showed only the
    estimates: the standard errors and tests of the other rows were left out. The aliased rows are now empty (NaN), as
    R prints them, and the other rows complete;
  - a test's p-value below the floor read "p-value = < 0.0001"; it is now "p-value < 0.0001" (in every locale);
  - `digits` other than a whole number from 1 to 22 (0, 101, `NaN`, 2.5) gave an empty text or odd rounding; it is now
    a RangeError. A `locale` given as a string (`"ja"`) is a TypeError that says to pass `localeJa()`;
  - the two limits of a confidence interval that round to the same text (`1  1` for a tiny interval) get digits until
    they differ;
  - a number rounded up to 1e6 (999999.7) is written `1e+06`, as the numbers from 1e6 are (not `1000000`).
- The demo's [Run] dialog closed when its scrollbar was pressed (a long result scrolls the dialog itself, and the
  press had the dialog as its target, as a press on the backdrop). It now closes only on a press outside its box.
- The demo's [Run] dialog has its Readable tab only where a result can be read: a run that returns numbers or arrays
  only (the distributions' cards) had the tab with a notice that there was nothing to show.

### Documentation

- The analysis guide's chapter 12, "Printing results" (English and Japanese), rewritten for readers who come from R:
  what to read first (the text is not R's: 4 digits, "< 0.0001", no stars; `format` computes nothing), which of
  `format`, `print` and `toBlocks` to use, R's calls side by side (`summary`, `capture.output`, `options(digits)`),
  why the text is not exactly R's (one look for every result, several languages, the clean room), the options, the
  blocks and texts of `toBlocks` with a small HTML renderer, a table of what differs from R's print, and questions.
  The READMEs and the API reference of `format`, `print` and `toBlocks` link to it.

## 1.41.0 - 2026-12-10

The state that a fit keeps for the functions that take it (the formula information for `predict` and `emmeans`, the
inputs of `coxphResiduals`, covariances in scaled units, ...) was kept in module-level `WeakMap`s keyed by the result
object (or in hidden properties). It is now a field of the result, plain data: a copy of a fit (`{ ...fit }`,
`structuredClone`, or `JSON.parse(JSON.stringify(fit))` where the data have no missing or infinite value) works as the
fit itself, and a fit made by one bundle of rStats.js is recognised by another without a shared registry (the
`sharedWeakMap` of 1.23.0 is gone). No value changes. `format()` leaves the new fields out, so its text is unchanged.

### Added fields

These fields are for the functions that take the result; R has no such elements.

- `lm` (formula): `formulaInfo`, `fitOptions`, `inputRowCount`; matrix form: `inputRowCount`. The `qr` of a fit
  with overflowing weights: `weightExponent`.
- `glm`: `usedRows`, `inputRowCount`; formula: `formulaInfo`, `fitOptions`.
- `clm`: `formulaInfo`, `clmState`; `clmm`: `formulaInfo`, `clmmState`; `polr`: `formulaInfo`, `formulaState`,
  `polrCovariance`; `multinom`, `betareg`, `geeglm`: `formulaState` (`betareg` also `standardErrors`); `rq`:
  `formulaInfo`, `formulaState`; `manova`: `formulaInfo`; `loess`: `loessState`.
- `coxph`: `residualInputs`, `varUnits`, `coxZphData` (before: a hidden property); formula: `formulaInfo`,
  `survInfo`, `coxFrame`. `coxme`: `formulaInfo`, `survInfo`, `varUnits` (before: hidden), `formulaParts`.
  `survreg`: `numericState`; formula: `formulaInfo`, `survInfo`. `tobit`: `waldState`.
- `anova` and `aovSummary` of an lm or aov fit, `aovEz`: `scaledTable`; `aov` with `Error()`: `scaledTable`,
  `strataState`, `summaryWarnings`; its `aovSummary`: `scaledTable`. `vcovHC`, `vcovCL`: `scaledVcov`.
- `metabin` and `metainc` (Mantel-Haenszel, Peto): `refitInputs`; `rmaMh`, `rmaPeto`: `mhTables`; `rmaMv`:
  `mvModel`; `rma` of an `escalc` result: `escalcMeasure`; `rma` with formula moderators: `formulaInfo`.
- `roc`: `rocData`; `timeROC`: `timeRocData`; `arima` (and `forecastArima`) far from unit scale, `ets`:
  `scaledFit`; `ar` far from unit scale: `arScale`.

### Changed

- A copy of a fit now works where it was refused or lost its state: `predict` (formula, new data), `emmeans`,
  `step`, `drop1`, `add1` and `mediate` (a copied glm with options was refused),
  `coxphResiduals` (refused), `coxZph`, `survfit` and `coxphForestData` of a coxph formula fit, `coxmeAnova`, the
  `survreg` and `tobit` statistics in scaled units, `clmSummary` and the other functions on `clm`/`clmm` fits
  (refused), `polrSummary`, `polrVcov`, `polrConfint` (refused), `betaregSummary`, `predictLoess` (refused),
  `etaSquared` and the other effect sizes of analysis-of-variance tables, `proj`, `modelTables` and `seContrast` of
  `aov` with `Error()` (refused), `coeftest` with the result of `vcovHC`/`vcovCL`, `metacum` and `metainf` of
  Mantel-Haenszel and Peto fits, the plot data of `rmaMh`, `profile`/`confint`/`robust` of `rmaMv` (refused),
  `emmprep`, `rocTest` and the other functions pairing ROC curves, `timeROCCompare`, `predictArima`, `forecast`,
  `forecastEts` and `predictAr` of fits far from unit scale.
- The error of `clm`'s and `clmm`'s functions for an object that is not a fit no longer says "(not a copy of one)".
- `lmer` and `glmer` fits keep their internals (which hold functions) hidden with the object, as before: a copy of
  such a fit is still a TypeError. So do `mle` fits, `tmerge`'s data frames and glm's scaled fit (a copy of a
  gaussian glm computes on the fit itself).
- The error of `emmeans` and the other functions of the reference grid for a fit without its formula information now
  says that a copy of an lmer or glmer fit is not a fit (a copy of an lm, aov or glm fit now works).
- A copy of a fit whose fields were changed (`{ ...fit, var: v }`) is computed from the fields of state it still
  carries, not from the changed fields: change a fit by fitting again, not by editing a copy.
- The demo leaves the fields of state out of the results it shows, as `format()` does.

## 1.40.2 - 2026-12-10

The edge check of 1.38.0's functions on every axis with R (scales 1e±150 and 1e±300, a common part of 1e8 and 1e15,
samples of 10000, a missing point, far new values, many predictors and classes; experiments/clusteredge-log.md). The
new test test/fuzz1351-multivariate-clusteredge.test.ts also checks that every scaled case gives the unscaled answer,
scaled, and that every case with a common part gives the answer of the data less it.

### Changed results

These fixes change the values of ordinary calls (not only of extreme or degenerate input); if you use these functions
under the conditions given, we recommend updating.

- **`hclust` with more than 200 objects** (and `cutree` of its tree, `classIntervals` style "hclust" on more than 200
  values): the merges were returned in the order of a nearest-neighbour chain, not by height (since 1.10.0), so the
  heights were not monotone and the tree was cut wrongly. It now merges as with fewer objects, in O(n^2): on 1000
  values with ties the heights equal R's bit for bit.
- **`kmeans` with `algorithm: "Lloyd"` where a cluster empties**: its centre is now NaN and takes no rows again, as R's
  (it could take rows again, so the clusters differed from R's).
- **`classIntervals` styles "kmeans" and "bclust"**: the k-means' warnings ("did not converge in 2 iterations", ...)
  now reach the result's warnings, as in R.
- **`rq` with a covariate far from 0 against its spread** (1e6 + values spread over 10, such as a year times 1000 or
  a time stamp): the simplex took the scaled column for the intercept and chose a wrong vertex (a slope of 0.379 for
  0.414, another coefficient of the wrong sign; R's quantreg was right). Such a column is now taken about its midrange
  (the fit is equivariant), and so is the nid covariance; anova.rq on a response near 1e8 no longer stops with
  "singular covariance matrix" (the density's threshold was 2^-26 of the response's size). Ordinary columns are
  untouched.

### Fixed

- `kmeans` (Hartigan-Wong) never ended where its quick-transfer stage does not settle (points 1e-14 of their size
  apart). It now stops after 50 n steps of the stage as R does, with ifault 4 and R's warning "Quick-TRANSfer stage
  steps exceeded maximum (= 50 n)". Extreme data are scaled by a power of 2 (exact), not by their largest value.
- `ckmeans` near 1e300 chose one cluster with a NaN BIC (squares overflowed), and with a large common part (1e15) its
  sums of squares and BIC were taken about centres rounded to the data's grid. It now computes on the differences
  from the median divided by a power of 2.
- `classIntervals`: styles "fisher" and "jenks" near 1e300 (squares overflowed); "dpih" and "headtails" with a large
  common part (the mean rounded to the data's grid moved the bins and the head).
- `tukeySmooth` with `twiceit` never ended where the first smooth kept an infinite value (an end copied, kind "S"):
  the residual Inf - Inf made its running medians loop for ever. It now stops as R's does, "attempt to smooth NA
  values", and its passes are capped.
- `cmdscale` and `sammon` scale extreme data by a power of 2 (exact), not by their largest value, as `kmeans`.
- The edge check of every area (experiments/edgeall-log.md): the sizes at which R changes its method, on both sides
  (wilcox, ansari, Kendall, Spearman, ks and shapiro exact or not, smooth.spline's knots, auto.arima's approximation,
  coxme's sparse fit, rlm's S start; test/sizeedge.test.ts, oracle/sizeedge.R), and an audit of invariance under the
  scale and a common part, without R, over the cases of every fuzz experiment (test/helpers/metamorphic.ts, run by
  `FUZZ_METAMORPHIC=<file>`; the normal comparison is unchanged without it).
- The differences from R D1395 to D1404 (docs/differences-from-r.md): D1404, coxme's sparse fit stops short of the
  maximum (R's inner steps on the approximate information); and Ckmeans.1d.dp with a large common part and at
  extreme scales, classInt's jenks, dpih, headtails and bclust (near 1e300 it leaves R's memory corrupted), k-means
  whose quick transfer does not settle, e1071's predict on an exact tie, R's `sd` and `var` with a common part near
  1e15.

## 1.40.1 - 2026-12-09

The hints for the programmer out of `format`'s text (the user's decision of 2026-12-09).

### Changed

- `format` gives only the result's text. The hints for the programmer, which named properties and code ("Not shown:
  residuals, fittedValues, ... (format(x, { full: true }) shows them)", emmeans' "format(emmSummary(x))" and the
  `full` hint of a long table), are no longer part of it, and are English in every locale: they were translated and
  mixed with the text an application shows its users. `print` writes them after the text; `toBlocks` has them as
  notes marked `developer: true`. That rows of a long table were left out ("… 20 more rows") stays in the text, in the
  locale's words. The messages `notShown` and `emmSummaryNote` left the dictionaries.
- The demo's example cards are small (the title, the function called, the status) and open a modal (the user's
  decisions of 2026-12-09): Usage, the code as one writes it (the import line, then the statements up to the result,
  without the wrapper that made it one expression for the comparison), to edit and run; Readable, format's text of the
  results in the eight languages, as text or Markdown, with the hints for the programmer under it in English; Compared
  with R, the values compared, both sides' numbers, the error and R's code. The code shown is derived from each
  example's comparison code by scripts/demo-display.mjs (demo/examples-display.json), and test/demo.test.ts checks
  that it gives the same numbers, bit for bit, for all 485 examples. The [Run] of the other code blocks opens the same
  modal without the comparison.

## 1.40.0 - 2026-12-09

### Added

- `@numero-uno-jpn/rstats/locales`: the words of `format` and `print` in six more languages, `localeZh` (Chinese,
  Simplified), `localeKo` (Korean), `localeEs` (Spanish), `localeDe` (German), `localeFr` (French) and `localePt`
  (Portuguese, Brazil), keyed as the Japanese dictionary (labels, messages, the names of the tests' methods and
  estimates). Translated from the English by Claude Haiku 5.5, reviewed by it against the words of jamovi's
  translations (jmv-i18n, MIT License: THIRD_PARTY_NOTICES.md), then corrected where needed (consistency, the sense of
  a label in the results, sentences that agree whatever name is inserted); the steps and decisions are recorded in
  briefs/format-locales/. A separate subpath, so that `dist/format.js` does not grow (151 KB, 31 KB gzipped, for the
  six). The analysis guide's chapter 12 shows one.
- The Japanese dictionary: exact2x2's "Central Fisher's Exact Test" is "Fisher の正確検定 (central 法、mid-p 版)" (it said
  "中央の", a centre).
- The Japanese dictionary: a test's `parameter` (the null distribution's, such as df) is "パラメータ" (it said "母数", a
  population parameter); survdiff's Observed and Expected are "観測度数" and "期待度数"; "n は*各*群の数" keeps R's
  emphasis; "条件付き正確検定", "相関係数の近似検出力の計算"; the explanation of the confidence interval ends with "です".

### Changed

- The demo (published from main, with 1.39.0): [Run] opens on a "Readable" tab with each result that the code's calls
  of rStats.js returned (a test, a model; also inside an example that returns only numbers): what `format` prints for
  it, in the page's language, and a summary of the data given to the call (n, mean, SD, range; groups, tables, data
  frames). The example of `format` and `print` is the first of the tests tab. The tests tab's R-like print names the
  R code's arguments on its "data:" line (it said "data" for groups, matrices and strata), and its forms summarise
  their input data the same way.

## 1.39.0 - 2026-12-09

Readable output of results: `@numero-uno-jpn/rstats/format` (the user's decisions of 2026-12-08: as easy as R's
`print` without its exact layout, in several languages).

### Added

- `format` and `print`: any result of rStats.js as readable text or Markdown. No result carries a tag: tests, power
  calculations, linear, generalized linear and mixed models, Cox models, survival curves and log-rank tests,
  metafor's models, estimated marginal means, ARIMA fits and principal components are recognised by their shape and
  laid out much as R prints them; every other result is shown property by property, with rules for names (an array
  of names labels the vectors of its length), parallel vectors (one table), "base.suffix" scalars (meta's common and
  random effects), tables and long vectors (listed by name; `full: true` shows them). Options: `locale`, `as`
  (`"text"` or `"markdown"`), `digits`, `full`, `explain`.
- `localeJa`: the Japanese dictionaries (labels, sentences, the names of the methods of tests, of estimates and of
  families), and `FormatLocale` for a language of one's own (a word it lacks is taken from English).
- `toBlocks`: the language-neutral blocks behind `format`, for a renderer of one's own.
- The analysis guide's chapter 12, "Printing results", in English and Japanese.
- The demo loads `dist/format.js` (an example of `format`, `print` and `toBlocks`; its [Run] code imports them from
  that file).

## 1.38.1 - 2026-12-08

The inventory of the code written before the clean room of 2026-11-09 (the user's decisions of 2026-12-08), and the
demo's fallback to the previous release.

### Changed

- The code that one early session wrote without separating the reading of R's source from the writing was rewritten
  in the clean room where it followed R's own conventions, and checked bit for bit against the old results and
  against high-precision references (experiments/precleanroom-log.md): `distSummary`; the distributions outside base
  R (`*kumar`, `*invgamma`, `*laplace`, `*pareto`, `*triang`, `*arcsine` and their generators); the descriptive
  statistics (`sum` to `diff`, the moments, `table`, `cut`, `cov` and `cor`, `pretty`, `hist`, `ecdf`, `quantile`,
  `IQR`, `fivenum`, `mad`, `rank`); `lu`, `prcomp` and the matrix operations. Every other file of that period names
  its published source and is recorded with it.
- Values that change: most of them are now correctly rounded where they were within a few ulp (`distSummary`'s
  closed forms, the d/p/q functions of the six distributions, `weightedMean`, `skewness`, `kurtosis`,
  `geometricMean`; D1394), and some extreme cases that were wrong are right (`distSummary` of pareto(a = 1e300),
  hyper(1, 1e300, k), beta(1e-300, 1e300); the old `weightedMean` was off by up to 4.8e-15 relative). The random
  streams are unchanged.
- As R: the error of `cbind` and `rbind` names the right argument ("(see arg 2)"), `outer` with `"^"` gives 1 for
  `1^Inf` and `1^NaN`, `seq` longer than 2^31 says "'by' argument is much too small", and `prcomp` of a matrix
  without rows or columns throws "a dimension is zero" (it threw a TypeError).

### Added

- The demo loads the previous release from jsDelivr while a new release is not yet on npm (main is published to Pages
  before the approval), and says so in its status line.

## 1.38.0 - 2026-12-08

Classification and clustering in `/multivariate` (Issue #589; the user's decisions of 2026-12-08).

### Added

- `silhouette` (cluster's `silhouette` with its `summary`): each observation's silhouette width and neighbour, the
  mean width of each cluster and of all, from cluster codes and dissimilarities (`dist`).
- `ckmeans` (Ckmeans.1d.dp's `Ckmeans.1d.dp`): optimal one-dimensional k-means by dynamic programming, with weights,
  and k chosen from a range by the Bayesian information criterion ("BIC" and "BIC 3.4.12"); Ckmeans.1d.dp's warnings.
- `classIntervals` (classInt's `classIntervals`): class intervals in all 14 styles: fixed, sd, equal, pretty,
  quantile, maximum, headtails, box, fisher, jenks, hclust, kmeans, dpih (KernSmooth's plug-in bin width) and bclust
  (e1071's bagged clustering). The random styles draw from R's stream as R does: kmeans, bclust (its bootstrap
  samples, the ties of its nearest-centre step and the jitter after a failure) and the sample of fisher and jenks on
  large inputs (`largeN`, `sampProp`) leave the generator where R leaves it.
- `naiveBayes` and `naiveBayesPredict` (e1071's `naiveBayes` and `predict`): numeric predictors by a normal density
  within each class, categorical ones (strings, logicals) by level proportions with `laplace`; `threshold` and `eps`;
  the formula and the x, y forms.
- Compared with R on 197 cases (oracle/cluster138.R) and on covering arrays of the options and input axes (708 cases,
  experiments/fuzz1351-multivariate-cluster.R). Differences D1389 to D1393 (Ckmeans.1d.dp and missing values or
  unequal weights on equal values, e1071's smoothing of a character predictor, classInt's jenks and fisher on
  ill-conditioned values).
- Demo examples for the five functions.

### Fixed

- `kmeans` draws its starting rows before it stops for "more cluster centers than distinct data points", as R does,
  so the random stream after the error is R's.

## 1.37.1 - 2026-12-08

Issue #588.

### Changed

- `mean`, `variance`, `sd`, `cov` and `cor` are faster on long vectors (on a million values: `mean` 1.5 times, `variance`,
  `sd`, `cov` and `cor` 3.4 to 3.8 times; docs/performance.md), and so are the moments of the groups inside the tests
  (t tests, analyses of variance), with the same results to the last bit: the double-double steps are written out on
  numbers instead of on arrays, and the deviations are formed inside the loop of the sum of products. A new test
  compares the bits of 206 inputs (lengths, scales, offsets, extreme values, subnormals) with those of 1.37.0.

## 1.37.0 - 2026-12-08

Reading Stata files: the second version of the data files of `/io` (Issue #587; the user's decisions of 2026-12-08).

### Added

- `readDta` (haven's `read_dta`): Stata data files (`.dta`) of Stata 4 to Stata 19, the formats 104 to 121, in both
  byte orders, with the options `colSelect`, `skip`, `nMax`, `encoding` and `dates`. Formats 113 to 121 are read from
  Stata's own programmer documentation (its online help `dta`, `dta_113` to `dta_121`); 104 to 111, which Stata no
  longer documents, from ReadStat's reader (MIT, the notice in THIRD_PARTY_NOTICES.md). Variable labels, value labels
  (in the file's order) and display formats beside the data; `%td` as days since 1970-01-01, `%tc` and `%tC` (its
  leap seconds taken out, as Stata defines it) as seconds since 1970 UTC, the weekly to yearly formats as numbers;
  long strings (strL, shared, binary); Stata's extended missing values `.a` to `.z` as null with their letters in the
  column's new `missingTags` (haven's `tagged_na`), their value labels kept (`valueLabels` entries with `tag`).
  Formats 120 and 121 (Stata 18's alias variables) are read beyond haven; 102 and 103 stop with an error that says
  why. Compared with haven 2.5.5 on files that haven and foreign wrote (formats 108 to 119) and on files written for
  the comparison from Stata's documentation (every format, both byte orders), and on covering arrays of the options.
- `asFactor` turns the labels of Stata's extended missing values into levels as haven's `as_factor` does (after the
  values; those in the data in the order they occur, then the others).
- The files before format 118 do not declare their encoding: their strings are read as UTF-8, Shift_JIS or EUC-JP,
  the one their bytes fit (haven reads them as windows-1252 and cannot read its own Japanese files of those formats).
- The demo's Data files tab reads Stata files; two sample files (`survey.dta`, `survey-ja.dta`).
- Differences D1384 to D1388 (trailing blanks kept, left-aligned date formats, `%tC`'s leap seconds, the encoding of
  the old formats, what haven 2.5.5 refuses or misreads).

## 1.36.0 - 2026-12-07

Reading data files: a new entry point `/io` (Issue #586) with the readers of the author's working repository
rDataIO.js, brought in without its history (`oracle/io/README.md`), made synchronous, and shaped as R's haven and
readxl read the files.

### Added

- `readSas`, `readXpt`, `readSav`, `readPor` and `asFactor` (haven's `read_sas`, `read_xpt`, `read_sav`, `read_por`,
  `as_factor`): SAS data sets (`.sas7bdat`, RLE and RDC compression included), SAS transport files (`.xpt` V5 and
  V8), SPSS files (`.sav`, `.zsav`, `.por`), from the file's bytes, with the options `colSelect`, `skip`, `nMax`,
  `userNa`, `encoding` and `dates`. Variable labels, value labels (in the file's order), user-defined missing values
  and formats beside the data; dates, date-times and times as R holds them (days and seconds since 1970-01-01 UTC)
  or as ISO strings. Compared with haven 2.5.5 on files it wrote and on portable files written for the comparison.
- `readXlsx` and `excelSheets` (readxl's `read_excel`, `excel_sheets`): Excel workbooks (`.xlsx`) with `sheet`,
  `range`, `colNames`, `colTypes`, `na`, `trimWs`, `skip`, `nMax`, `guessMax` and `dates`; readxl's guess of the
  column types, its repair of names, its coercions and warnings. Compared with readxl 1.6.0 on workbooks written for
  the comparison and on readxl's own examples.
- `readTable`, `readCsv`, `readCsv2`, `readDelim`, `readDelim2` (base R's `read.table`, `read.csv`, `read.csv2`,
  `read.delim`, `read.delim2`): delimited text from a string or a file's bytes, written anew (the earlier readers of
  rDataIO.js are not used): scan's tokenizing (separators, quotes, comments, blank lines), the header and row names,
  the number of columns (the first line's fields, or col.names, and the next four lines), fill and flush,
  type.convert (logical, integer, double, complex, character, factors), make.names, and R's warnings; UTF-8 or
  Shift_JIS found automatically, a byte-order mark dropped. Compared with R on files and on covering arrays of the
  options (986 cases). Beyond R, broken text is read as far as it goes, with warnings naming the lines, where R stops
  or loses data (a quote never closed, short and long lines, more fields than names, values not of their
  `colClasses`, missing or repeated row names); `strict: true` gives R's behaviour.
- Japanese text (beyond haven and R): text or a file that declares no character encoding (CSV; every SAS transport
  file; SPSS and SAS files without the record) is read as UTF-8, Shift_JIS or EUC-JP, the one its bytes fit, with a
  warning when not UTF-8; a few broken bytes are read as U+FFFD with a warning, the rest as it is; a short text valid
  in both UTF-8 and Shift_JIS is read as UTF-8 with a warning; `encoding: "auto"` does so whatever the file
  declares; `encoding` takes R's names ("CP932", "SJIS", "EUC-JP"); a file that declares UTF-8 with other bytes is
  read as `"auto"`, with a warning; the result's `encoding` says which was used. Excel workbooks are UTF-8 by their
  format. Compared with haven reading Shift_JIS files with encoding = "CP932".
- ReadStat (MIT) in THIRD_PARTY_NOTICES: the readers of SAS and SPSS files adapt it.
- The demo's Data files tab: reads a file the user chooses (in the browser; nothing is sent) or one of the sample
  files in `demo/samples/` (one small survey as CSV in UTF-8 and Shift_JIS, TSV, SPSS `.sav`, `.zsav` and `.por`, SAS
  `.sas7bdat` and `.xpt`, Excel `.xlsx`; offered for download, written by `scripts/demo-samples.R` and
  `scripts/demo-samples.mjs`), with the options that change the result, and shows the columns, the first rows, the
  warnings and the same reading in R and in JavaScript.

## 1.35.1 - 2026-12-07

Comparisons with R of every exported function on covering arrays of its options and input axes (pairs of options and
axes, triples within groups of related options; `test/fuzz1351-*.test.ts`, the experiments `experiments/fuzz1351-*.R`,
x86_64 R 4.6.2), and the errors they found. No new functions. The differences from R that they found are entries
D1088 to D1370 of the database of differences.

### Changed results

These fixes change the values of ordinary calls (not only of extreme or degenerate input); if you use these functions
under the conditions given, we recommend updating.

- **Meta-analysis**: metafor's `level` given as a proportion (0.95) was read as a percentage; `rma` without moderators
  and `intercept: false`; `rmaMv`'s degrees of freedom and its rho; `vcalc`'s covariance of a shared group;
  `metapropGlmm`'s pooled test and Hartung-Knapp interval; `pairwise` (netmeta) takes the risk ratio by default for
  binary data, as netmeta; `netsplit`'s comparison labels without a reference group ("B:A", R's) and netmeta's
  multi-arm decomposition; `predictRmaMv` without newmods on a model with moderators gives the fitted values.
- **Power and sample size**: `gsdesign`'s two-sided futility boundary (the Z statistic itself, as clinfun);
  `powerPaired2x2`'s two-sided strict rule; `powerStratify` with a short time unit; epiR's sample sizes with r ≠ 1 and a
  given n; `rfree1way`'s group sizes (truncated towards 0, as R) and row order; `free1way`'s nbins and one-sided Rao
  score.
- **Causal inference**: `balTab`'s default standard deviation, its observation rows and binary covariates.
- **Regression**: `glmnet` without an intercept (the standardisation's scale), `cvGlmnet`'s weights in cvm and cvsd,
  lambda.1se (the largest lambda within one standard error), its lambda sequence (the whole main path) and its
  multinomial nzero; `geeglm`'s order of the pairs (geepack's), its weighted scale and alpha, and its stopping rule;
  `rqPredict`'s coding of newdata and `rq`'s fitted values with weights of 0; `glmInfluence`'s sigma and weighted
  residuals for gaussian glm fits; `drop1`, `add1` and `step` of glm fits with a given scale (the changes of deviance
  divided by it, "scaled dev."), lm's Chisq with a scale; `vcovCL` with one clustering dimension and `multi0`;
  `betareg`'s maxit (the optimiser's limit, as R; the scoring goes on to the maximum).
- **Survival**: `survSplit`'s end, event and start columns; `timeROCAucCurve` and `timeROCAucDiff`'s default fp (R's 2);
  `coxme`'s `control.iterMax` is R's iter.max (it limited the search over the variances too).
- **Time series**: `kalmanForecast` with update (Pn); `stlm`'s residuals on the Box-Cox scale; `lambda: "auto"`'s lower
  bound −0.9; `forecastArima`'s drift before the regressors; `ets`'s damped search and fixed parameters; `stlf` on a
  series with missing values (the seasonally adjusted series interpolated as forecast's before the ets fit).
- **Control charts and tests**: `qcc`, `cusum` and `ewma` use the sizes given with a matrix (data one row per group), as
  qcc; the np chart with unequal sizes and a center given (qcc's reading); `grubbsTest` tests the value farthest from the
  mean (not always the maximum).
- **Ordinal and mixed models**: `clmm` rounds nAGQ as R (0 the Laplace approximation) and, where a variance stopped at 0
  or the search failed, returns the better fit (a start from small variances, Nelder-Mead where L-BFGS-B meets an
  undefined approximation, a regularised inner Newton step where the conditional modes' Hessian is not positive
  definite, as for the cauchit link); `polr` and `clm` keep R's columns beside the intercept (R's own thresholds); the
  profile intervals of `lmer` and `glmer` fits with a standard deviation estimated as 0, and REML fits refitted by ML.

### Fixed

- **Errors where R returns a value**: `coxme` with a fixed effect tending to infinity (separation, also a binary
  covariate in ordinary units) returns the fit with R's warning "Loglik converged before variable j ; coefficient may be
  infinite." (it stopped with "the penalized information is numerically singular"); `survreg` and `tobit` with weights
  near 1e8 and an outlier reach the maximum (NaN or a stop at the start before); `glmnet` with columns near 1e±300 (it
  did not return or gave NaN); `rlm` and `nls` near 1e8; `geeglm` near 1e8 and 1e-300; `se.contrast` and `modelTables`
  near 1e301; `zTest` near 1e300; `rmst2` near 1e-300; the matrix functions, `mqcc` and `processCapability` near
  overflow.
- **R's warnings that were missing**: the recycling warnings of the matrix operations, `matrix`, `kappa`, `chol` with
  pivoting and `lu`; `approx`, `spline`, `optimize` and `uniroot`; `cov2cor` and `princomp`; optim's Brent and
  L-BFGS-B messages; the F-test warning of binomial and Poisson `drop1`; summary.lm's perfect-fit warning in the
  sandwich functions; `btm`'s saturation warning; `polychor`'s, `structTS`'s and `autoArima`'s warnings.
- **Checks as R's**: the options of the time-series functions (`acf`, `pacf`, `ccf`, `boxTest`, `diffinv`, `ets`,
  `holtWinters`, `ar`, `arima`, `stl`, `mstl`, `decompose`, the unit-root tests, `ndiffs`, `nsdiffs`), of `nlminb`
  (its control ranges), of the numerical derivatives, of `qcc` and the other charts, of `processCapability` and of
  `lmer` (a random-effects column whose estimate overflows in the data's units is now a RangeError that says so).
- **Edge cases**: `plnorm` at sdlog 0, `qtriang` near the mode, `dinvgamma` and `pinvgamma` at a large alpha, `df` with
  small shapes, `gamma` above 33, `gammainc` at a = Inf, `rmultinom`'s remaining probability, `psmirnov`'s upper tail,
  `qsmirnov` outside [0, 1], `qmvnorm` and `qmvt` at p 0 and 1, `pmvnorm` with corr and sigma; `fft` with missing
  values, `specPgram` of a constant series, `rwf` with a lag below 1 (it did not return); `caCoord`'s default type and
  symbiplot, `lda`'s rank rules and `ldaPredict`'s dimen, `isoMDS`' and `sammon`'s centring, `interpSpline`'s knots
  outside the ends, `cancor` by QR, `manova`'s residual rank; `tableOneSmd` with one-valued groups, `ksmooth`'s
  nPoints, `loess` with missing values and weights; `clogit`'s missing rows and df, `tmerge`'s cumtdc, na.rm, delay and
  options, `cuminc`, `timepoints` and `rmst2` without merging close times, `crr` with failcode equal to cencode;
  `wilcoxTest` with two constant samples; the effect sizes of constant samples; `emmeans`' standard errors with an
  aliased column of zero covariance, `refGrid`'s default infer, `bootMerLmer`'s useU with reForm, the lmer minimiser
  on a flat criterion.
- **Speed**: `clmm`'s inner Newton stops at the rounding of its criterion (69 s to 8 s on 10000 rows), `free1way` on
  large n (a tridiagonal Hessian), the bounded multinomial `cvGlmnet` (it did not return).

### Documentation

- The database of differences: entries D1088 to D1370 for the differences these comparisons found, in English and
  Japanese; the Japanese API reference updated for the changed TSDoc.
- CONTRIBUTING and ROADMAP: a function is compared with R on covering arrays of its options and input axes before the
  version that adds it is published; the release steps check that coverage and run the tests on Node 22 too.
- TSDoc: `lmer` (a column beyond 2^±500), `coxme` (a coefficient tending to infinity), `svyglm` (complete rows and
  survey's n), `backSpline` (a spline in polynomial form), `stlf` (missing values), and the options whose behaviour
  changed above.

## 1.35.0 - 2026-12-03

1.35.0: the parts of four areas that the earlier versions left out by decision (ROADMAP's "Left out by decision"):
estimated marginal means, mixed models, metafor, and diagnostic accuracy, survival and power. 22 new functions and
new options of existing ones, each compared with R (or, where no R package in the reference set has it, with the
published formulas computed in R); the differences from R are entries of the database of differences (D1044 on).

### Added

- **Estimated marginal means** (`/emmeans`):
  - `emmSummary`, `emmConfint`, `emmTest`: `biasAdjust` and `sigma`, the bias-adjusted back-transformation (R's
    `bias.adjust`, with the exact second and third derivatives of the inverse link); `refGrid`, `emmeans` and
    `emtrends` take `sigma` and `biasAdjust` as defaults for their summaries, and `regrid` has `biasAdjust` and `sigma`.
    The grid's `sigma` is the residual standard deviation of lm, lmer and gaussian glm fits.
  - `emmeans` and `emtrends` take a two-sided formula (`"pairwise ~ A"`, `"trt.vs.ctrl ~ A | B"`) and return the means
    (trends) with their contrasts (`EmmList`, `EmtrendsList`, R's emm_list); their `adjust` option sets the default
    adjustment of the contrasts (or of the means for a one-sided formula).
  - `refGrid` and the functions built on it: `multLevs`, the factors of a multivariate response (R's `mult.levs`), and
    `counterfactuals`, G-computation grids with `actual_` factors (R's `counterfactuals`; also for lmer and glmer fits).
  - `jointTests`: the "(confounded)" rows of models with empty cells (`showconf`, default true, as R).
  - `emmPlotData`: the comparison arrows of R's `plot(emm, comparisons = TRUE)` (`comparisons`, `comparisonAdjust` for
    R's `adjust`, `alpha`): the columns `lcmpl` and `rcmpl`, R's discrepancy warnings in `meta.warnings` (a new field)
    and R's error for a negative arrow. emmeans documents only an "ad hoc weighted regression"; the rule (the weights,
    the targets, the 2% limits) was found from R's outputs and reproduces R's arrows to 1e-13 (about 1e-9 with tukey).
- **Mixed models** (`/mixed`):
  - `bootMerLmer` and `bootMerGlmer`: the parametric bootstrap of a mixed-model fit (lme4's `bootMer`): `nsim`
    responses simulated with R's random stream (as `simulateLmer`/`simulateGlmer`, with `seed`, `useU` and `reForm`),
    the model refitted to each from the fit's estimates (as lme4's `refit`), and a statistic of every refit given as a
    JavaScript function; failed refits are rows of NaN with R's warning.
  - `confintLmer` and `confintGlmer`: `method: "boot"`, the bootstrap intervals of lme4's `confint(method = "boot")`
    (`nsim`, default 500; `bootType` `"perc"`, `"basic"` or `"norm"`, with boot.ci's warnings; `seed`).
  - `confintGlmer`: profile intervals of fits with `nAGQ > 1`, on the adaptive Gauss-Hermite deviance (an error
    before).
  - `simulateLmer` and `simulateGlmer`: `newdata`, `newparams` (`theta`, `beta`, `sigma`) and `allowNewLevels`, as
    lme4's `simulate` (new effects for newdata's levels in R's order and random stream; conditioned terms keep the
    spherical modes); the result has `warnings`. For a binomial `cbind()` response the numbers of trials are newdata's
    (lme4 uses the fit's).
  - `simulateGlmer` simulates the inverse.gaussian family (Michael, Schucany and Haas's generator; lme4 needs statmod,
    which the reference image lacks, so these responses are not compared with R).
- **Meta-analysis** (metafor):
  - `rma`: the estimators `"PMM"` (median-unbiased Paule-Mandel), `"GENQ"` (generalized Q-statistic) and `"GENQM"`
    (its median-unbiased version), and user-defined `weights` for every estimator (weighted coefficients with the
    sandwich covariance; metafor's `weights`); the fit's `weights`. `confintRma`: type `"GENQ"`, the generalized Q
    interval (the default for GENQ and GENQM fits), and profile-likelihood intervals of weighted fits. `robustRma`,
    `forestPlotData`, `baujatPlotData`, `regtest` and `predictRma` use a fit's weights.
  - `rmaMv`: known correlation matrices of `~ 1 | id` terms (`R`, with `Rscale` "cor", "none", "cor0", "cov0":
    phylogenetic and genetic correlations), the structures `"CAR"` (continuous-time autoregressive), `"SPEXP"`,
    `"SPGAU"`, `"SPLIN"`, `"SPRAT"`, `"SPSPH"` (spatial, with `dist` "euclidean", "maximum", "manhattan" or a distance
    matrix; the range fitted from several starts) and `"GEN"` (random slopes of an inner formula), and `sparse`
    (accepted; the same results). `profileRmaMv` and `confintRmaMv` follow the bounds of these components;
    `predictRmaMv` has no prediction interval for GEN fits (as metafor). New types `RmaMvNamedMatrix`, `RmaMvDist`.
  - `vcalc`: `time2` (contrasts between time points, within and between subjects) and `rvars` (the clusters'
    correlation matrices row by row).
  - `robustRma`: `clubSandwich`, the CR2 estimator with Satterthwaite degrees of freedom and the HTZ test (computed by
    rStats.js; the clubSandwich package is not in the reference image); the result's `vcov`.
  - `rmaGlmm`: metafor's experimental measures `"RR"`, `"RD"` (UM.FS, UM.RS), `"PLN"` and `"PR"`; `escalc`: `"PLN"`
    and `"PR"`.
- **Survival analysis** (`/tests`):
  - `coxphResiduals`: the score, dfbeta and dfbetas residuals of a coxph fit (survival's `residuals.coxph`), with
    strata, weights (`weighted`), counting-process data and clusters; `collapse` sums them over the fit's clusters or
    over given labels (the cross-product of the collapsed dfbeta residuals is the robust variance).
  - `survfit`: `scale`, which divides the times, the restricted mean and its standard error and the medians, as
    `summary.survfit(scale)`.
  - `crr`: `cengroup`, censoring distributions estimated within groups (cmprsk's weights); the variance counts every
    failure in each group's censoring term (cmprsk counts only the group's own; see the differences from R).
  - `survivalROC`: the nearest-neighbour estimator (`method: "NNE"`, R's default) with `span` and both windows or
    `lambda`; the method is "NNE" when `span` or `lambda` is given, "KM" otherwise (as before).
- **Diagnostic accuracy and agreement** (`/tests`):
  - `rocTest`: `method: "venkatraman"`, Venkatraman's permutation tests of the equality of two ROC curves, paired and
    unpaired, with R's random stream (the unpaired test pools the proportion of cases over both curves; pROC divides by
    twice the first curve's size).
  - `multiclassRoc`: Hand and Till's multi-class AUC from one predictor or from scores per class (pROC's
    `multiclass.roc`).
  - `smoothRoc`: binormal and kernel-density smoothing of a ROC curve (pROC's `smooth`).
  - `ciCoords`: bootstrap intervals of the coordinates of a ROC curve at given thresholds or at the best threshold
    (pROC's `ci.coords`), with R's random stream.
  - `diagnosticTests`: Youden's index and the number needed to diagnose, with epiR's limits.
  - `mcreg`: the rest of mcr's methods, `methodReg` "LinReg" and "WLinReg" (least squares, weights 1/x²),
    "PaBaLarge" (Passing-Bablok with binned angles, option `nBins`) and "PBequi" and "TS" (equivariant
    Passing-Bablok, Theil-Sen; jackknife and bootstrap intervals, not mcr's analytical one).
  - `ICC`: missing ratings on the REML path (psych's default), by a small REML of the crossed model; `variances` (the
    subject, rater and residual variance components) in the result.
  - `blandAltmanRegression` and `blandAltmanRepeated`: regression-based limits of agreement and limits from repeated
    measurements (Bland and Altman 1999, 2007; no R package of the reference set has them, so they are checked
    against the same formulas computed with R's lm and aov).
- **Hypothesis tests** (`/tests`):
  - `logTOST`: TOST of the ratio of means on the log scale (TOSTER's `log_TOST`).
  - `wilcoxTOST`: TOST with Wilcoxon-Mann-Whitney tests, the Hodges-Lehmann estimate and the rank-biserial
    correlation, concordance or WMW odds (TOSTER's `wilcox_TOST`; the signed-rank effect sizes are positive where x
    exceeds y, see the differences from R).
  - `bootTTOST`: TOSTER's `boot_t_TOST`, the bootstrap of the t statistic for equivalence and minimal-effect tests
    (one, two and paired samples) with studentized, basic or percentile bootstrap intervals of the raw effect and the
    standardised mean difference; the resamples are R's for the same seed. Its p-values studentize each resample by
    its own standard error (Efron and Tibshirani's statistic), unlike TOSTER's, which takes each resample's variance
    about the mean moved to the null and so depends on the location of the data (see the differences from R: the
    resamples, replicates, intervals and t tests are TOSTER's, only the p-values differ).
- **Power and sample size** (`/tests`):
  - `ph2single`: exact single-stage phase II designs (clinfun's `ph2single`).
  - `gsdesignNormal`, `gsdesignBinomial`, `gsdesignSurvival`: group sequential designs with Wang-Tsiatis efficacy and
    non-binding futility boundaries (clinfun's `gsdesign.*`), with crossing probabilities by recursive numerical
    integration (clinfun's are randomised beyond two looks) and the drift.
  - `powerCT`, `ssizeCT`, `powerEpi`, `ssizeEpi`, `numDEpi`: the pilot-data forms (powerSurvEpi's `powerCT`,
    `ssizeCT`, `powerEpi`, `ssizeEpi`, `numDEpi`), a pilot data set as the first argument; the CT forms return the
    life tables (the first time's failure probability as Rosner's definition; see the differences from R).
  - `powerEpiInt`, `ssizeEpiInt`: power and sample size for an interaction of two binary covariates in a Cox model
    (powerSurvEpi's `powerEpiInt.*`, `ssizeEpiInt.*`, `powerEpiInt2`, `ssizeEpiInt2`), the covariates given in R's
    three forms.
  - `powerStratify`, `ssizeStratify`: the stratified log-rank test (powerSurvEpi's `power.stratify`,
    `ssize.stratify`; the power solved exactly).
  - `ssizePaired2x2`: the smallest number of pairs whose exact McNemar test reaches a power (exact2x2 has only the
    power, `powerPaired2x2`).
  - `epiSssimpleestb`, `epiSssimpleestc`: sample sizes to estimate a proportion (with an imperfect test) or a mean by
    simple random sampling (epiR's `epi.sssimpleestb`, `epi.sssimpleestc`).
- `blandAltmanRepeated`: Zou's (2013) MOVER intervals of the limits (`lowerLimitConfInt`, `upperLimitConfInt`, option
  `confLevel`), for the "constant" design and for the "varying" one with Zou's estimates (option `method: "zou"`).
- `mcreg`: the analytical intervals of equivariant Passing-Bablok and Theil-Sen (`methodReg` "PBequi", "TS"), Dufey's
  (2020) standard errors as mcr computes them (now the default `methodCi` for these two); `xmean` is mcr's point of least
  variance and the bootstrap's resample SEs are the analytical ones. Undefined intervals (too few distinct slopes) are
  -Inf to Inf with a warning; Theil-Sen with tied x and decimal data with many ties can differ from mcr (rounding).

### Changed

These change results that earlier versions returned (all in the direction of R's documented behaviour or of the
correct value):

- `jointTests` adds R's "(confounded)" rows by default where a model has empty cells (`showconf: false` leaves them
  out, as before); the terms of a multivariate response with interactions are in R's order (G, H, rep.meas, G:H, ...;
  rep.meas came after the interactions of G and H).
- `rmaMv`: a missing value in a random term's variable (the `id` of `~ 1 | id`, an inner or outer variable) is
  metafor's error; earlier versions took it as a level. `profileRmaMv` starts its refits inside the components'
  bounds.
- `glmer` on separated data: the logit and cloglog links fit (they failed with "pwrssUpdate did not converge"), the
  probit link stops at a finite coefficient (it reached about −1e151), and the other coefficients have finite standard
  errors (they were NaN), as lme4's; the separation warning is also given where the penalised IRLS stopped on
  separated data.
- `glmer` fits the identity link of the binomial where the fixed part alone gives probabilities outside [0, 1]; with
  `nAGQ > 1` a quadrature node outside [0, 1] has likelihood 0. Fits that succeeded before are unchanged.
- `confintGlmer`'s profiles minimise the nuisance parameters with the analytic gradient of the deviance and the fixed
  effects in units of their standard errors: about ten times faster, the same intervals to their tolerance, and a
  predictor in units of 1e±150 no longer makes an interval NaN.
- `coxph` with weights of 2^64 or more or below 2^−64: the test of convergence is on the weights brought to [1, 2),
  so the number of iterations and the coefficients (about 1e-8) can change; other weights are unchanged.
- `crr` with a covariate column whose largest absolute value is below 2^−16 or 2^40 and above: fitted on the columns
  scaled by powers of 2 (covariates × 1e−150 gave the coefficient 0, as R; × 1e16 and above ran out of iterations);
  other columns give the same iterations and values bit for bit.
- Errors that are now results: `crr` with `cengroup`, `rocTest` with `method: "venkatraman"`, `survfit` with `scale`,
  `confintGlmer` of `nAGQ > 1` fits, `simulateGlmer` of the inverse.gaussian family, `ICC` with missing ratings
  (with `lmer: false` they are still an error), `survivalROC` with `span` or `lambda`.
- Types: `EmmGrid` has `sigma` (and `biasAdjust`); `emmeans` and `emtrends` are overloaded (a two-sided formula
  returns `EmmList`/`EmtrendsList`), and so are `powerCT`, `ssizeCT`, `powerEpi`, `ssizeEpi` and `numDEpi` (the pilot
  forms); `diagnosticTests`'s result has `youden` and `nnd`, `ICC`'s `variances`, `RmaResult` `weights`,
  `RobustRmaResult` `vcov`, `emmPlotData`'s meta `warnings`.

### Fixed
- `rma`: the standard error of tau2 of the EB, PM and PMM estimators is metafor's sqrt(2) k / (sum w_i sqrt(k - p))
  (it was a Q-profile delta method, up to 36 times R's value on random data); `R2` of equal-effects models (EE, FE) with
  moderators is metafor's adjusted R-squared of the weighted regression of the estimates on the moderators (it was 0).
- `metabias(method: "Harbord")` of a `metabin` fit with `sm: "RR"` uses the efficient score of the log risk ratio, as
  meta (it used the odds ratio's score for every measure); `metabin`'s result has the new field `sm` for this.
- `supsmu` orders tied x by y, as R (the order of the input before): with many tied x and a fixed span the fits were up
  to 0.4 % off R's (faithful, quakes, airquality); they now agree.
- `lmer`: a fit whose criterion does not depend on some elements of θ at the estimate (a random slope of a level that
  occurs in one group only, once the intercept's element is 0) is returned with those elements at the start, as
  lme4's, instead of the error "the minimisation of the criterion over theta did not converge".
- `refGrid` and the functions built on it detect, as R, the nesting of a covariate with two values or more in the grid
  in an interaction without its main effect (`y ~ A + B + A:x` with `at: { x: [..2 values] }` has x %in% A), and
  `emmeans`' `"proportional"` and `"outer"` weights count the frequencies within the nests: the means of A had B's
  marginal frequencies instead of each level's own (R's).
- `jointTests` tests every set of the grid's variables within a term, ordered as R (`y ~ A:x` tests A, x and A:x; it
  tested A:x with 3 df); `by` is allowed with nesting when no `by` variable is nested or groups a nested one.
- The df2 of `jointTests`' "(confounded)" row and of terms with non-estimable contrasts for lmer fits: the estimable
  part is made as R's (6.52 where it gave 6.29).
- `jointTests` gave a term without estimable contrasts the full df in models with two or more empty cells (the
  rounding residue of a projection was taken as a direction).
- `emmeans` of `glm` fits: the standard errors with covariates of extreme scale (× 1e−300) are finite (the
  covariance's column exponents kept apart, as for `lm`).
- `bootMerGlmer` and `confintGlmer(method = "boot")`: refits of Gamma fits with the inverse link whose penalised IRLS
  from the starting means fails start from the given fixed effects (as lme4's `refit`).
- `vcalc`'s correlations of contrasts were NaN with weights near 1e200; its error for `time1` without `phi` is R's
  text.

### Documentation

- The behaviour documents record the decisions of 1.35.0 (oracle/emmeans-behaviour.md Choices 22-32,
  oracle/mixedconfint-behaviour.md and mixedsimulate-behaviour.md, oracle/meta127-behaviour.md Choices 13-34,
  coxph2, survfit2, competing, roc, tdroc, samplesize and methodcomparison-behaviour.md), each experiment's trial and
  error in `experiments/feat135-*-log.md`, and the Japanese API reference translates the new functions and options.
- The demo has examples of the 22 new functions and of the main new options, compared with R.

## 1.34.1 - 2026-12-03

Comparisons with R on random inputs with random combinations of options (`test/fuzz135-*.test.ts`, the experiments
`experiments/fuzz135-*.R`), and the errors they found.

### Fixed

- `glmAnova` of a fit from a formula adds whole terms, one row per term with the term's label (`NULL, g, x`), as R's
  `anova(glm)`; it added the model matrix's columns one by one (`x1, x2, ...`), so a factor of three levels, `poly()` or
  an interaction gave several rows. A fit from a matrix keeps one row per column. A refit of a smaller model whose first
  step is invalid starts again from the intercept-only fit.
- `anova(fit0, fit1)` of `lm` fits where the larger has no residual degrees of freedom: F and p are NaN without a
  warning, as in R (F was 0 with the warning of an essentially perfect fit).
- `predict` of a weighted `lm` with `interval: "prediction"` gives R's warning "Assuming constant prediction variance
  even though model fit is weighted".
- `glmConfint` no longer throws when a refit of the profile fails, and finds limits where R's are right and it gave NaN
  (the refits keep the fit's QR tolerance, fall back to the deviance rule, restart from other coefficients and move
  back towards the estimate); NaN remains only where no restricted fit can be made.
- `glm` reaches the maximum likelihood fit when the deviance is in tiny units (a response near 1e-8): R's convergence
  rule, which stops such fits after one iteration far from the maximum, is applied in the units of the deviance.
- `coxph` uses the formula's `offset()` term (it was ignored), in the fit, the tests, the linear predictor and
  `coxZph`; `survfitCoxph` of such a fit, and `offset()` with a frailty or `tt()` term, are errors.
- `coxph` of counting-process data warns "beta may be infinite", as R.
- `survfitCoxph`'s log-log limits are [1, 1] where the curve is 1 (they were NaN).
- `survreg` with the gaussian, logistic, t and extreme-value distributions fits a response far from 1 in size (beyond
  2^±10, from about 2e4) divided by a power of 2; its coefficients were NaN. A fit with an aliased column no longer stops
  after one iteration below the intercept-only fit.
- `rma`: `test: "knha"` no longer truncates the Knapp-Hartung factor at 1 (that is metafor's `"adhoc"`); with `test`
  `"t"` or `"knha"` and several tested coefficients `QM` is the F statistic (the Wald statistic over m); `H2` of
  equal-effects models is `QE / (k - p)` (not truncated at 1), and `I2` is 0 when k = p.
- `rma`: the Sidik-Jonkman estimator with moderators starts from the variance of the estimates about their unweighted
  mean, and the Hunter-Schmidt estimator with the small-sample correction uses k / (k - p), as metafor; redundant
  moderator columns are dropped before the number of coefficients is compared with k, and a random-effects model with
  as many coefficients as estimates is an error, as metafor.
- `rma`: a Fisher scoring step of ML and REML that would go below 0 is halved unless the maximum is at 0 (it could stop
  at 0 far from the maximum when a study variance is tiny).
- `confintRma`: profile likelihood intervals of fits by estimators other than REML use the ML likelihood; an empty
  Q-profile set is [0, 0] with `ci.null` true, as R (the upper bound was NaN). `predictRma`: Riley's prediction
  interval with k - p - 1 = 0 uses the t quantile on 1 df (it was NaN). `regtest` with `model: "lm"` no longer fails at
  variances near 1e-9.
- `escalc`: RR, OR, RD and PETO recode ±Inf to NaN with metafor's warning; SMD values above 2 in absolute value give
  metafor's warning. `rmaMh`, `rmaPeto`: the warning on the tables left out, and degenerate heterogeneity statistics
  as metafor.
- `metaprop`, `metamean`, `metarate`: by default no test of the pooled values (statistic and p-value NaN), as meta's
  `null.effect = NA`; they were tested against 0 on the scale of `sm`. The new option `nullEffect` gives the test.
- `metabin`: meta's warning on `QCochrane` with another method or estimator; with `sm: "RR"` studies with all events in
  both groups are kept, as meta; no tau2 interval with Mantel-Haenszel and DerSimonian-Laird; the seTE of a study left
  out is Inf for OR by Mantel-Haenszel or the inverse variance, as meta (it was NaN).
- `metabias`: Thompson's test fits the meta-regression with the meta-analysis's tau2 estimator; Begg's test corrects
  the variance of Kendall's S for ties.
- The Jackson and Biggerstaff-Jackson tau2 intervals of meta's functions, `metainf` and `metacum` are much faster (a
  call took up to 10 s); the generalised Q interval leaves out the zero eigenvalue (two studies: the closed form).
- `emmeans`, `refGrid`, `jointTests`: the option `regrid` regrids the reference grid before the averaging, as R (it
  was accepted and ignored). `regrid`: a non-estimable row no longer makes every standard error NaN, a value outside
  the new scale's domain is NA, and the back-transformed estimate is named `response`.
- `emtrends` with `maxDegree > 1`: one row per degree (the factor `degree`, a `by` variable) at R's points; the trends
  were averaged over the degrees.
- `emmSummary`: R's annotations (the note that contrasts are still on the link scale, the adjustment's "varying numbers
  of tests" and "for 1 tests", no Scheffé note of rank 1, the averaging note) and the column `null` only where the
  back-transformed null is not 0.
- `contrast`: `del.eff` of a single mean is NaN (it was the mean itself). `emmeans` with `weights: "flat"`: a row that
  is not averaged keeps its prediction in a cell without data (it was NaN).
- `jointTests`: a factor whose complement in a term is not a model term is tested by its levels (`A:x` of
  `y ~ A + B + A:x`); a term with a non-estimable part is tested on its estimable part (note `e`) instead of being left
  out.
- `emmeans` of an `lmer` or `glmer` fit with dropped columns: cells that are not estimable are NaN.
- `lmer`: nearly collinear fixed-effects columns (an intercept and a covariate near 1000) no longer make the fit fail;
  a minimum on the boundary is compared with the minimisation from lme4's start, which can be lower.
- `glmer`: a warning when the fitted means reach 0 or 1 (separated data). `kenwardRoger`: the df of a single row is
  exact (2 / A₂; the general formula gave 1.86 or NaN for 2).
- `aov` with an `Error()` term whose treatment part has a call that is not also inside `Error()` (`factor(conc)`,
  `log(c)`) no longer fails with "object 'factor(conc)' not found".
- `smoothSpline(cv: true)` with tied x gives R's warning "cross-validation with non-unique 'x' values seems doubtful".
- `tsoutliers` and `tsclean` adjust a seasonal series only when the strength of seasonality of its robust MSTL is at
  least 0.6, as forecast does; they always adjusted, and flagged points that R does not (a monthly series with two
  adjacent outliers).
- `qt(Math.log(0.5), df, { logP: true })` is 0, as R (it was -4.9e-17, the wrong sign).
- `dpois`, `dbinom`, `dgeom` and `dnbinom` round an x within the integer tolerance half to even, as R (half up before).
- `psmirnov(q, sizes, { exact: false })` is 1 (upper tail 0) for q above 1, where D cannot be; the limiting
  distribution alone gave 0.965 at q = 1.5.
- `qsmirnov` with ties (`z`) takes its answer from the whole lattice i/m − j/n, as R; it searched only the values D can
  take given `z`.
- `lowess` keeps an exact fit (three points with `f = 1`): the robustness iterations stop when every residual is
  rounding residue of the scale of y, which decided the weights by chance.

### Documentation

- **Demo wording:** the example cards and the Compare with R tab say what is compared: each example's JavaScript run
  with rStats.js in the browser against the values R computed beforehand (demo/r-results.json), with the largest
  relative error and the tolerance it must be within; a card with a looser tolerance gives the reason after a lead,
  a closed "How to read a card" explains the parts and the labels, and the labels explain themselves on hover. The
  Compare with R table has a tolerance column and gives the date of R's values in the page's language.
- **Demo:** long example titles show their name and, after the colon, the detail in smaller text; version numbers are
  left out of titles. The Plot data tab says where R's values come from, names its table's columns, and gives the
  example data sets' names in Japanese. The link to a local build is offered only on a local host.
- **Japanese:** the demo's Japanese text is in the polite style throughout, with the names of people in Latin letters
  as in the glossary; "sampling variance" (metafor's `vi`) is now 推定値の分散 in the glossary, the API reference, the
  demo, README.ja.md and the differences document, so that it is not confused with the sample variance (標本分散).

## 1.34.0 - 2026-12-03

The results of a check of the whole repository: every export compared with R or a reference, R's warnings in every
result, degenerate inputs as R treats them, a demo that runs any code, and GitHub Actions that run less.

### Added

- **R's warnings in every test, model and fit result** (`warnings`, R's text, each once, in R's order) and passed to the
  handler once under the called function's name: `lm` from a matrix, the meta package's functions, the time series fits
  and tests (`arima`, `arima0`, `ar`, `ets`, `stl`, `holtWinters`, the tseries tests, the forecasting methods), the
  multivariate fits (`cancor`, `princomp`, `sammon`, `isoMDS`, `ca`, `mjca`, `manova`), the summaries of fits
  (`multinomSummary`, `betaregSummary`, `tobitSummary`, `geeVcov`, ...), the causal functions, emmeans and its
  summaries, the timeROC family, `glmnet` and `cvGlmnet`, `uniroot`, `mleSummary`, `rqAnova` and others; R's own texts
  where R warns under the same condition (tseries' "p-value smaller than printed p-value", arima's fixed AR parameters,
  Match's group sizes, glmnet's small classes, uniroot's non-convergence, ...).
- camelCase aliases beside R's names: `ranktest`'s `pValue`, `factanal`'s `statistic`, `df` and `pValue`, the `statistic`
  of `cuminc`'s tests.
- `ties = "ordered"` in `approx`, `spline` and `splinefun`; `regtest`'s option `ni` (the sample sizes for the predictor
  `"ninv"`).
- Types that public signatures already used are now exported (type only): `EtsError`, `EtsTrend`, `EtsSeason` (`/timeseries`),
  `MleParams` (`/regression`, the former internal `Params` of `mle`), `SurvregTable` (`/tests`), `FnValue` (`/numerics`)
  and `SmirnovAlternative` (`/distributions`).
- **Demo:** a [Run] button on every JavaScript code block opens the code in an editable box, runs it in a worker that can
  be stopped, and shows the result as R prints it, as tables or as a JSON tree; forms for survival, meta-analysis,
  multivariate analysis, time series, smoothing, models, causal inference, nls, rlm, clm and forecasting; a smoothing
  tab; figures for every plot-data function; every export in an example compared with R (459 examples), with the
  reason for every tolerance looser than 1e-8 shown on its card.

### Changed

- An unknown option is a RangeError also in `geeSummary`, `rlmSummary` and `rlmVcov`, which ignored it (CONTRIBUTING's
  rule; a fix, released as such).
- As R's meta package: a study with a standard deviation of 0 in `metacont` (and a standard error of 0 in `metagen`, with
  meta's warnings) gets no weight and is left out of the pooled estimates and k, instead of a weight from the other
  group's sd (which underestimated its standard error); `trimfill` throws for fewer than three studies (it returned a
  meaningless result for two); `metacum` and `metainf` give one row per study (a study without weight repeats the row
  before it, or the overall fit) and pool fits of the Mantel-Haenszel and Peto methods with their own method instead of
  inverse variance; `metaSubgroup` keeps a subgroup without weighted studies.
- `mediate`, `simSlopes`, `johnsonNeyman`, `moderatedMediation`, `sammon`, `isoMDS`, `geeAnova`, `coxmeAnova` and
  `regtest` include the warnings of the fits and computations they use; `clogit`, `ppr`, `pacf` and `survfit` with a
  Cox fit pass their warnings under their own name, and the functions that never passed them now do.
- Input without a defined result is an error, as CONTRIBUTING's first rule says (R returns NaN, a limit or an
  arbitrary value there): `propTest` with no successes or no failures in any group, `metacor` with a correlation of 1,
  `betareg` with a constant response, `glmnet` with a group of one row or Poisson counts that are all 0, `lmer` with an
  unbounded REML criterion, `splineDesign` with all knots equal, `powerRocTest` at an AUC of 0 or 1, an effect size of
  the pwr functions solved at power = significance level, `ma`, `fourier` and `naInterp` where R refuses them, and an
  unknown `ties` in `approx`, `spline` and `splinefun` (it was taken as "mean").
- `glmnet` fits a constant column with a coefficient of 0, as R (it threw).
- `clm`'s `maxIter` counts as R's `clm.control(maxIter)` (one step fewer than before for a given number); the default
  fit is unchanged, and `maxIter: 0` still evaluates the model at `start`.
- `balTab` treats every two-valued covariate as binary, as cobalt; `match` with `M` above the size of the other group
  uses that size, as Matching.

### Fixed

- `qmvnorm` and `qmvt` used the correlations of `sigma` and ignored its standard deviations.
- The intervals of H and I² for two studies (`heterogeneityIntervals`, `metagen` and the functions built on it) were
  always NaN; they are given when Q > k, as meta.
- The standard error of a study whose effect is not defined is NaN (R's NA), not a number: `metamean` with an sd of 0 or
  (MLN) a negative mean, `metacont`'s ROM with a negative ratio; the prediction interval of one weighted study is NaN.
- `metabin` with Mantel-Haenszel and DerSimonian-Laird gave a NaN random-effects estimate for one weighted study.
- `qnbinom` near the largest double returned NaN or Infinity where the answer is finite.
- `shewhartRules` lists the violating runs in qcc's order; `ocsbCritical` follows R beyond its table (it was up to
  1.2e-3 off); `minRootModulus` is accurate at multiple roots (it lost half the digits).
- `polyroot` gives a multiple root as one value repeated; a double root was split into two nearby real roots.
- `regtest` uses the method and test of the rma fit it is given (it always used REML and z), and its `"ninv"` predictor
  and `model: "lm"` were wrong; `forecastEts`'s simulated intervals use R's quantile type; `dummyCoef` with `useNa`
  leaves only the aliased cells NA (whole interaction terms were NA).
- `glm`'s working residuals lost their digits for fitted values near 1; `clm` could end at the optimum with NaN standard
  errors on ordinary data; `survreg` and `tobit` took a failed Newton step for convergence; `proj` and `modelTables` of
  a saturated `aov` gave the rows in reverse order.
- Degenerate inputs as R treats them (found by comparing about 1,700 such cases with R): `anova` and the dfbetas of a
  fit without residual degrees of freedom, `rlm`'s standard errors with n = p, `geeglm`'s AR-1 correlation with
  single-row clusters, `kpssTest` on a constant series (it rejected stationarity), `moodTest` with every value tied,
  `rma` (DL) with one study, `ar` on a series of zero variance, `stl`'s robust fit of a series with one outlier, `schur`
  and `eigen` of a zero matrix, `boxCoxLambda` of short series, `nlminb` started at a stationary point, the RR of
  `pairwise` with every patient an event, `netmeta`'s comparisons with a standard error of 0; R's warnings in `polr`,
  `clm`, `survdiff`, `covRoc` and `trimWeights` where R warns.

### Tests

- Every export is compared with R or a high-precision reference, and a ledger (`test/comparisons.json`) with a test
  keeps it so; new comparisons for the multivariate normal and t, the self-starting models, the helpers that were tested
  only through others, and the plot data; R's values that lived only in `experiments/` moved to oracles that regenerate
  them; the generator of four metafor fixtures restored.
- Timing checks scale with the machine and retry, so a loaded runner does not fail them; a missing fixture fails
  instead of skipping the comparison; known differences that no longer apply fail; loose tolerances tightened or
  explained.
- Degenerate inputs (zero variances, constant data, one or two observations, groups, studies or clusters, separation,
  ties everywhere) compared with R for every area (`test/degenerate134*-*.test.ts`), and every option that no test had
  compared with R (`test/options134.test.ts`).

### Internal

- GitHub Actions: CI skips changes that no test reads and cancels superseded runs; the release reuses CI's result for
  the tagged commit; Pages builds only when the site changes, not after a failed release, without the test fixtures.
- The clean-room check of R experiments has no false positives on a script's own variables, refuses more ways to reach
  a function's code, and runs in seconds; `r-experiments.yml` checks only the scripts a push changes.
- `survreg`, `metaAnalysis`, `rmst2`, `sammon`, `ca` and `mjca` formatted like the rest of the code; unused code removed;
  identical internal helpers shared. No result changes.

### Documentation

- **A check of every document against 1.33.0.** The README's function table is split into the main entry point and
  the subpath areas (a row that a line break had cut in two is whole again; functions that were missing are added),
  with a Documentation section; the sizes of `dist/rstats.js` (461 KB gzipped, not 401) and of the area bundles are
  right in the README, the roadmap and `docs/performance.md` (whose table was 1.4.0's).
- The roadmap's table of what is done covers 1.29.0 to 1.33.0; `llms.txt` is ordered by subject and names the eight
  subpath areas and the functions of 1.28.0 to 1.33.0 (and `kenwardRoger` in `/emmeans` instead of "Kenward-Roger is
  not available"); the API reference's front page has sections for the areas of 1.28.0 to 1.33.0, ordered by subject,
  and the CDN URL of the current version.
- The analysis guide has a contents page, language links and links between its chapters; chapter 4 is "Survival
  analysis". Every document links to its translation.
- `docs/plotting.md` describes the plot data added after 1.21.0, and its CDN example no longer mixes `dist/rstats.js`
  with the area bundles.
- Doc comments: defaults as the code has them (`polr`'s `maxit` and `reltol`, `nlm`'s `fscale`, the multivariate t's
  `abseps`, `nlminb`'s controls without effect), the fits that emmeans' functions take, `rma`'s parameter names.
- Every public member has a doc comment (TypeDoc reports no warnings): fields that shared one comment have their own, and the
  fields of nested result objects are described. `free1wayConfint`'s `test` default is `"Wald"` for a fit penalised by
  Jeffreys's prior; the defaults of `line`'s `iter` and `alias`'s `complete` and `partial` are written down.
- Error messages no longer name a version or say "yet": `Grubbs type N is not supported (type 10 only)`, and `rq`, `gee`
  and `modelTables` messages that said "not supported yet" or "not yet implemented".
- Two table cells that GitHub split at a `|` inside code are escaped.

## 1.33.0 - 2026-12-02

### Added

- **Splines** (in `/smoothing`): `bs`, `ns`, `predictBasis`, `splineDesign`, `interpSpline`, `periodicSpline`,
  `polySpline`, `predictSpline`, `backSpline`, `splineKnots`, `splineOrder`.
- **ANOVA helpers** (in `/regression`): `proj`, `modelTables`, `seContrast` (also for aov fits with Error() strata, as
  R's aovlist methods), `replications`, `alias`, `dummyCoef`; and Tukey's resistant line `line`.
- **free1way** (in `/tests`): the semiparametric one-way layout of R 4.6 with blocks, censoring and weights, its four
  tests (`free1waySummary`) and intervals (`free1wayConfint`, also PI/AUC and OVL); `nbins` (R's quantile classes) and
  `MPL_Jeffreys` (the Jeffreys-penalised likelihood); `rfree1way` (R's draws after the same seed) and
  `powerFree1wayTest` (power, sample size or shift from the exact expected information, R's simulated value its limit).
- **ppr** with `pprPredict` (in `/smoothing`): projection pursuit regression of one response from Friedman's SMART
  with rStats.js's smoothers (supsmu, smoothing splines), agreeing with R's roughly (a few per cent on data without
  ties; R's own fit is sensitive to the data's order and ties).
- **medpolish** (in `/descriptive`).

### Documentation

- **The analysis guide's chapter 11**, English and Japanese (`docs/guide/11-splines-anova-free1way.md`): natural
  splines of R's `women` in a model and interpolating splines, the tables of `npk` (also with `Error(block)`),
  `free1way` as a Wilcoxon test with R's draws and its power, `medpolish` and Tukey's line, and `ppr` on a ridge
  surface, every number checked against R (`test/guide11.test.ts`).
- `interpSpline`'s description: beyond a scale of x of about 1e+-100 the polynomial pieces' coefficients leave the
  range of the doubles (the B-spline form does not); found by the edge-case checks of 1.33.0's functions.

## 1.32.0 - 2026-12-01

### Added

- **Fourier transform** (in `/timeseries`): `fft` of any length (mixed radix and Bluestein, about 1e-15 relative),
  `mvfft`, `nextn`, `convolve`.
- **Kernels and spectra**: `kernel` (Daniell, modified Daniell, Dirichlet, Fejer or coefficients), `kernelValue`,
  `kernelCoefficients`, `dfKernel`, `bandwidthKernel`, `kernapply`; `specTaper`, `specPgram` (several series with
  coherency and phase), `spectrum`, `cpgram` (the plotted numbers); `specAr` gains `order`, `method`, `frequency` and
  `ar` fits.
- **ARMA tools**: `armaAcf` (and the pacf), `armaToMa`, `acf2Ar`, `arimaSim` (R's random stream: the same values as
  R's after the same seed).
- **State-space models**: `makeArima`, `kalmanLike`, `kalmanRun`, `kalmanSmooth`, `kalmanForecast`, `structTS`
  (level, trend, BSM), `tsSmooth`, `tsdiag` (the numbers).
- `structTS` and `tsSmooth` fit the series in its own units: a series scaled by 1e+-100 or shifted by 1e8 gives the same
  variances (R fails or moves there).

### Fixed

- `nextn` near 1e9 (a memo overflowed), `specPgram` on about 1e5 values and more (a spread overflowed the call stack),
  `cpgram` for a series scaled by 1e300 (NaN), `convolve` with an empty x (a clear error): found by the edge-case checks
  of 1.32.0's functions before the release.

### Documentation

- **The analysis guide's chapter 10**, English and Japanese (`docs/guide/10-spectra-state-space.md`): spectra of R's
  `ldeaths`, the cumulative periodogram of `lh`, ARMA tools and `arimaSim`, and a local level model of the `Nile` with
  its smoothing and forecasts, every number checked against R (`test/guide10.test.ts`).

## 1.31.0 - 2026-12-01

### Added

- **Optimisers** (in `/numerics`): `nlm` (a quasi-Newton method with a line search, R's finite-difference rules and
  codes), `nlminb` (bounds; R's tolerances and PORT's kinds of ending), `constrOptim` (linear inequality constraints by an
  adaptive log barrier around `optim`), `polyroot`.
- **Likelihood** (in `/regression`): `mle` (stats4) with `mleSummary`, `mleProfile` (R's grid) and `mleConfint` (exact
  profile-likelihood roots, or R's interpolation); `getInitial` and the ten self-starting models on their own (`SSlogis`,
  `SSfpl`, `SSmicmen`, `SSasymp`, `SSasympOff`, `SSasympOrig`, `SSbiexp`, `SSfol`, `SSgompertz`, `SSweibull`) with their
  gradients.
- `nlminb`'s `scale` works as R's (the minimisation is over scale * x); before it was accepted without effect.

### Documentation

- **The analysis guide's chapter 9**, English and Japanese (`docs/guide/09-optimisation.md`): a gamma likelihood by
  `nlm` and `nlminb`, a quadratic programme by `constrOptim`, `mle` with its profile intervals, a self-starting model
  on R's `Puromycin`, and `polyroot` for an AR(2) process, every number checked against R (`test/guide09.test.ts`).

### Fixed

- `nls` without `start` (a self-starting model): its generic starting values took the response for the predictor and
  the predictor for the response (since 1.7.0; unseen while both had about the same range), and the starting log
  rates did not follow the unit of x: SSlogis failed as soon as x or y was scaled by 1e8. `getInitial` now gives the
  same fit for x and y in any unit (1e+-8 to 1e300 tested), and nls's Gauss-Newton steps scale the Jacobian's columns
  so that their squares stay in range.
- The self-starting models' gradients are finite at extreme inputs (SSlogis and SSfpl gave NaN where the exponential
  overflowed, SSmicmen Infinity at x = 1e308, SSweibull NaN at x = 1e300).

## 1.30.0 - 2026-12-01

### Added

- **A new entry `/smoothing`**: `loess` (local polynomial regression: R's interpolated surface over a k-d tree for one
  predictor, the direct surface for two to four, exact statistics, the symmetric family) with `predictLoess` (standard
  errors), `anovaLoess` and `loessSmooth` (`loess.smooth`); `smoothSpline` (`smooth.spline`: GCV, CV, a target df, spar
  or lambda; R's internal approximations reproduced so that spar, lambda and df mean what they mean in R) with
  `predictSmoothSpline` and `nknotsSmspl`; `runmed` and `smoothEnds`; `tukeySmooth` (R's `smooth`); `ksmooth`; `isoreg`;
  `supsmu` and `lowess` re-exported.
- `supsmu`: weights (`wt`) and periodic x (`periodic`); the unique x in the result, the fits of tied x averaged.

### Documentation

- **The analysis guide's chapter 8**, English and Japanese (`docs/guide/08-smoothing.md`): loess (predictions, anova,
  R's approximate and rStats.js's exact statistics), smoothing splines, running medians and Tukey's smoothers, ksmooth,
  supsmu and isoreg on R's `cars` and `Nile`, every number checked against R (`test/guide08.test.ts`).
- The differences from R: supsmu with tied x and the default span `"cv"` differs from R (D0909, found while writing
  the chapter; the cross-validated residuals of the smallest span, whose rule was not found).

### Fixed

- `supsmu`'s window is min(2k + 1, n) points as R's (one point fewer for an even n before: 3e-2 off at span 1, 0.34 at
  n = 4).

## 1.29.0 - 2026-12-01

### Added

- **Influence diagnostics of lm and glm** (in `/tests`): `lmInfluence` (R's `lm.influence`), `lmDfbeta`, `lmDfbetas`,
  `lmDffits`, `lmCovratio`, `lmInfluenceMeasures` (R's `influence.measures` with its flags) and the same for glm
  (`glmInfluence`, `glmDfbeta`, `glmDfbetas`, `glmDffits`, `glmCovratio`, `glmInfluenceMeasures`) with `glmRstudent`,
  by R 4.6's definitions for glm (the working residuals and weights; dispersion 1 for binomial and poisson).
- **Contingency tables** (in `/descriptive`): `xtabs` (counts or sums by a formula's variables, `addNA`, given levels),
  `ftable`, `addmargins`, `propTable` (R's `prop.table` / `proportions`) and `marginTable` (`margin.table` /
  `marginSums`), on tables `{ counts, dim, names, levels }` as loglm's.
- **Multivariate basics** (in `/multivariate`): `mahalanobis`, `covWt`, `cov2cor`, `princomp` with `princompPredict` and
  `princompSummary`, and `varimax` and `promax` on their own (`normalize`, `eps`, `m`).
- **Distributions** (in `/distributions`): `psmirnov` and `qsmirnov` (the two-sample Smirnov statistic, exact with ties
  or limiting), `pbirthday` and `qbirthday` (R's approximation for three or more coincident, found from R's output, or
  `exact: true`), `rsmirnov` and `rWishart` (R's draws after `setSeed`: rsmirnov's are random 2 x G tables as
  `r2dtable`, found from R's output).

### Changed

- `lmRstudent` is NaN for every row of a fit with one residual degree of freedom (R gives NaN or 0 as rounding falls).

### Documentation

- **The analysis guide's chapter 7**, English and Japanese (`docs/guide/07-influence-tables-components.md`): the
  influence measures of lm and glm, contingency tables (Simpson's paradox in `UCBAdmissions`), principal components
  with varimax and promax, Mahalanobis distances and weighted covariances, `psmirnov` with ties, the birthday problem
  and `rWishart`, every number checked against R (`test/guide07.test.ts`).
- **A database of the differences from R** (`differences/`): every item of docs/differences-from-r.md (English and
  Japanese) with an id, a class, the verdict on whether R is in error, the reports to R and the package authors and
  their state, and its review; the documents, a status page and a searchable viewer (`docs/differences/index.html`) are
  generated from it (`node scripts/differences.mjs`).
- **The demo's code is formatted and highlighted**: JavaScript by Prettier, R by the demo's own formatter
  (`demo/rformat.js`: line breaks only inside brackets and between statements, data vectors packed), both laid out
  for the width of their block and highlighted by highlight.js (loaded from jsDelivr when a code block is first shown;
  without them the code is shown as before).
- **The demo shows the busy cursor while the library loads** (until the status line says it is ready, or fails).
- **The demo's examples are computed in a Web Worker** (`demo/exampleWorker.js`): the page is ready in about a second instead of ten, the example cards say "computing" until their result arrives (the open tab's first), and the page stays responsive meanwhile; without a worker the page computes them itself, one per task (`?worker=0`).

## 1.28.0 - 2026-11-30

### Added

- **Conover's and Nemenyi's rank comparisons** (PMCMRplus, in `/tests`): after a Kruskal-Wallis test
  `kwAllPairsConoverTest`, `kwManyOneConoverTest` (single-step from the exact multivariate t, or p.adjust's methods)
  and `kwAllPairsNemenyiTest` (the studentized range, or the chi-squared form corrected for ties); after a Friedman test
  `frdAllPairsConoverTest`, `frdAllPairsNemenyiTest` and `frdManyOneNemenyiTest` (a blocks-by-groups matrix or long
  data with groups and blocks).
- **Williams's trend tests** of doses against a zero-dose control: `williamsTest` (isotonic means, Williams's critical
  values for α = 0.05 interpolated in df and corrected for n₀/nᵢ as PMCMRplus) and `shirleyWilliamsTest` (the rank
  version with Williams's re-ranking; the table's critical values or permutation p-values with R's random stream).
- **Scheffé's method**: `scheffeTest` (PMCMRplus, all pairs) and `scheffePostHoc` (DescTools's ScheffeTest: all pairs
  or given contrasts with simultaneous intervals).
- **Kendall's W** (irr's `kendall`): `kendallW`, with the correction for ties and its chi-squared test.
- **The rest of pROC**: partial AUCs in `ciAuc` and `rocTest` (bootstrap, the McClish correction), `rocTest`'s
  `"specificity"` and `"sensitivity"` methods, `varRoc` and `covRoc` (DeLong, bootstrap and Obuchowski's binormal
  variance, full and partial), `powerRocTest` (one curve, two curves from roc objects, two curves from binormal
  parameters, with partial areas); `ciAuc`'s bootstrap result has the `median` of the replicates (pROC's middle value).
  Obuchowski's variance includes the A-B covariance term of the delta method, which pROC's `var` leaves out (it is
  pROC's `cov` of the curve with itself; see docs/differences-from-r.md).
- **Plot data** (in `/plot`): `blandAltmanPlotData`, `qccPlotData`, `cusumPlotData` and `ewmaPlotData`.
- The analysis guide's chapter 6, post-hoc tests after rank tests, agreement and diagnostic accuracy (English and
  Japanese, checked against R by the tests).

## 1.27.0 - 2026-11-29

### Added

- **Mantel-Haenszel and Peto meta-analysis** (metafor's `rma.mh`, `rma.peto`, in `/tests`): `rmaMh` for odds ratios,
  risk ratios and risk differences of 2x2 tables and incidence rate ratios and differences of person-time data (the
  variances of Robins-Breslow-Greenland, Greenland-Robins and Sato-Greenland-Robins), the Cochran-Mantel-Haenszel test,
  Tarone's test and the Breslow-Day statistic, Cochran's Q, I², H² and the fit statistics; `rmaPeto`; the continuity
  corrections `add`, `to`, `drop00` with one or two values (the study estimates, then the method).
- **Generalized linear mixed models for meta-analysis** (`rma.glmm`): `rmaGlmm` with the models UM.FS, UM.RS (`cor`),
  CM.AL and CM.EL (the exact noncentral hypergeometric likelihood integrated over the random effect) for odds ratios,
  and incidence rate ratios, logit proportions (PLO) and log incidence rates (IRLN); EE and ML, `coding`, `nAGQ`,
  moderators, the Wald and likelihood-ratio tests of heterogeneity against the saturated model.
- **Multilevel and multivariate meta-analysis** (`rma.mv`): `rmaMv` with `~ 1 | id` and nested `~ 1 | a/b` terms and up
  to two `~ inner | outer` terms of the structures CS, HCS, UN, ID, DIAG, AR and HAR, a sampling covariance matrix V,
  ML and REML maximised to the optimum, fixed sigma2, tau2, rho, gamma2 and phi, moderators, test t with `dfs`
  residual or contain, btt; `profileRmaMv`, `confintRmaMv` (profile-likelihood intervals of the components),
  `predictRmaMv`, `robustRma` (cluster-robust tests for rma and rmaMv fits, CR1 and CR0) and `vcalc` (the V matrix of
  dependent estimates).
- `ranktest` (Begg and Mazumdar's rank correlation test), `emmprep` (rma, rmaMv and rmaGlmm fits with a formula of
  moderators for emmeans, in `/emmeans`), and escalc's measures PETO, IRR, IRD, PLO and IRLN.
- **Plot data** (in `/plot`): `labbePlotData` (L'Abbé plots), `baujatPlotData` (Baujat plots of rmaMh, rmaPeto and rma
  fits), and `forestPlotData` for rmaMh, rmaPeto, rmaMv and rmaGlmm fits (with metafor's weights).
- The analysis guide's chapter 5, meta-analysis (English and Japanese, checked against R by the tests).
- meta's functions take `levelHetstat` (meta's level.hetstat).

### Fixed

- **Breaking:** meta's intervals of the heterogeneity statistics (tau2, tau, H, I2: `metagen` and the functions built
  on it, `metapropGlmm`) use `levelHetstat` (0.95 by default) as R, not `level` (which sets only the study intervals).
- **Breaking:** `rma` with a formula in `mods` takes the intercept from the formula as metafor (`"~ x - 1"` has none;
  before, an intercept was added).

## 1.26.0 - 2026-11-29

### Added

- **Cox models with random effects** (coxme's `coxme`, in `/mixed`): random intercepts `(1 | g)`, correlated
  intercepts and slopes `(1 + x | g)`, slopes alone, nested `(1 | a/b)` and crossed terms, shrinkage terms `(x | 1)`,
  strata, case weights, Efron's and Breslow's ties and counting-process data; the integrated partial likelihood by the
  Laplace approximation, maximised over the variances (or at given ones, `vfixed`), with R's sparse approximation by
  default (`sparse: [50, 0.02]`, or `false` for the exact one); fixef, ranef, VarCorr, vcov, the integrated and
  penalized tests of the printout, `coxmePredict` (lp, risk) and `coxmeAnova` (likelihood-ratio tests of coxph and coxme
  fits, and the sequential table of one fit).
- **Frailty terms** in `coxph`'s formula: `frailty(g)`, `frailty.gamma`, `frailty.gaussian` with theta, df, method
  (gamma: em, aic, df, fixed; gaussian: reml, aic, df, fixed) and sparse; the gamma frailty's I-likelihood, the
  terms' degrees of freedom, `var2` and the frailty's Wald test (in the fit's `frailty`).
- **Time-transformed covariates**: `tt()` terms with the option `tt` (one function, or one per term), as R's split at
  every event time. **strata() in interactions**: `(age + ph.karno) * strata(sex)` gives the coefficients
  `age:strata(sex)sex=2` and stratifies.
- **Counting-process data** (in `/tests`): `survSplit` (the cuts, the episode, id, zero, `Surv(start, stop, event)`) and
  `tmerge` (tdc, cumtdc, event, cumevent, init, delay, na.rm, tdcstart, the names of the id and time columns) with
  `tmergeCounts` (R's tcount).
- **Plot data** (in `/plot`): `survTableData` (survminer's risk table, the events and censored by interval and in
  running totals, from summary.survfit's values) and `coxphForestData` (ggforest's hazard ratios with reference rows
  and counts).
- **emmeans for Cox fits**: coxph and coxme fits on the log hazard-ratio scale, hazard ratios with
  `type: "response"`.
- The analysis guide's chapter 4, survival continued (English and Japanese, checked against R by the tests).

### Changed

- emmeans labels the levels of a factor that read as numbers with the factor's name in contrasts (`ecog0 - ecog1`), as
  R, for every model (before only for numeric variables).

## 1.25.0 - 2026-11-29

### Added

- **Cumulative link models** (ordinal's `clm`, in `/regression`): `clm` with the links logit, probit, cloglog, loglog
  and cauchit, the threshold structures flexible, symmetric, symmetric2 and equidistant, nominal effects (partial
  proportional odds, `nominal: "~ x"`) and scale effects (`scale: "~ z"`, offsets in both), weights, offsets and
  `start`; `clmSummary`, `clmVcov`, `clmPredict` (types prob, class, cum.prob, linear.predictor with standard errors
  and intervals), `clmAnova` (Type I, II and III Wald tables with lmerTest's SAS definitions; likelihood-ratio tests of
  several clm or clmm fits), `clmConfint` (exact profile-likelihood limits and Wald), `clmNominalTest` and
  `clmScaleTest`. The fits are iterated to the optimum and are the same for covariates of 1e±300, weights of 1e±300
  and large common values.
- **Cumulative link mixed models** (ordinal's `clmm`, in `/mixed`): random intercepts and slopes, several crossed or
  nested terms, the Laplace approximation and adaptive or non-adaptive Gauss-Hermite quadrature (`nAGQ`, one scalar
  term); `varCorr`, `ranef` (with conditional variances), `clmmSummary`, `clmmVcov` (R's variance parameters),
  `clmmAnova`, and `clmmPredict` (the population or conditional probabilities; R has no predict for clmm).
- **emmeans for ordinal fits**: clm, clmm and polr fits in `refGrid`, `emmeans`, `contrast`, `pairs`, `emtrends`
  with `mode` (`"latent"` by default, `"linear.predictor"`, `"cum.prob"`, `"exc.prob"`, `"prob"`, `"mean.class"`,
  `"scale"`) and `rescale`, the pseudo-factors `cut` and the response as in R.
- **Plot data**: `ordinalProbData` in `/plot`, the probabilities of the categories along a covariate or over the
  levels of a factor (with confidence bands for clm).
- The analysis guide's chapter 3, ordinal responses (English and Japanese, checked against R by the tests).

### Changed

- polr fits keep their data for emmeans (as lm and glm fits do).

## 1.24.0 - 2026-11-29

### Added

- **Equivalence, non-inferiority and non-superiority tests** of estimated marginal means and contrasts (emmeans'
  `delta`): `emmSummary` and `emmTest` take `delta` (a threshold on the linear-predictor scale) with `side` 0
  (equivalence, the two one-sided tests: t = (|Q − θ₀| − δ)/SE, left-tailed), 1 (non-inferiority) or −1
  (non-superiority), with every adjustment (tukey, scheffe and dunnettx become sidak, as one-sided) and R's
  annotations. `side` also takes R's spellings "equivalence", "noninferiority", "nonsuperiority", "both", "+", "-"
  and 2. With `adjust: "mvt"` the equivalence tests use the correlation of the test statistics (R uses that of the
  estimates, which can give too small p values when the estimates have different signs; see the differences from R).
- **Nested factors** (emmeans' `nesting`): detected from the data (a factor whose every level occurs with a single
  level of another) and from the terms (`A + A:B`, `A / B`), with R's note, or given as `nesting: "B %in% A, C %in%
  (A*B)"`, a record, or `null` for none, in `refGrid`, `emmeans`, `emtrends` and `jointTests`. The reference grid holds
  the combinations in the nests; means average within the nests in stages (hierarchical means); the means of a nested
  factor carry its grouping factors; contrasts within the nests (`by` the grouping factor) use each nest's own Tukey
  family; joint tests test a nested factor within its nests ("route:drug").
- **`exclude` and `include`** of the contrast methods (pairwise, revpairwise, trt.vs.ctrl, trt.vs.ctrlk, dunnett,
  consec, mean_chg, eff, del.eff, identity) in `contrast` and `pairs`: positions or labels, `ref` among all the levels.
- The analysis guide's chapter 2 has a section 5 on equivalence tests, excluded levels and nested factors (English and
  Japanese, checked against R by the tests).

### Fixed

- The order of the annotations of one-sided tests on the response scale is R's ("P values are right-tailed" before
  "Tests are performed on the log scale").
- Outer weights of two or more averaged factors with lm weights of 1e±200 gave NaN (the product of the margins left
  the range); the frequencies are now scaled by powers of two (also for nuisance factors' proportional weights).
- Summaries whose degrees of freedom are all NaN use the asymptotic column names (`asymp.LCL`, `asymp.UCL`), as R.
- Estimated marginal means of a manova fit with a rank-deficient design (aliased columns, as with nested factors) were
  all NaN; the aliased columns are now handled as for lm.

## 1.23.0 - 2026-11-29

### Added

- **Estimated marginal means and contrasts** (R's emmeans), in the new entry point `@numero-uno-jpn/rstats/emmeans`,
  for lm, aov, glm, manova (multivariate responses, as R's mlm), lmer and glmer fits from a formula: `refGrid`
  (`ref_grid`: factors at their levels, covariates at their means or `covReduce`, `covKeep`, `at`, `nuisance`,
  offsets), `emmeans` (marginal means with `by` and the weights equal, proportional, outer, cells, flat or a vector),
  `contrast` (pairwise, revpairwise, trt.vs.ctrl, trt.vs.ctrlk, dunnett, consec, poly, eff, del.eff, mean_chg,
  identity, given coefficients; `interaction`, `simple`), `pairs`, `emtrends` (trends by R's difference quotient, with
  `maxDegree` and `var = "log(x)"`), `jointTests` (`joint_tests`), `regrid`, and the summaries `emmSummary`,
  `emmConfint` and `emmTest` (`infer`, `level`, `null`, `side`, `by`, `crossAdjust`, `type: "response"`, joint tests)
  with R's column names and annotations. Adjustments: tukey, scheffe, sidak, bonferroni, dunnettx, mvt, none, holm,
  hochberg, hommel, BH, BY and fdr. The response scale of glm and glmer links and of transformed responses (`log(y)`,
  `sqrt(y)`, `log(y + c)`, `log10`, `log2`, ...): probabilities, rates, odds ratios and ratios.
- **Kenward-Roger for lmer fits** (`kenwardRoger`, pbkrtest's `vcovAdj` and `get_Lb_ddf`): the adjusted covariance
  and the denominator df, emmeans' default for lmer fits, with Satterthwaite's (`lmerDf: "satterthwaite"`) and
  asymptotic df as alternatives; the joint tests' df as emmeans computes them.
- **The multivariate normal and t distributions** (mvtnorm): `pmvnorm`, `pmvt` (rectangle probabilities, singular
  correlations allowed) and `qmvnorm`, `qmvt` (equicoordinate quantiles), in `/distributions`; deterministic (a
  randomised lattice rule with fixed shifts).
- **Plot data** in `/plot`: `emmipData` (emmip's interaction plots) and `emmPlotData` (the means with their intervals).
- Documents: the second chapter of the analysis guide, [Models and estimated marginal means](docs/guide/02-models-and-means.md)
  (adjusted means and their contrasts, the response scale of a Poisson model, a mixed model), English and Japanese,
  its examples run by the tests; the table of R code and its rStats.js form continued with emmeans.

### Changed

- The fits of lm, glm and manova keep a reference to their data frame (and the rows used), so that emmeans can build
  the reference grid without the data being passed again.
- Fits pass between the copies of the library on one page: the information kept with an lm or glm fit (its formula,
  data and decomposition) is in maps shared through `globalThis`, so that an `lm` fit from `dist/rstats.js` can be
  given to `emmeans` from `dist/emmeans.js` (they are separate module sets).

### Departures from R

- `dunnettx` is the exact Dunnett distribution (R's is an approximation, up to about 4 % apart); `mvt` is
  deterministic (R's is Monte Carlo); standard errors stay correct for responses, covariates and weights of 1e±300,
  where R's overflow or underflow; a slope aliased by a large common part of a covariate is NaN (R: 0). See
  [docs/differences-from-r.md](docs/differences-from-r.md#design-choice-estimated-marginal-means).

## 1.22.0 - 2026-11-29

### Added

- **Model formulas take R's common calls** in every formula entry point (`lm`, `glm`, `aov`, `lmer`, `glmer`,
  `multinom`, `polr`, `rlm`, `rq`, `geeglm`, `tobit`, `betareg`, `manova`, `lda`, the formula tests such as `tTest`
  and `kruskalTest`, ...): `log()`, `log2()`, `log10()`, `log1p()`, `exp()`, `expm1()`, `sqrt()`, `abs()`, `I()` with
  arithmetic, comparisons and logical operators, `poly()` (orthogonal and raw, one or several variables), `scale()`,
  the splines `ns()` and `bs()`, `factor()` (with `levels`), `offset()` (lm, glm, glmer, survreg), transformed
  responses (`log(y) ~ x`, `y / 10 ~ x`) and the dot without the response's variables. Coefficient names are R's
  (`poly(x, 2)1`, `log(x + 1)`, `factor(cyl)6`). See [docs/formulas.md](docs/formulas.md).
- **Predictions on new data reuse what the calls learned** from the fitted data (R's safe prediction): `predict` for
  lm and `glmPredict` take a data frame for a fit from a formula, and so do the predictions of multinom, polr,
  betareg, rq, geeglm, lmer, glmer and survreg; a factor level not seen in the fit is R's error.
- **Formula interfaces for survival:** `coxph("Surv(time, status) ~ x + strata(g) + cluster(id)", data)` (also
  `Surv(start, stop, status)`), `survfit("Surv(time, status) ~ g", data)` with R's stratum names, `survreg` with one
  scale per stratum, `survfit(coxFit, { newdata })` and `survfitCoxph(coxFit, { newdata })`, and `coxZph` with one test
  per term named by the term.
- Documents: [Model formulas](docs/formulas.md) (the formula language and a table of R code and its rStats.js form)
  and the first chapter of the analysis guide, [Comparing groups](docs/guide/01-comparing-groups.md), from the t-test
  to the analysis of variance and the adjustment for a covariate, in English and Japanese, their examples run by the
  tests against R.

### Changed

- A formula with an unknown function is still an error, now `invalid formula: the function foo() is not supported in
  a formula`; `Error()` outside aov is `invalid formula: Error() terms are only allowed in aov`.
- `lda` takes a response that is a call (`factor(g) ~ ...`).
- The functions that read formulas carry the formula language: about 7 KB more after gzip (`tTest` 38.2 KB,
  `glm` with `glmSummary` 48.3 KB, `lmer` 26.8 KB; everything in `dist/rstats.js` 398 KB).

## 1.21.0 - 2026-11-28

### Added

- **Plot data** in the new entry `/plot` (`dist/plot.js`): functions that return the values R's plots draw, as arrays
  of rows ready for any JavaScript plotting library (rStats.js still has no dependencies and draws nothing):
  `survPlotData` (Kaplan-Meier steps from time 0, censoring marks, confidence bands, risk table; `fun` event, cumhaz,
  cloglog), `cumincPlotData`, `rocPlotData`, `forestPlotData` (meta's results and intercept-only `rma`),
  `funnelPlotData` (with contour-enhanced regions), `netgraphData`, `qqPlotData`, `densityPlotData`, `boxplotData`,
  `ecdfPlotData`, `histPlotData`, `lmDiagnosticsData` (plot.lm's four panels with their lowess smooths and Cook's
  distance contours), `coefPlotData`, `predictionBandData`, `acfPlotData`, `forecastPlotData`, `dendrogramData`,
  `biplotData`. Each returns `{ layers, meta }`; `fromRows` turns a layer into columns (for Plotly).
- **The statistics behind the plots** in `/descriptive`: `density` (the same binned FFT approximation as R, seven
  kernels, weights), `bwNrd0`, `bwNrd`, `ppoints`, `qqnorm`, `qqline`, `boxplotStats`, `lowess`; in `/tests`:
  `lmHatvalues`, `lmRstandard`, `lmRstudent`, `lmCooksDistance`.

### Fixed

- meta's `level` sets only the study intervals: `metagen` (and the functions built on it), the Mantel-Haenszel and
  Peto estimates of `metabin` and `metainc`, `metapropGlmm` and `netmeta` took it as the default of `levelMa` and
  `levelPredict`, so that `level: 0.9` gave 90% pooled and prediction intervals where meta and netmeta keep 95%. Both
  now default to 0.95; `netmeta` gains `levelMa`.

### Changed

- meta's REML (and ML) tau2 iterates to the maximum: `metagen` and every function built on it (and `metaSubgroup`'s
  common tau2) stopped, as metafor, when tau2 changed by less than 1e-5 in absolute terms, which is short of the
  maximum (3e-5 relative for three studies) and depends on the scale of the data. The random-effects estimates now
  differ from R's defaults by that much and are the same at any scale; they equal R's with
  `control = list(threshold = 1e-14)`. `rma` keeps metafor's default stopping (its `control` sets it).

## 1.20.0 - 2026-11-28

### Added

- **Time series** in `/timeseries` (after stats, forecast and tseries; values only, no plots): `arima`, `predictArima`,
  `arima0`, `forecastArima` (forecast's `Arima`, with drift and Box-Cox), `forecastFromArima`, `autoArima`, `ets`,
  `forecastEts`, `holtWinters`, `predictHoltWinters`, `stl`, `mstl`, `stlm`, `forecastStlm`, `forecast` (a dispatcher),
  `decompose`, `tsFilter` (stats' `filter`), `diffinv`, `ar`, `predictAr`, `boxTest`, `supsmu`; the simple methods `meanf`,
  `rwf`, `naive`, `snaive`, `ses`, `holt`, `hw`, `thetaf`, `croston`, `stlf`, `tslm`; `boxCox`, `invBoxCox`,
  `boxCoxLambda`, `ndiffs`, `nsdiffs`, `ocsbTest`, `ocsbCritical`, `kpssStatistic`, `kpssPValue`, `minRootModulus`,
  `accuracy`, `ma`, `fourier`, `seasonaldummy`, `monthdays`, `easter`, `easterSunday`, `bizdays`, `dmTest`, `cvLm`,
  `checkresiduals`, `tsCV`, `arimaorder`, `specAr`, `findfrequency`, `naInterp`, `tsoutliers`, `tsclean`, `seasadj`,
  `seasonalComponent`, `trendcycle`, `remainder`; tseries' `adfTest`, `kpssTest`, `ppTest`, `poTest`, `jarqueBeraTest`,
  `runsTest`, `terasvirtaTest`, `whiteTest`. Fits and tests are exact from 1e-300 to 2^1000 times a series, short and
  degenerate series and missing values are handled as R handles them, and infinite values are errors
  ([the differences](docs/differences-from-r.md#design-choice-time-series)).
- **Meta-analysis** in `/tests` (after meta): `metagen`, `metabin`, `metacont`, `metainc`, `metacor`, `metamean`,
  `metarate`, `metaprop`, `metapropGlmm`, `metaSubgroup`, `metabias`, `metareg`, `metainf`, `metacum`, `baujat`,
  `trimfill`, `heterogeneityIntervals`, `genqInterval`, `pWeightedChisq`; **network meta-analysis** (after netmeta):
  `netmeta`, `netrank`, `netsplit`, `netleague`, `decompDesign`, `netmeasures`, `netconnection`, `pairwise`, `netcomb`,
  `discomb`, `netposet`.

### Fixed

- `rma` with `method: "PM"` or `"EB"` returned NaN when Q(0) <= k - p; it now gives tau2 = 0, as metafor.
- `confintRma`'s Q-profile (and profile-likelihood) bounds for tau2 were off away from unit scale (from 2e-6 at study
  variances 1e-8 to wrong values at 1e±150); they are now exact at any scale.
- `rma` is faster with many studies (k = 1000: 0.15 s instead of 22 s), with the same results.
- `arima`'s likelihood is faster (the stationary covariance of the ARMA in closed form): seasonal `autoArima` searches
  take about half the time.
- `rma` and `metareg` with moderators of very different scales (1e±150 and beyond) or with a large common value
  (x + 1e8) reported the model matrix as not of full rank; they now fit, with the same coefficients. Effects beyond
  1e±60 are fitted on a standardised scale (they were off or failed, also through `metabias` and `trimfill`).
- `acf` and `ccf` of a series with a large common value (x + 1e8) are exact (R's lose about 1e-9 to the mean).
- `glmer` with a binomial response of rare events (proportions about 1e-5 with prior weights 1e5 and beyond) failed
  ("the minimisation of the deviance did not converge"; R fits): the binomial deviance lost digits there. `glm`'s
  binomial deviance is more accurate there too.

## 1.19.0 - 2026-11-26

### Added

- **Time-dependent ROC** in `/tests` (after the timeROC and survivalROC packages, values only, no plots): `timeROC`
  (cumulative/dynamic AUC, TP and FP at several times; inverse probability of censoring weights from the Kaplan-Meier
  of the censoring, a Cox model or Aalen's additive model with other markers; competing risks with definitions (i) and
  (ii); the iid representation and standard errors), `timeROCConfint` (pointwise intervals and the simultaneous band by
  the multiplier bootstrap), `timeROCCompare` (two markers on the same subjects, with p-values adjusted for the several
  times), `seSpPPVNPV` (time-dependent sensitivity, specificity and predictive values of a cutpoint, with standard
  errors), `timeROCAucCurve` (the values of `plotAUCcurve`), `timeROCAucDiff` (the difference of two AUCs with its
  interval; not in R) and `survivalROC` (Heagerty, Lumley and Pepe's Kaplan-Meier estimator; the nearest-neighbour
  estimator is not offered).

## 1.18.0 - 2026-11-26

### Added

- **Control charts** in `/descriptive` (after the qcc package, values only, no plots): `qcc` (xbar, R, S, xbar.one, p, np,
  c, u and g charts; sigma by UWAVE-R, MVLUE-R, UWAVE-SD, MVLUE-SD, RMSDF, moving ranges or SD; nsigmas or probability
  limits; newdata; violations of the limits and of runs), `shewhartRules`, `cusum`, `ewma`, `ewmaSmooth`, `ocCurves`,
  `processCapability` (Cp, Cp_l, Cp_u, Cp_k, Cpm with confidence limits), `mqcc` (Hotelling's T2 for subgroups and for
  individual observations, phase I and prediction limits), `qccOverdispersionTest`, `paretoChart` (the table) and
  `qccGroups`; and `medianChart`, the median (Me-R) chart with the JIS factors (not in R).
- **Paired comparisons** in `/regression`: `btm` (after `BradleyTerry2::BTm`: abilities with a reference player,
  contest-level variables such as home advantage, logit, probit and cauchit links, and player covariates with random
  player effects fitted by PQL to the REML fixed point), `btAbilities`, `countsToBinomial`, and quasi variances
  `qvcalc` and `worstErrors` (after the qvcalc package).

### Fixed

- `tobit` and `survreg` with a covariate that has a large common value (x + 1e6 and beyond) gave NaN coefficients; they
  now give R's fit. Their standard errors, and `tobitSummary`'s Wald test, stay exact for covariates near 1e±300.
- `betaregConfint` and `betaregSummary`: standard errors exact for covariates near 1e±300 (they were off or Infinity).
- `johnsonNeyman`: bounds exact for an outcome near 1e±150 (they were Infinity or 31% off).
- `sobelTest`: the standard error by `hypot`; `sobelTest`, `mediationMonteCarlo` and `moderatedMediation` stop with an
  error, as `mediate` does, where the coefficient variances leave the double range (about 1e±150 and beyond), instead
  of giving Infinity, 0 or a wrong interval.

## 1.17.0 - 2026-11-25

### Added

- **Tobit regression**: `tobit` and `tobitSummary` (after `AER::tobit`): a formula entry point to `survreg` for a response censored at a left and/or right limit, with any survreg distribution; the Wald test of the regression and the null model's log-likelihood (McFadden's R², the likelihood-ratio test).
- **Beta regression**: `betareg`, `betaregSummary`, `betaregConfint`, `betaregPredict` and `betaregResiduals` (after `betareg::betareg`): constant precision (`y ~ x`) or a precision model (`y ~ x | z`), mean links logit, probit, cloglog, cauchit, log and loglog, precision links identity, log and sqrt, maximum likelihood, bias-corrected and bias-reduced estimates (Kosmidis and Firth 2010), predictions of the means, precisions, variances, densities, distribution functions and quantiles, and the seven types of residuals ([the differences](docs/differences-from-r.md#design-choice-regression)).
- `survreg` takes the t distribution's degrees of freedom also as `parms` (R's name), besides `df`; so does `tobit`.
- **Log-linear models**: `loglin` (after `stats::loglin`: iterative proportional fitting with R's iterations), `loglm` (after `MASS::loglm`: a formula on a table or on a data frame of frequencies), `loglmResiduals` and `loglmAnova`.

## 1.16.0 - 2026-11-25

### Added

- **Causal mediation analysis**: `mediate` (after `mediation::mediate`) for `lm` and binomial (logit, probit) `glm` mediator and outcome models: the average causal mediation effects, direct effects, total effect and proportions mediated with their averages, by the quasi-Bayesian approximation or the nonparametric bootstrap (percentile and BCa intervals), with `treatValue` / `controlValue`, `covariates` and HC3 covariances. The same draws, estimates, intervals and p-values as R under the same seed ([the differences](docs/differences-from-r.md#design-choice-causal-inference)).
- **Moderation**: `simSlopes` and `johnsonNeyman` (after `interactions::sim_slopes` and `johnson_neyman`): simple slopes at the moderator's mean ± SD or given values, with HC3, and the Johnson-Neyman interval.
- **ReactiveStat's procedures**: `sobelTest`, `mediationMonteCarlo` (the Monte Carlo method on the coefficients) and `moderatedMediation` (effects at a low and a high moderator value and the index of moderated mediation).
- **`mvrnorm`** (after `MASS::mvrnorm`) in the random numbers: R's values in 1 and 2 dimensions, R's distribution in more.

### Changed

- The options a formula fit of `lm` or `glm` remembers (for `step`, `drop1`, `add1` and `mediate`) are kept on the result under a registered symbol, so a fit made with one CDN bundle (`dist/rstats.js`) is accepted by another (`dist/causal.js`).

## 1.15.0 - 2026-11-25

### Added

- **Stepwise model selection** for `lm` and `glm` fits: `step` and `stepAIC` (after `stats::step` and `MASS::stepAIC`: backward, forward and both directions with a lower and an upper scope, AIC or BIC through `k`, Mallows' Cp through `scale`; the selected fit, the path and every table examined), `drop1` and `add1` (with F and likelihood-ratio tests) and `extractAIC`. The search follows R, including its handling of missing values and its approximate AIC for Gamma glms ([the differences](docs/differences-from-r.md#design-choice-model-selection)).
- **`glm` with a formula and a data frame**: `glm(formula, data, { family, weights, offset, contrasts, levels })`, the formula language of `lm` (the binomial response also as `cbind(successes, failures)`); the result is the matrix form's with the formula's terms, and every glm method applies to it.

## 1.14.0 - 2026-11-24

### Added

- **Multinomial logistic regression** in `/regression`: `multinom` (after `nnet::multinom`: baseline-category logits, case weights, decay), `multinomSummary` (Wald tests, odds ratios, McFadden's, Cox-Snell's and Nagelkerke's pseudo R²), `multinomConfint`, `multinomPredict` (probabilities and classes, R's tie-breaking), `multinomAnova` (likelihood-ratio tests of nested models) and `multinomVcov`. The coefficients are the exact maximum; R's BFGS stops about 1e-5 from it ([the differences](docs/differences-from-r.md#design-choice-regression)).

## 1.13.0 - 2026-11-24

### Added

- **Inverse probability of treatment weighting** in `/causal`: balancing weights (`weightit`, after `WeightIt::weightit`: methods glm, cbps, ipt and ebal; ATE, ATT, ATC and ATO; stabilized), trimming (`trimWeights`, after `WeightIt::trim`) and the weight summary (`weightSummary`, Kish's effective sample size by group).
- `balTab` takes a weightit result (the `prop.score` row, factor levels, the ATO denominator).
- **Weighted analyses**: `svyglm` (after `survey::svyglm` for `svydesign(ids = ~1, weights)`: design-based standard errors and t tests) and `survfitCoxph` (adjusted survival curves of a weighted Cox fit, after `survfit(coxph, newdata)`).

### Changed

- `survfit` takes non-integer case weights (inverse probability weights), with the robust variance by default as R; not with `stype: 2` and the robust variance.

## 1.12.0 - 2026-11-24

### Added

- **Causal inference** in the separate `/causal` area: propensity score matching (`match`, after `Matching::Match` with `ties = FALSE` and `replace = FALSE`: ATT, ATE and ATC, 1:M, caliper), matching weights (`matchWeights`), covariate balance before and after (`balTab`, after `cobalt::bal.tab`) and tableone's standardized mean difference (`tableOneSmd`).
- **Conditional logistic regression** (`clogit`, after `survival::clogit`): the exact conditional likelihood and the approximate (Breslow) one.
- Ties among three or more matching candidates are broken by rStats.js's own rule; without ties, and with two tied candidates, the pairs and the random numbers are R's ([the differences](docs/differences-from-r.md#design-choice-causal-inference)).

## 1.11.0 - 2026-11-24

### Added

- **Time series** in the separate `/timeseries` area: autocorrelation, partial autocorrelation and cross-correlation (`acf`, `pacf`, `ccf`).
- **Multivariate analysis** in `/multivariate`: correspondence analysis (`ca`, `caSummary`, `caCoord`), multiple correspondence analysis (`mjca`) and non-metric multidimensional scaling (`sammon`, `isoMDS`).
- Numerical safeguards and independent checks for extreme scales, large offsets, long series, close points and large multivariate inputs.
- `isoMDS` follows R's BFGS path from the identity in the original coordinate scale; PACF uses the ordinary double-precision Durbin–Levinson recursion.

## 1.10.0 - 2026-11-23

### Added

- **Cluster analysis and classical multidimensional scaling** in the separate `/multivariate` area:
  `dist`, `asDist`, `hclust`, `cutree`, `kmeans` and `cmdscale`. The non-metric `isoMDS` method is not part of this release.
- Stable extreme-scale distance, k-means and classical MDS calculations, including scaled Canberra ratios for finite inputs whose direct numerator or denominator would overflow.

## 1.9.0 - 2026-11-22

### Added

- **Small tests** in `/tests`: Tamhane's T2 and T2' all-pairs comparisons (`tamhaneT2Test`), Page's ordered
  aligned rank-sum test (`pageTest`) and Grubbs' test for one outlier with its distribution (`grubbsTest`,
  `pgrubbs`, `qgrubbs`). Grubbs' types 11 and 20 are not included in 1.9.0 (R's p values for them are
  approximations that cannot be reproduced from its outputs).
- **Multivariate analysis** in the separate `/multivariate` area: sequential MANOVA with the four tests (`manova`,
  `manovaSummary`), linear discriminant analysis by the moment method with plug-in prediction and leave-one-out CV
  (`lda`, `ldaPredict`) and canonical correlation (`cancor`). The area remains outside the root entry point and
  `dist/rstats.js`.
- The deliberate differences from R (Welch's df without overflow, an error on a missing cell in Page's test,
  Grubbs' p for constant data and small p without cancellation, the signs of the LDA and canonical coefficients)
  are documented in [the differences page](docs/differences-from-r.md#design-choice-hypothesis-tests).
- Checked against R 4.6.2 with PMCMRplus 1.9.12, outliers 0.15 and MASS 7.3.66, comparing every returned element,
  label and warning, and against independent computations (scales of 2^+-500, offsets of 1e8 and 1e12, subnormal
  tails, 100,000 rows, NaN and Infinity, degenerate designs). The bundle of everything except `/mixed`,
  `/regression` and `/multivariate` is 324 KB gzipped; `/multivariate` is 50 KB.

## 1.8.0 - 2026-11-22

### Added

- **Regression models** in the separate `/regression` area: quantile regression (`rq`, `rqSummary`, `rqPredict`,
  `rqPredictInterval`, `rqAnova`); generalized estimating equations (`geeglm`, `geeSummary`, `geeVcov`,
  `geePredict`, `geeAnova`, `geeQIC`); and penalized regression (`glmnet`, `glmnetCoef`, `glmnetPredict`,
  `cvGlmnet`). The area remains outside the root entry point and `dist/rstats.js`.
- **Inference scope:** rq summaries support `se: "rank"` and `"nid"`; GEE supports the sandwich `std.err: "san.se"`.
  rq's `iid`, `ker`, `boot` and rank `iid: false`, and GEE's `jack`, `j1s`, `fij` are not included in 1.8.0.
- **Cross-validation:** `cvGlmnet` requires explicit fixed folds (`foldid`) and supports grouped and ungrouped summaries.
  See [the documented differences from R](docs/differences-from-r.md#design-choice-regression).
- Checked against R 4.6.2 with quantreg 6.1, geepack 1.3.13 and glmnet 5.1, comparing every returned element with
  R's strict refits (R's defaults stop early: up to 2.3 away on the iris multinomial path), and against independent
  computations (closed forms for orthogonal designs, scale equivariance at 1e+-100, 100,000 rows, NaN and Infinity,
  zero and rescaled weights, degenerate designs). The bundle of everything except `/mixed` and `/regression` is still
  322 KB gzipped; `/regression` is 123 KB.

## 1.7.0 - 2026-11-20

### Added

- **Regression models** in the separate `/regression` area (`dist/regression.js`): ordinal logistic regression
  (`polr`, `polrSummary`, `polrVcov`, `polrPredict`, `polrConfint`, `polrAnova`); robust regression
  (`rlm`, `rlmSummary`, `rlmVcov`, `psiHuber`, `psiHampel`, `psiBisquare`); and nonlinear least squares
  (`nls`, `nlsSummary`, `nlsVcov`, `nlsPredict`, `nlsConfint`, `nlsAnova`), including ten self-starting
  models. The area is not part of the root entry point or `dist/rstats.js`.
  See [the documented differences from R](docs/differences-from-r.md#design-choice-regression).
  Checked against R and MASS, the NIST StRD nonlinear regression problems (every problem R's `nls` solves, to at
  least 8.6 certified digits) and independent computations (exact profile limits, scale equivariance, extreme
  linear predictors, NaN and Infinity, rank deficiency). The bundle of everything except `/mixed` and
  `/regression` is still 322 KB gzipped; `/regression` is 84 KB.

## 1.6.0 - 2026-11-19

Mixed models continued (item 1 of the roadmap after 1.5.0): lme4's `confint` and `simulate` for `lmer` and `glmer`
fits, checked against lme4 2.0-6 and audited at extreme inputs (changes of scale to 1e±100, cancellation, boundary
fits, near separation, extreme confidence levels, large `nsim`). The bundle of everything except `/mixed` is still
322 KB gzipped; `/mixed` is 102 KB (it was 92 KB).

### Added

- **Mixed-model confidence intervals:** `confintLmer` and `confintGlmer` (lme4's `confint`), by profile likelihood
  (the default) or Wald, with `level`, `parm` and `signames`; the profile intervals of `glmer` are for `nAGQ = 1`
  fits. Unlike R, the profile intervals of a `glmer` with a dispersion (Gamma, inverse Gaussian) are given, with the
  dispersion as a nuisance parameter (R refuses them); the `.sigma` row itself is NaN. The endpoints are roots of
  the profile, not interpolated, and stay right at scales where R's profile fails.
- **Mixed-model simulation:** `simulateLmer` and `simulateGlmer` (lme4's `simulate`) with `nsim`, `seed`, `useU` and
  `reForm`, drawing R's random numbers in R's order (gaussian, binomial including `cbind` and weighted proportions,
  poisson, Gamma). With a partial `reForm` the unselected terms use their own covariance factors; lme4 2.0-6 uses the
  preceding term's (a known difference, docs/differences-from-r.md).

## 1.5.0 - 2026-11-17

Sample size and power for trial designs and meta-analysis (items 1 and 2 of the roadmap after 1.4.0), each checked
against R's packages and audited at extreme inputs (cancellation, overflow and underflow, far tails, changes of
scale), and the variance of Gray's test at tied failure times. The bundle of everything except `/mixed` is 322 KB
gzipped (it was 313 KB).

### Added

- **Sample size and power for trial designs:** equivalence, equality, non-inferiority and
  superiority for two proportions or two means (`epiSsequb`, `epiSsequc`, `epiSsninfb`, `epiSsninfc`, `epiSssupb`,
  `epiSssupc`, after epiR), the exact power of McNemar's test (`powerPaired2x2`, after exact2x2), survival with
  Freedman's method (`ssizeCT`, `powerCT`) and Schoenfeld's and Latouche's (`ssizeEpi`, `powerEpi`, `numDEpi`, after
  powerSurvEpi's `.default` methods), and Simon's two-stage Phase II designs (`ph2simon`, after clinfun). Where epiR
  or exact2x2 is wrong (negative equivalence power, an allocation ratio left out, internal errors, inexact exact
  power), rStats.js uses the correct value: see docs/differences-from-r.md.
- **Meta-analysis** (after metafor): effect sizes (`escalc`: `RR`, `OR`, `RD`, `MD`, `SMD`, `ZCOR`,
  with the zero-cell options), equal-, fixed- and random-effects models with eleven estimators of the
  between-study variance, meta-regression with a moderator matrix or a formula, and z, t and Knapp-Hartung inference
  (`rma`), Q-profile and profile-likelihood intervals of the heterogeneity (`confintRma`), predictions and prediction
  intervals (`predictRma`), and Egger's regression test (`regtest`). The empirical Bayes and Paule-Mandel estimates
  and the interval limits are solved to near double precision, where metafor stops its iterations earlier; the
  standard error of their between-study variance differs from metafor's by about 2% (docs/differences-from-r.md).

### Fixed

- **Gray's test at tied failure times** (`cuminc`): the variance now matches cmprsk where failures are tied. Two
  finite-sample corrections are applied, one for tied failures of the cause tested (across the groups) and one for
  tied failures of a competing cause (within each group); 1.4.0 used an approximation that was exact only when the
  groups' Kaplan-Meier estimates before the tie were equal, and the statistic could differ from R by 1 to 50%. The
  formula was determined from cmprsk's output (oracle/competing-behaviour.md, section 1.6).

### Changed

- A zero Gray score with a singular covariance gives a NaN statistic and p-value, as every singular covariance does
  (it gave 0 and 1).
- `cuminc` builds its rows in linear time (it was quadratic in the number of observations).

## 1.4.0 - 2026-11-16

Survival analysis continued (item 1 of the roadmap): Nelson-Aalen and Fleming-Harrington cumulative hazards, case
weights, robust standard errors and restricted means in `survfit`, counting-process data in `survfit` and `coxph`, the
proportional-hazards test, restricted mean survival time, competing risks with Fine-Gray regression, and parametric
accelerated-failure-time regression, checked against survival 3.8-12, survRM2 1.0.4 and cmprsk 2.2.12 (R 4.6.2).

As for 1.3.0, each new function was checked for overflow, underflow and cancellation after it matched its fixtures:
`survreg` scales the design-matrix columns, so its estimates and Wald tests do not depend on a predictor's units
(R drops the column of a predictor in very large units); `survfit`'s restricted means and their variance and `rmst2`'s
integrals scale the times by a power of two; `crr`'s information matrix uses centred covariates and `predictCrr`
computes `1 - exp(-x)` without cancellation. Where R differs, docs/differences-from-r.md says so; R's `coxph` Wald
tests silently drop a covariate in large units (reported as therneau/survival#353).

### Added

- **`survfit` continued** (survival's `survfit()`): options `weights` (non-negative integer case weights), `ctype`
  (1: Nelson-Aalen, 2: Fleming-Harrington), `stype` (1: Kaplan-Meier, 2: exp of the cumulative hazard), `robust`
  (infinitesimal-jackknife standard errors), `rmean` (restricted means with their standard errors, `"common"`,
  `"individual"` or a time) and the confidence transformations `logit`, `arcsin` and `none` besides `log`, `plain`
  and `log-log`; the per-row `cumhaz` and `stdChaz` and the per-stratum table (R's `summary(fit)$table`).
- **Counting-process data** (`Surv(start, stop, event)`): options `start` and `id` of `survfit` and `coxph`, with the
  risk sets `start < t <= stop`, R's merging of nearly equal start and stop times (`control.timefix`, default
  `true`), and for `coxph` the robust variance over subjects (`id`) and `nId`. With `id`, a row that ends where the
  same subject's next row starts is not a censoring.
- **`coxZph(fit, options)`**, survival's `cox.zph()`: the score tests of proportional hazards of Grambsch and Therneau
  with the `km` (default), `rank`, `identity` and `log` transforms or a function, per term and global, and the scaled
  Schoenfeld residuals; computed from the data kept in the `coxph` result, without refitting.
- **`rmst2(time, status, arm, { tau, covariates, covariateNames, confLevel })`**, survRM2's `rmst2()`: the restricted
  mean survival time and restricted mean time lost of each arm with their differences and ratios, and with covariates
  the adjusted contrasts of Tian, Zhao and Wei; p-values as `2 * pnorm(-|z|)`.
- **Competing risks** (cmprsk): `cuminc(time, status, { group, strata, rho, cencode })` and `timepoints(fit, times)`,
  the cumulative-incidence curves with their variance and Gray's tests; `crr(time, status, cov1, { cov2, tf, failcode,
  cencode, ... })`, Fine-Gray regression with time-varying covariates and the sandwich variance, and `predictCrr`.
  Gray's variance at times with tied failures of the same cause in several groups is an approximation (see
  docs/differences-from-r.md).
- **`survreg(time, event, x, options)`**, survival's `survreg()`: the weibull, exponential, gaussian, logistic,
  lognormal, loglogistic, rayleigh, t and extreme distributions, right, left and interval censoring, strata, weights,
  offset, `init` and a fixed `scale`; `survregPredict` (`lp`, `link`, `response`, `quantile` and `uquantile`, with
  standard errors) and `survregResiduals` (`response`, `deviance`, `dfbeta`, `dfbetas`, `working`, `ldcase`,
  `ldresp`, `ldshape` and `matrix`).
- Demo examples for the new functions; the API reference in Japanese for them.

### Changed

- `SurvfitConfType` has the values `logit`, `arcsin` and `none` besides `log`, `plain` and `log-log`.

## 1.3.0 - 2026-11-09

Robust standard errors and diagnostic accuracy and measurement agreement (items 1 and 2 of the roadmap): sandwich's
heteroskedasticity-consistent and clustered covariances of lm and glm fits with lmtest's tests and intervals, the
robust variance of coxph, ROC curves with DeLong's and the bootstrap intervals and tests, the diagnostic 2 × 2
measures, Bland-Altman analysis, Deming and Passing-Bablok regression, the six Shrout-Fleiss intraclass correlations
and TOSTER's equivalence tests, checked against sandwich, lmtest, survival, pROC, epiR, BlandAltmanLeh, mcr, psych and
TOSTER (R 4.6.2); where these packages lose digits or overflow, the true values.

### Added

- **Robust covariances** of `lm` (matrix and formula) and `glm` fits: `vcovHC(fit, { type, omega, sandwich })`,
  sandwich's `vcovHC()`, with the types `const`, `HC0` (`HC`), `HC1`, `HC2`, `HC3` (default), `HC4`, `HC4m` and
  `HC5` and omega as an array or a function `(res, hat, df) => omega`; `vcovCL(fit, { cluster, type, cadjust,
  multi0, fix, sandwich })`, sandwich's `vcovCL()`, one-way and multi-way, with `HC0` and `HC1` (the default for an
  lm; `HC0` for a glm) and `HC2`/`HC3` in the symmetric form of Bell and McCaffrey (for HC3 the leave-one-cluster-out
  jackknife). Both return `{ vcov, names, warnings }`. Rows of prior weight 0 are left out, `const` is the
  model-based covariance, cluster intersections are tuples of labels, and a hat value of 1 (HC2 to HC5), a singular
  cluster block or a single cluster is an error (docs/differences-from-r.md).
- **Tests and intervals with a given covariance**: `coeftest(fit, { vcov, df })` and `coefci(fit, { parm, level,
  vcov, df })`, lmtest's `coeftest()` and `coefci()`: t tests on the residual degrees of freedom of an lm, z tests
  for a glm of every family; `vcov` is a matrix, the result of `vcovHC`/`vcovCL` or a function of the fit.
- `LmResult` has the model matrix `x`, the `weights` and the 0-based input `rows` used (as `LmFormulaResult` had),
  and `GlmModel` the `rows` used.
- **Robust variance of `coxph`** (survival's `coxph(robust, cluster)`; Lin and Wei 1989): options `robust` (default
  as R: on with a `cluster` or a case weight that is not an integer) and `cluster` (rows with a missing label are
  dropped). The result has `usedRobust` always and, with the robust variance, `naiveVar`, `robustSe`, `rscore` and
  `robscore`; `var` is then the robust variance and `z`, `p`, `lower`, `upper`, `wald` and `waldtest` use it, while
  `se` stays the model-based standard error (R's `se(coef)`). Efron and Breslow ties, case weights and strata, R's
  warning for a cluster with `robust: false`; a single cluster is an error (docs/differences-from-r.md). Non-integer
  case weights no longer throw. Checked against survival 3.8-12 (R 4.6.2). The score residuals shift each risk set by
  its own largest linear predictor (finite where the linear predictors span more than exp's range), and the robust
  variance and `rscore` do not depend on the scale of the weights.
- **ROC curves** (pROC 1.19.1): `roc(response, predictor, { levels, direction, naRm })`, `roc(formula, data)` and
  `roc({ controls, cases })`, pROC's `roc()`, with pROC's thresholds, stored order and "auto" direction (the median
  rule), and the AUC from the counts; `auc(curve, { partialAuc, focus, correct })`, the partial AUC with McClish's
  correction; `ciAuc(curve, { confLevel, method, bootN, bootStratified })`, `ci.auc()`, DeLong's interval and variance
  or the bootstrap on R's random stream; `rocTest(roc1, roc2, options)` and `rocTest(response, predictor1,
  predictor2, options)`, `roc.test()`, DeLong's paired and unpaired tests and the bootstrap test, pairing curves of the
  same response as pROC; `coords(curve, x, { bestMethod, bestWeights })`, `coords(ret = "all")`, as column arrays.
  The coordinates are computed from the integer counts and the "best" thresholds compared exactly, where pROC loses
  digits and tied thresholds; one case or one control for DeLong's methods, infinite predictor values and limits
  outside [0, 1] are errors (docs/differences-from-r.md).
- **Diagnostic 2 × 2 measures**: `diagnosticTests(table, { method, confLevel, prevalence })`, epiR's `epi.tests()`:
  sensitivity, specificity, predictive values, likelihood ratios (log intervals), accuracy, the diagnostic odds ratio
  (Woolf) and the true and apparent prevalence, with exact (Clopper-Pearson, computed directly), Wilson or Jeffreys
  intervals, and the predictive values at a given prevalence.
- **Bland-Altman analysis**: `blandAltman(x, y, { two, mode, confLevel, ciMethod })`, BlandAltmanLeh's
  `bland.altman.stats()`: the mean difference, the limits of agreement and their intervals, with the package's
  `sqrt(3 s²/n)` interval of the limits (default) or the exact one from the noncentral t (`ciMethod: "exact"`, Carkeet
  2015). Fewer than 2 complete pairs is an error; data of any scale (docs/differences-from-r.md).
- **Method comparison regression**: `mcreg(x, y, { methodReg, methodCi, methodBootstrapCi, errorRatio, confLevel,
  slopeMeasure, nsamples, nnested, rngSeed, iterMax, threshold, naRm })`, mcr's `mcreg()`: Deming, weighted Deming
  (constant CV) and Passing-Bablok regression with analytical, jackknife and bootstrap intervals (quantile, Student,
  BCa, bootstrap-t, nested bootstrap) drawn from R's random stream (`rngSeed` = mcr's `rng.seed`), and Passing and
  Bablok's CUSUM statistic of linearity. The default interval is analytical (jackknife for weighted Deming) instead of
  mcr's random bootstrap; Deming's slope without mcr's cancellation for small error ratios (docs/differences-from-r.md).
- **Intraclass correlations of Shrout and Fleiss**: `ICC(x, { alpha | confLevel, lmer })`, psych's `ICC()`, returning
  the six forms (ICC1, ICC2, ICC3 and their averages) with their F tests and intervals and the mean squares, next to
  the irr-based `icc`. Both paths are exact: the ANOVA mean squares (`lmer: false`) and, by default as psych, the REML
  estimates of the variance components in closed form (lme4's optimiser leaves psych's values 1e-5 to 1e-4 off).
  Complete data only; ICC2k has psych's interval (Spearman-Brown of ICC2's), not irr's.
- **Equivalence and minimal-effect t tests**: `tTOST(x, y?, options)`, TOSTER's `t_TOST()`, for one, two (Welch or
  pooled) and paired samples, with bounds in raw or SMD units, the three t tests, the raw difference and the
  standardised mean difference (Hedges' g or Cohen's d, d_av, d_z, d_rm, Glass's delta) with `nct` (exact roots),
  `goulet`, `t` or `z` intervals; `tsumTOST(stats, options)`, TOSTER's `tsum_TOST()`, from summary statistics. `tost`
  is unchanged. Unlike TOSTER, `mu` is subtracted everywhere (bound tests, raw interval and SMD of the difference
  minus mu), the one-sample `t` and `z` limits are 1 − 2α limits, and TOSTER's notes are warnings
  (docs/differences-from-r.md).

### Fixed

- **`coxph` with case weights around 2^±512 or beyond** (all weights times 2^-560 or 2^600): the information
  overflowed or underflowed (it was formed as a product that scales as the square of the weights), giving NaN
  coefficients without a warning or "Ran out of iterations"; it is now formed as a quotient first where that product
  leaves the doubles (ordinary fits keep their bits). An infinite case weight is now an error "'weights' must be
  finite" (it gave NaN coefficients with a misleading "coefficient may be infinite").
- `RNGkind`: a call that gives a kind seeds a generator that was never seeded (from the clock, as a first draw
  would), as R's `RNGkind()` creates `.Random.seed` then; changing only `sampleKind` left it unseeded. A call without
  kinds still leaves it unseeded, as in R.

## 1.2.0 - 2026-11-07

Contingency tables and proportions (item 1 of the roadmap): intervals for a proportion and for the risk difference,
risk ratio and odds ratio of a 2 × 2 table, the mid-p version of Fisher's exact test, Boschloo's test, the G-test,
the Stuart-Maxwell test, Goodman and Kruskal's gamma, the linear-by-linear association test, the 'N − 1' chi-squared
test, Freeman-Tukey residuals and equivalence tests, checked against DescTools, epitools, epiR, exact2x2, Exact, coin
and equivalence (R 4.6.2); where these packages' root searches or maxima are inexact, the true values. `pgamma` (and
`pchisq`, `ppois`, ...) is more accurate for small shapes and near x = a.

### Added

- **Proportions and odds ratios** (one case per call): `binomCI(x, n, { method, confLevel, sides })`, DescTools'
  `BinomCI()`, with the methods `wilson` (default), `wald`, `wilsoncc`, `agresti-coull`, `jeffreys`,
  `clopper-pearson` and `midp`; `binomDiffCI(x1, n1, x2, n2, ...)`, DescTools' `BinomDiffCI()`, with `ac` (default),
  `wald`, `score` (Newcombe's hybrid), `mn` (Miettinen-Nurminen) and `mee` (Farrington-Manning); `binomRatioCI(x1, n1,
  x2, n2, ...)`, DescTools' `BinomRatioCI()`, with `katz.log` (default) and `koopman`; `oddsRatio(table, { method,
  confLevel })`, epitools' `oddsratio()`, with `midp` (default: the median-unbiased estimate and the mid-p exact
  interval), `fisher`, `wald` and `score` (epiR's score interval), and epitools' three p-values. The mid-p and score
  limits are the roots of their equations to the precision of the doubles (the packages stop their searches at 1e-7
  to 1e-3 and fail for zero cells or odds ratios beyond 1000); `binomRatioCI` applies `sides` to the limits; input
  without a defined result is an error (docs/differences-from-r.md). epiR's `epi.2by2` numbers for one stratum are
  reached through these functions.
- **Mid-p Fisher's exact test**: `fisherTest(x, { midp: true })`, exact2x2's `fisher.exact(midp = TRUE)`, for 2 × 2
  tables: the mid-p p-value (two-sided: the central test) and the mid-p confidence limits as the roots of the mid-p
  tails (exact2x2's search stops up to 1% from them, at 1/eps for large limits); the estimate stays the conditional
  MLE.
- **Boschloo's test**: `boschlooTest(table, { alternative, tsmethod })`, Exact's `exact.test(method = "boschloo")`,
  for a 2 × 2 table with the groups in the rows: `"square"` (default) or `"central"` two-sided, `alternative` in
  Exact's orientation. The p-value is the true supremum over the nuisance parameter (Exact's is up to 6e-9 below it,
  and its two-sided square region can contain tables that do not belong to it); 200 against 200 takes under 10 ms.
  Tables with more than 2^24 possible outcomes, or a grid that would take more than about 8 s, are a RangeError.
- **Tests and measures of r × c tables**: `gTest(x, { correct, p, rescaleP })`, DescTools' `GTest()` (independence
  and goodness of fit; corrections `none`, `williams` and `yates` as DescTools; the p-value is the upper tail, where
  DescTools' is 0 below 1.1e-16, and G is summed without cancellation); `stuartMaxwellTest(table)`, DescTools'
  `StuartMaxwellTest()`, with K - 1 degrees of freedom after removing the categories without off-diagonal counts;
  `goodmanKruskalGamma(table, { confLevel })`, DescTools' `GoodmanKruskalGamma()`, with the asymptotic standard error
  ASE1 and the Wald interval; `lblTest(table, { alternative, rowScores, colScores })`, coin's asymptotic `lbl_test()`,
  with scores 1..k for every factor (coin turns the sign for a two-level factor and refuses 2 × 2 tables).
- **'N - 1' chi-squared test**: `chisqTest(x, { nMinus1: true })` (Campbell 2007; not in R), Pearson's statistic
  without continuity correction times (N - 1)/N, for 2 × 2 and r × c tables.
- **Freeman-Tukey deviates**: the results of `chisqTest` and `gTest` have `ftResiduals`, `sqrt(O) + sqrt(O + 1) -
  sqrt(4E + 1)` (Bishop, Fienberg and Holland 1975).
- **Equivalence tests**: `tost(x, y, { epsilon, paired, varEqual, confLevel, alpha })`, equivalence's `tost()`: two
  one-sided t tests (Welch's, pooled or paired, from `tTest`) with the larger p-value and the 1 - 2 alpha interval;
  `binomDiffEquivalenceTest(x1, n1, x2, n2, { margin, method, alpha })` (not in R): equivalence of two proportions on
  counts with the score statistic at -margin and +margin (Miettinen-Nurminen by default, Farrington-Manning `"mee"`,
  `"wald"`), both one-sided p-values, the larger as the p-value, and the dual 1 - 2 alpha interval of `binomDiffCI`.

### Fixed

- `pgamma` and `pchisq`: the upper tail for small shapes (a < 4, so df < 8) and 1.1 < x < 64 (in the standardized
  scale) is within a few eps of the true value; it was up to about 120 eps off from the rounding errors of the
  continued fraction, which now runs in double-double there (`pchisq(2.3569217160548437, 1, lowerTail: false)` was
  45 eps off). The values that depend on it can change in the last bits (for example the p-value of
  `propTrendTest([15, 10, 8, 4], [30, 30, 30, 30])` by one ulp, now correctly rounded). Such calls take up to about
  8 µs instead of 1 µs.
- `pgamma` and the functions built on it (`pchisq`, `ppois`, ...) near x = a (20 < a, within Temme's expansion's
  region): within about 4 eps, from up to about 35 eps (`pgamma(256.71, 199, lowerTail: false)` was 22 eps off);
  and with a tiny shape (below 0.01): within a few eps, from up to about 50 eps (`pgamma(100, 1e-100, lowerTail:
  false)`). Values there can change in the last bits.

## 1.1.0 - 2026-11-06

The reference is now R 4.6.2 (until 1.0.0, R 4.5.2): every fixture was regenerated with `oracle/Dockerfile.r46`
(R 4.6.2, the same dated package snapshot, Ubuntu 26.04 with OpenBLAS 0.3.32), and the functions whose results R 4.6
changed follow it, except where R 4.6.2 is wrong (docs/differences-from-r.md). The fixture of `fisherTest` is still R 4.5.2's
(`fisher.test` is unchanged in R 4.6; its oracle needs nearly all of the Docker VM's memory).

### Changed

- `glmRstandard` follows R 4.6: standardized Pearson residuals by default (R 4.6's default type of `rstandard()`), the
  deviance residuals with the new option `type: "deviance"`, divided by sigma sqrt(1 - h).
- `ansariTest` follows R 4.6: the normal approximation with ties is centred and scaled with the mean and variance of
  the observed scores (p-values, intervals and estimates change; without ties as before), and the warning reads
  "cannot compute exact confidence interval with ties".
- `moodTest` with ties agrees with R 4.6, which fixed its tie correction of the variance (the values here, the exact
  permutation variance of the averaged scores, are unchanged; the entry in differences-from-r is removed).
- `corTest` follows R 4.6's text of the Kendall and Spearman warning: "cannot compute exact p-value with ties" (lower
  case).
- `aovSummary` follows R 4.6's `summary.aov`: the warning "essentially perfect fit for ‘1’: summary may be unreliable"
  where the residual variance is below 1e-30 times mean(f)^2 + var(f) of the fitted values f (also for each stratum of
  a fit with `Error()`).
- `survfit` follows survival 3.8-12 (with R 4.6): with `confType: "log-log"`, the limits are 1 and 1 (not `NaN`) at the
  times where the estimate is 1.
- `chol` with `pivot: true` follows R 4.6: when the decomposition stops early (rank deficiency), the trailing submatrix
  of the factor is zeroed, so that `x[pivot, pivot] = t(R) R` holds for positive semi-definite `x`.
- `qr` with `lapack: true` follows LAPACK 3.12.1 (as R 4.6.2 with OpenBLAS 0.3.32): the reflections are applied in
  3.12.1's order (dlarf1f), which changes the last bits and the choice among columns tied for the pivot.
- `wilcoxTest` follows R 4.6: with ties or zero differences the exact test (default for n < 50, zeros counted) is the
  conditional test given the mid-ranks, the signed rank test ranking the zeros with the data (Pratt), instead of the
  normal approximation, and the exact-test warnings are gone; exact intervals report the achieved confidence level
  ((-Inf, Inf) at level 1 where none is reached); the two-sided exact two-sample p-value takes both tails; `correct`
  also takes 0..3 (Edgeworth terms in the normal p-value); the normal interval of the signed rank test is searched on
  the observations, values equal to `mu` included. Two values differ from R 4.6.2, where it is wrong
  (docs/differences-from-r.md): the one-sample conditional interval's lower end (R's is one Walsh average too high)
  and its level, the level of a conditional interval (one or two samples) with an end at the first or last Walsh
  average or difference (R reports tail 0 there), and two-sided normal p-values below 1/64 from the upper tail itself (R's 2 (1 - F) gives 0 for
  `1:300`). The conditional distribution has time and memory limits (RangeError suggesting `exact: false`).
- `pairwiseWilcoxTest` follows R 4.6's `wilcox.test` through `wilcoxTest`: exact p-values with ties and zeros, no
  ties warnings, and `correct` 0..3.

## 1.0.0 - 2026-11-05

The first stable version: from 1.0.0 the public API follows Semantic Versioning (see Versioning in the README), so
breaking changes come only with a new major version. It adds the generalized linear mixed models of lme4's `glmer`,
with `glmerSummary`, `glmerAnova` and predictions for both mixed models (`glmerPredict`, `lmerPredict`), in the area
`@numero-uno-jpn/rstats/mixed`, which stays out of the root export and of `dist/rstats.js`; and fixes `lmer` and
`lmerSummary` for predictors on extreme scales.

### Added

- **Generalized linear mixed models:** `glmer`, lme4's `glmer()`, in the area `@numero-uno-jpn/rstats/mixed`, by the
  Laplace approximation (`nAGQ = 1`, default) or with the fixed effects from the penalised IRLS (`nAGQ = 0`), for the
  families binomial, poisson, Gamma, inverse.gaussian and gaussian (not with the identity link, which is `lmer`) with
  their links and lme4's own inverse links and variance functions. A binomial response may be 0/1, booleans, strings
  (the first level failure), proportions with `weights`, or `cbind(successes, failures)` with two column names;
  `weights` and `offset` are arrays or column names; `start` (`theta`, `fixef`) as R's. The result has the quantities
  of `fixef`, `coef(summary())` (estimates, standard errors, z values; p-values come with `glmerSummary`), `vcov`,
  `sigma`, `VarCorr`, `ranef`, `fitted`, `predict`, the deviance, Pearson, working and response residuals,
  `deviance`, `logLik`, `AIC`, `BIC` and `isSingular`, with lme4's checks, messages and warnings (not those of its
  optimiser). The estimate is the exact minimiser of the Laplace deviance at the exact conditional mode, found with
  the analytic gradient of the deviance (implicit differentiation through the conditional mode; lme4 has none), so
  that thousands of rows with ten fixed effects fit in a second or two and 100000 rows in about 12 s (references at
  the optimum in 110-bit arithmetic matched within 1e-9, the log-likelihood within 1e-12, standard errors within
  1e-9), which lme4 approaches to its own tolerances: its estimates differ in about the 4th to 6th significant digit
  and its standard errors, from a finite-difference Hessian of its approximate deviance, by up to about 1% (much more
  for a small dispersion). Predictors shifted (years), rescaled (by up to 1e±300) or nearly collinear, large counts,
  prior weights from 2^-20 to 2^30, offsets far from the data (`log(exposure)`, constants) and Gamma responses beyond
  1e154 or, with the log link, below lme4's bound 2^-52 of the mean give the same fit transformed, also where lme4
  fails. Non-integer poisson counts are a RangeError for `nAGQ` 0 and 1 (the log-likelihood is −Inf everywhere; R
  returns its starting values); `nAGQ` is truncated before its sign is checked (−0.5 is 0, as R). A response scale
  that lme4's Laplace criterion cannot resolve (poisson counts beyond about 1e11, inverse.gaussian or gaussian with
  the log link far from 1) is a RangeError saying so, instead of a PIRLS message or a θ of 0 that is no estimate.
  Adaptive Gauss-Hermite quadrature (`nAGQ` from 2 to 100) for a single scalar random-effects term such as `(1 | g)`
  (R's two errors otherwise), with the rule computed to rounding error, the binomial and poisson families only (for
  Gamma, inverse.gaussian and gaussian a RangeError: lme4 holds the dispersion at 1 there, so its estimates would not
  be maximum likelihood); its `logLik`, `AIC` and `BIC` are those of the log-likelihood, which R's leave out the
  constant of the saturated model for `nAGQ > 1` (they differ from R's by that constant), and its estimates match the
  exact optimum as for the Laplace approximation (lme4's AGQ fits are close: standard errors within about 4e-5).
  Prediction for new data: `glmerPredict`.
- **`glmerSummary`**, lme4's `summary()` of a glmer fit: the coefficient table with p-values from the normal
  distribution for every family (as lme4's, although it names the statistic `t value` for the families with a
  dispersion), the correlation of the fixed effects, the quartiles of the scaled Pearson residuals, `AIC`, `BIC`,
  `logLik`, −2 logLik (R's `-2*log(L)`), `df.resid`, the variance components, the numbers of groups and the fit's
  messages and vcov warning.
- **`glmerAnova`**, lme4's `anova()` for glmer fits: for one fit the table of the fixed-effects terms (`npar`,
  sequential Wald sums of squares from R_X, mean squares and F = mean square / σ², no p-values, as lme4's); for an
  array of fits the likelihood-ratio comparison of glmer, lmer and glm fits together (lmer REML fits refitted by ML),
  with `lmerAnova`'s checks (same data object, rows and response; a glm fit: the same number of observations and
  response values), the same prior weights, and the test only where the smaller fit is nested in the larger (same
  family, link and offset, its fixed-effects columns and random-effects terms within the larger fit's, compared on
  the rows of positive weight; R tests any pair). For `nAGQ > 1` the log-likelihood of the fit includes the saturated model's constant, so fits with different
  `nAGQ` and glm fits are commensurate (R's differ by that constant; R refuses glm fits with `nAGQ > 1`).
- **`glmerPredict` and `lmerPredict`**, lme4's `predict()` of glmer and lmer fits: at the fit's rows or at
  `newdata` (the fixed part built as the fit built X: its terms, contrasts, factor levels and dropped columns), with all
  (default), some (`reForm: "~ (1 | g)"`, also a term with fewer columns than the fit's) or none (`reForm: false`) of
  the random-effects terms, `randomOnly`, `allowNewLevels` (a new level or a missing grouping value adds 0 for its
  term), `type` `"link"` or `"response"` (glmer), and `seFit`: the standard errors from the conditional covariance of
  (b, β) at θ̂, computed correctly where lme4's are wrong (crossed grouping factors whose sparse factor is permuted,
  `reForm` subsets) or fail, and finite where only their sum of squares overflows (R: Infinity). glmer's offset: an offset given as a column name is read from `newdata`, one given as an
  array is replaced by `newoffset` (default 0, as R ignores glmer's `offset` argument in prediction). A missing value
  gives NaN for its row; a new level of a factor of the fixed part is the error `factor <name> has new level <value>`
  (R: `non-conformable arguments`), and a missing value there NaN (R: the same error). Without `newdata`, the rows of
  the fit (R fails there when the fit dropped a row with a missing grouping value). Matched to the predictions at the
  exact fit within 1e-8 (lmer within 1e-14).

### Fixed

- **`lmer` and `lmerSummary` with predictors beyond 2^±500** (times 1e-160): the standard errors were Infinity in the
  fit and NaN (with NaN degrees of freedom and p-values) in `lmerSummary`, since the inverse of R_X'R_X overflowed. They
  are now computed with those columns of X divided by their powers of 2 (an entry of `vcov` may still overflow, as
  R's would, where the standard error does not); fits on ordinary scales are unchanged, bit for bit.
- **`lmer` with predictors beyond 2^±500**: times 1e160 (and 1e-160 with REML) the fit threw a TypeError inside the
  minimiser (X'X overflowed to NaN), and times 1e-160 it was accurate to about 1e-6 only (X'X subnormal). Such columns
  of X are now divided by their powers of 2 for the fit (exact), so that the result is the unscaled fit transformed
  back (the REML criterion with log det R_X'R_X of the given X); a Hessian with NaN in the minimiser is its failure,
  not a TypeError. Fits on ordinary scales are unchanged, bit for bit.

## 0.17.0 - 2026-11-05

The API is cleaned up toward 1.0.0, which follows the mixed models of `glmer`: argument errors are a `TypeError` or
a `RangeError`, a key of an options object that the function does not know is an error, and the results of the tests
have a required `warnings` with R's warnings, which `setWarningHandler` can also pass to a function.

### Breaking

- Argument errors that were a plain `Error` are a `TypeError` (wrong type or shape) or a `RangeError` (value out of
  range), as the other functions (the messages are unchanged):
  - `pivotLonger` and `pivotWider`: a `colsVary` or `namesVary` that is not a string, a `namesSep` with one
    `namesTo`, several `namesTo` without `namesSep` or `namesPattern`, a `namesPattern` with the wrong number of
    groups, and a `.value` transform that gives no string are TypeErrors; an unknown `colsVary` or `namesVary`, a
    column that does not exist, an empty `cols`, `namesFrom` or `valuesFrom`, `.value` twice in `namesTo`, a value
    column given twice for one key, `idCols` that overlap `namesFrom` or `valuesFrom`, and values not uniquely
    identified without `valuesFn` are RangeErrors.
  - `merge`: `byX` and `byY` of different lengths are a TypeError, a key that is not a column a RangeError.
  - The formula forms of the tests (`tTest`, `wilcoxTest`, `varTest`, `ansariTest`, `moodTest`, `ksTest`,
    `kruskalTest`, `flignerTest`, `bartlettTest`, `onewayTest`, `friedmanTest`, `quadeTest`, `corTest`): a formula of
    the wrong form for the test is a TypeError. A grouping factor without exactly 2 levels and a block design that is
    not unreplicated and complete stay an `Error` (data whose result is not defined).
  - Data frames and columns: a duplicate column name (`cbind`, `merge` with suffixes that collide, `aggregate`) and a
    `select` of `subset` that is not a column are RangeErrors, and data frames with different names in `rbind` a
    TypeError; a column named in a formula or option that does not exist ("object 'x' not found": `aggregate`, the
    model functions such as `lm` and `glm` and their `weights`, the formula forms of the tests, `aovEz`) is a
    RangeError, and so are a factor given in both `between` and `within` of `aovEz`, a factor name repeated in
    `between` or `within` ("duplicated factor names in 'between': A") and an `observed` variable that is not a factor
    ("Observed variable not in data: x"), the same error of `etaSquared`'s `generalized` included.
- `aov(x, g)` and `aov(samples)` return the fit of the model `y ~ g` (an `LmFormulaResult`, as `aov("y ~ g", data)`)
  instead of the one-way table, as R's `aov` always returns a fit; the table is `aovSummary(aov(x, g))` (rows `g` and
  `Residuals`), and the `AovResult` type is removed. The levels of `g` are the group labels in R's order, or the
  positions of the samples in the list (from 1). F and p agree with the old table to the last bit or within a few ulps
  of rounding (the sums of squares now come from the QR of the fit). Where the residual sum of squares is exactly 0,
  the fit leaves rounding residue as R's does; the table takes it as 0, as the old table: F = Inf and p = 0, and NaN
  when all values are equal (see Changed).
- `steelTest` is removed. It only reproduced the errors of PMCMRplus 1.9.12's `steelTest`, which fails on every input,
  and never returned a value; Steel's many-to-one rank test is `manyOneUTest` (its normal approximation).
- A key of an options object that the function does not know is a RangeError, where it was ignored: a misspelt key
  such as `pnorm(q, { lowertail: false })` gave the lower tail without a sign ("unknown option 'lowertail' for pnorm
  (known: mean, sd, lowerTail, logP)"). A key whose value is `undefined` counts. This holds for every exported function
  that takes options, the nested objects with fixed keys included (`optim`'s and `optimHess`' `control`, `glm`'s
  `family` and `link` given as objects, `coxph`'s and `factanal`'s `control`; "unknown option 'control.maxitt' for
  optim", and so for `optimHess`, whose `control` is a position), for the `params` of `distSummary` (the parameters
  of the distribution's d function: `shape`, `rate` and `scale` for `"gamma"`; not `ncp` of `chisq`, `beta`, `t` and
  `f`, which was ignored, giving the summaries of the central distribution) and for the options of the function
  `splinefun` and `splinefunH` return. Objects whose keys are the user's data (data frames, `contrasts`, `levels`) are
  not checked. In `lmer`, `lmerSummary`, `lmerContest` and `lmerAnova` an unknown key was a TypeError with R's
  message ("unused argument (reml)") and is now this RangeError too; an argument of R that they do not support
  (`lmer`'s `weights`, `lmerAnova`'s `ddf`, ...) is still the Error "lmer: argument 'weights' is not supported",
  checked first.
- `HTest` and the other results of the tests, effect sizes, power and agreement functions, and `factanal`'s, have a
  required `warnings: string[]`: R's warnings, each once, in R's order, an empty array when there are none (not the
  warnings of R's distribution functions about their own precision, nor those about R's argument types; those that
  explain a `NaN` are included). Code that builds such an object itself must add the field. Nothing is printed unless
  a handler is set (`setWarningHandler`, under Added). The functions that had no `warnings` return an empty array,
  except 10 that now give R's warnings where they were silent, and `cohensD` and `hedgesG` give a new one:
  - `wilcoxTest`: "cannot compute exact p-value with ties" or "with zeroes" and the same of the interval, when the
    exact method asked for or chosen by default cannot be used; "requested conf.level not achievable", where the
    interval's confidence level is lowered; "cannot compute confidence interval when all observations are zero or
    tied", where the interval is `NaN`. `pairwiseWilcoxTest` returns those of its comparisons, each once.
  - `ansariTest`: "cannot compute exact p-value with ties" and, with `confInt`, "cannot compute exact confidence
    intervals with ties", where R stops but the normal-approximation interval is returned; "samples differ in
    location: cannot compute confidence set, returning NA", "cannot compute confidence set, returning NA", "cannot
    compute estimate, returning NA" and "cannot compute asymptotic confidence set or estimator", where the interval or
    estimate is `NaN` or left out.
  - `fisherTest`: "'x' has been rounded to integer: Mean relative difference: 0.0625", with the text of R's
    `all.equal` of the counts and the rounded counts.
  - `chisqTest`: "Chi-squared approximation may be incorrect" where an expected count is below 5 and the p-value is
    not simulated, and "cannot compute simulated p-value with zero marginals". `propTest`: "Chi-squared approximation
    may be incorrect"; `pairwisePropTest` returns it once.
  - `ksTest`: "ties should not be present for the one-sample Kolmogorov-Smirnov test", and "p-value will be
    approximate in the presence of ties" for two samples with the asymptotic p-value.
  - `corTest`: "the standard deviation is zero" where x or y is constant, "Cannot compute exact p-value with ties"
    for Kendall and Spearman, and R's "NaNs produced" of Spearman's t approximation for 2 pairs, whose p-value is
    `NaN`.
  - `cohensD` and `hedgesG`: effectsize's "'y' is numeric but has only 2 unique values. ..." where `y` has exactly 2
    distinct values.
  - `cronbachAlpha`: psych's own warnings, "Item =  had no variance and was deleted but still is counted in the
    score" for a constant item and "Some items were negatively correlated with the first principal component and
    probably should be reversed. ..." (as psych's `principal`: the eigenvector of the largest eigenvalue of the
    correlations, signed so that its sum is not negative).

### Added

- The package can be loaded with `require()` (Node 22.12 and later load ES modules with `require`): each subpath of
  `exports` has a `default` condition besides `import`, and `@numero-uno-jpn/rstats/package.json` is exported.
- Each subpath exports the types its functions use, so they need no import from another subpath: `Sample` and
  `DataFrame` from `/descriptive` and `/linalg`, `Sample` from `/numerics`, `DataFrame` and `ContrastName` from
  `/mixed`, `MatrixInput` and `QR` from `/tests`.
- Results whose fields keep the names of R or of a package get aliases with the names the other results use, as
  ordinary fields with the same values (the old names stay): `pValue` for `survdiff`'s `pvalue`; `stdError`, `zValue`
  and `pValue` for `coxph`'s `se`, `z` and `p`; `stdError`, `tValue` and `pValue` for `glhtDunnett`'s `se`, `t` and
  `p`; `zValue`, `pValue` and `pAdjusted` for `dunnTest`'s `Z`, `P` and `PAdjusted`; `pAdjusted` for `TukeyHSD`'s
  `pAdj`; `stdError` for the `stdErr` of `tTest` and `survfit`; `fValue` for `icc`'s `Fvalue`.
- The optional arguments taken by position as in R are also accepted in an options object (an overload), in place of
  the argument or after it: `glmResiduals(fit, { type })`, `cohenES(test, { size })`, `outer(x, y, { fun })`,
  `tabulate(bin, { nbins })`, `propTrendTest(x, n, { score })` and `s(xq, { deriv })` for the function `s` that
  `splinefun` or `splinefunH` returns (its type is the new `SplineFunction`). `optimHess` keeps `gr` and `control` by
  position only, as R (a positional `control` is itself a plain object). Giving one both by position and in the options is a
  RangeError. New types: `GlmResidualsOptions`, `CohenESOptions`, `OuterFun`, `OuterOptions`, `TabulateOptions`,
  `PropTrendTestOptions`, `SplineFunction` and `SplineFunctionOptions`.
- `setWarningHandler(handler)` passes R's warnings to a function of the user's choice, as R prints them, such as
  `setWarningHandler((message, source) => console.warn(source + ": " + message))`: each call of a test, model or fit
  (and `pivotLonger` without `onWarning`) passes its warnings once it has its result, each distinct warning once, with
  the name of the function called (also the warnings the tests now give, such as `wilcoxTest`'s "cannot compute exact
  p-value with ties"); a function that calls another, such as `pairwiseWilcoxTest`, passes them once under
  its own name. A fit's warnings are passed once, when it is fitted (`lm`, `glm`, `aov`, `lmer`, ...); a function
  given a fit or a table (`anova`, `aovSummary`, `Anova`, `glmSummary`, `etaSquared`, `lmerSummary`, ...) keeps them
  in its result's `warnings` but passes only those it adds. An error thrown by the handler propagates to the caller
  (as R's `options(warn = 2)`). `setWarningHandler(null)`, the default, passes nothing; the previous handler is
  returned. The handler is kept on `globalThis`, one setting for every copy of the library on a page. Exported from
  the root, `rStats.js/distributions`, `rStats.js/tests` and `rStats.js/mixed`, with the type `WarningHandler`.

### Changed

- `aovSummary` and the sequential table of `anova` take a residual sum of squares at the level of rounding (below
  1e-24 times the weighted sum of squares of the response, as `Anova`'s check of an exact fit) as 0, with the sums of
  squares of the terms at that level: F = Inf and p = 0 for groups without spread (`aov([[1, 1], [2, 2]])` gave F =
  3.4e64 from the residue of the QR, as R), and F = NaN where all values are equal (F = 0.6 or 1 from the residue).
  The same holds in each stratum of a fit with `Error()` (the sum of squares of the whole response as the scale): F =
  Inf or NaN where the Within stratum of `aov("y ~ g + Error(id)", d)` gave F = 2.9e33 from the residue. The tables
  of other fits are unchanged to the bit.

### Fixed

- The result of `svd` no longer has the internal field `s` (the power-of-2 exponent of the singular values), which is
  not part of `SvdResult`.

## 0.16.0 - 2026-11-04

Fixes from a numerical review and GitHub issues #8 to #513. Each case is described, with R's value and rStats.js's, in
[differences from R](docs/differences-from-r.md) and in the review logs (`docs/review-logs/review_fix_log_*.md`).
Where R itself is wrong, rStats.js now returns the mathematically right value; where R is right, the aim is R's bits.
The rules behind these changes are listed under "Design rules" in [CONTRIBUTING.md](CONTRIBUTING.md).

### Breaking

- More inputs that define no result are errors, also where R returns NaN, NA or a meaningless value (the distribution
  functions keep returning NaN for invalid parameters, as R):
  - Hypothesis tests: a simulation with `B = 0` or a fractional `B` in `chisqTest` and `fisherTest`; `TukeyHSD` and
    `tukeyTest` with 0 or 1 residual degrees of freedom, and `TukeyHSD` with a NaN `confLevel` or one outside [0, 1];
    `pairwiseTTest` (pooled SD) and `onewayTest(varEqual: true)` with a pooled within-group variance of 0, and the
    Welch `onewayTest` with two or more constant groups; `mauchlyTest` with one tested dimension; `propTrendTest` with
    no events or only events, fewer than two distinct scores or an infinite score; an infinite observation in `adTest`,
    `cvmTest`, `lillieTest`, `sfTest` and `pearsonTest`; `flignerTest` with a group whose median is infinite;
    `jonckheereTest` with fewer than 2 nonempty groups; `brunnerMunzelTest` with a sample of fewer than 2 values;
    `cronbachAlpha` with one subject, `kappa2` with fewer than 2 complete pairs, `omega` with fewer than 2 variables;
    `tTest` with a standard error of 0 also when the mean is 0; `powerTTest`, `powerPropTest` and `powerAnovaTest`
    solving for n (or a proportion) where there is no effect.
  - Models: `lm` with an infinite weight; `lmer` with a non-finite response or a non-finite column of a random-effects
    term; `aov` with `Error()` and a non-finite response; `lmerContest` with NaN in `L` or `rhs`; `aovEz` with a factor
    name given twice; `glm` with a two-column binomial response whose total overflows; a formula power beyond the
    integer range (`y ~ (a + b)^1e999` did not return).
  - Numerical methods: `uniroot` with `tol = 0` or an unknown `extendInt`; `optim` and `optimHess` with
    `fnscale = ±Infinity`, a non-finite function value at an evaluated point or a non-finite analytic gradient;
    `grad`, `jacobian` and `hessian` with a step that is not positive and finite, `r` above 512, or (`jacobian`)
    results of differing lengths; `integrate` with `subdivisions` beyond the integer range; `ode` with a non-finite
    time; `approx` with a `rule` other than 1 or 2 or an unknown `method`; `seq` with an infinite `by` pointing away
    from `to`.
  - Linear algebra: `lu` of a matrix with NaN or infinite values; `qr` and `qrSolve` with `tol = Infinity`; `qrX` with
    `ncol` above the dimensions; `rcond` with a `uplo` other than `"U"` or `"L"`; `svd` with a negative or NaN `nu` or
    `nv`.
  - Descriptive statistics and data: `hist` with an infinite or NaN break; `cut` with fewer than 2 breaks; `pretty`
    with invalid `shrinkSml`, `highUBias` or `u5Bias`; `mean` with `trim = NaN`; `tapply`, `split` and `aggregate`
    with 2^31 cells or more; `pivotWider` and `pivotLonger` with tidyr's errors (an id column also selected as names
    or values, an empty `namesFrom` or `valuesFrom`, `colsVary` and `namesVary` other than `"fastest"` or
    `"slowest"`, a `namesPattern` with the wrong number of groups).
- Computation limits: calls that would allocate more than 2^24 values in one array or run for more than about 10
  seconds throw a RangeError before allocating or computing (exact tests point to `exact: false`). Before, they ran for
  minutes, ran out of memory or did not return.
  - Exact tests: `fisherTest` (2 × 2) and `mantelhaenTest(exact: true)` with a support above 2^24 values (and
    `mantelhaenTest` with a total of 2^53 or more); `ksTest`'s exact one-sample p-value above 2^33 multiply-adds;
    `ansariTest` and `jonckheereTest` above 2^24 values or 2^32 steps; `corTest(method: "kendall")` without ties for
    n above 1290; `pAdjust(method: "hommel")` for n above 65536.
  - Simulations and random numbers: `r2dtable` and the simulated p-values of `chisqTest` and `fisherTest` for tables
    with a total above 2^24; `chisqTest`'s goodness-of-fit simulation above 2^27 draws (`B` times the total);
    `rwilcox` with n above 2^24; `rsignrank` with n of 2^27 or more; weighted `sample` and `sampleInt` with a size of
    2^31 or more.
  - Distributions and special functions: `dwilcox`, `pwilcox` and `qwilcox` above 2^29 steps; `phyper` above 2^26
    terms and `qhyper` with a standard deviation above 2^21; `besselJ`, `besselY`, `besselI` and `besselK` where the
    series or recurrences would take more than 2^25 to 2^31 steps, or a phase that doubles cannot resolve.
  - Linear algebra: `expm` with the Taylor and Padé methods where order × (n^3 + 64) exceeds 2^31.
- Values that change in the ordinary range:
  - Welch's degrees of freedom in `tTest`, `cohensD` and `gamesHowellTest`, and `tTest`'s interval ends and Welch
    standard error, take R's (and the packages') forms and now match R's bits (they were 1 to 3 ulp off).
  - `contr.poly` (the polynomial contrasts of `lmer`) with 15 levels or fewer comes from a recurrence that is within
    5.8e-16 of the exact values; its last bits differ from R's, which were up to 2.8e-13 off.
  - `chisqTest`'s standardized residuals (`stdres`) of a contingency table use exact complements of the margins
    (R's form lost small margins); other tables change in the last bits.
  - `distSummary` of the triangular distribution forms the variance and the skewness from differences without
    cancellation.
  - `Anova` takes a residual sum of squares below 1e-24 times the sum of squares of the response as 0 and returns the
    table (car's behaviour) instead of an error.
  - `pAdjust(method: "hommel")` with n = 2 is Hochberg's method, as R.
  - `ksTest`'s exact two-sided one-sample p-value for D < 1/2 is summed from positive terms where it is below about
    1e-2 (it had an absolute accuracy of 1e-15 only).
  - `quadeTest` counts only the complete blocks (R counts the dropped ones as well).
  - The Welch `onewayTest` with one constant group returns the limit as its variance tends to 0 (R: NaN).
  - `cor` has NaN on the diagonal where a column's correlation with itself is undefined; group labels that mix
    numbers and strings are strings, as R coerces them; `chisqTest` sorts the levels by code point; the two-sample
    `wilcoxTest` with every value tied has p = 1.
  - The Laplace distribution with `sigma = Infinity` is the limit (as the normal, logistic and Cauchy ones), and
    `df(Infinity, ...)` is 0 (R: NaN); `qbinom` rounds a fractional `size` half to even, as R.

- Inputs that define no result are errors (R returns NaN or a meaningless value): `mcnemarTest` on a table without
  discordant pairs, the signed rank `wilcoxTest` with only zero differences, `varTest` with two constant samples,
  `chisqTest`'s simulation with fractional counts, a non-integer `B` or goodness-of-fit counts not summing to an
  integer, `mantelhaenTest(exact: true)` with fractional counts, `dunnettTest`, `tukeyTest` and `glhtDunnett` with a
  pooled within-group variance of 0 (or no residual degrees of freedom), `pAdjust` with `n = Infinity`, `glm` with
  infinite weights ("non-finite weights not allowed"), and `table` with a `useNA` other than `"no"`, `"ifany"` and
  `"always"` (R's match.arg error).
- `glm` halves an IRLS step that increases the deviance (by `epsilon` relative or more, glm2's rule). R's `glm.fit`
  accepts such steps and can stop at a false convergence: a binomial fit with all weights 1000 returned coefficients
  of 1e15 and a deviance of 144175 (the maximum is 4956), and the glm2 example (binomial, `start = -1.81`) a
  coefficient of 2.25e15 instead of log 3.
- The links of `glm` are exact beyond R's clamps: logit beyond |η| = 30, log below `exp(η) = eps`, probit, cauchit,
  cloglog and power at the ends (R clamps η or μ to the values at eps and the derivatives to eps), kept within (0, 1)
  by the least double and the largest double below 1; the cloglog link is `log(-log1p(-mu))`. Fits that reach these
  ends (separated data in particular) change. `glm` also warns when the linear predictor still moves at convergence
  ("the data may be separated").
- `optim(method = "CG")` tries the minimum of the parabola through the start of the line search and the accepted point;
  R's cgmin always tries the midpoint. CG's path, results and counts now differ from R's (a quadratic of 3 variables:
  8 function evaluations instead of 46).
- `fisherTest` (2 × 2) and `mantelhaenTest(exact: true)`: the conditional MLE and the confidence limits are the roots to
  full precision (R's uniroot stops up to several percent off, at the end 1/eps for a 99.99% limit).
- `jonckheereTest`'s normal approximation with ties uses the permutation variance with the ties (Hollander & Wolfe);
  clinfun and DescTools use the variance without ties.
- `dunnTest`'s step-wise adjustments give tied p-values the same adjusted value (dunn.test's depend on the order of the
  groups); without ties as dunn.test.
- `glm`'s AIC leaves out the rows of weight 0 (R's gaussian AIC was Inf), and deviance residuals without residual
  degrees of freedom come from each row's contribution (R returns 0, also for a fit that has not converged).
- `glmSummary` names the statistics "z value" whenever the dispersion is not estimated (as R; a given dispersion was
  named "t value").

### Added

- Formula variable names may contain letters outside ASCII (`lm("転帰 ~ 年齢", ...)` was an error).
- `modelMatrix` accepts a response of any type (it was "the response must be numeric"), as R's `model.matrix`.
- `aov` accepts `Error()` terms in parentheses (`y ~ treatment + (Error(subject))`), as R.
- `grad`, `jacobian` and `hessian` accept a negative step `eps`, as numDeriv.

### Changed

- `rwilcox` with m + n above 2^24 keeps only the swapped ranks instead of an array of m + n ranks (up to 8 GB), with the
  same values and random stream.

### Fixed

- Distributions (#19 to #493): point masses and overflowing shapes of the beta family, `ppois`, `pbinom` and `pnbinom`
  beyond 2^53, `phyper` and `qhyper` beyond 2^53, the discrete quantile search near the largest double, the
  location-scale families near the ends of the range, noncentral distributions, `wilcox` and `signrank` tails,
  `distSummary` where its closed forms overflow or underflow (the beta, gamma, F, Weibull, Kumaraswamy, negative
  binomial and hypergeometric families among others) and of a hypergeometric point mass (populations of 0 or 1 gave
  NaN moments).
- Special functions (#24 to #492): Bessel functions at subnormal and huge arguments and orders (Debye's expansion for
  orders above 1000, the large-x expansion where its powers overflow), `gamma` near its edges, `choose` near overflow.
- Random numbers (#30 to #428): R's rounding of integer parameters, NaN for invalid parameters with R's stream kept,
  infinite draws of `rgeom` and `rnbinom`, `r2dtable`'s limits, noncentral `rt` and `rf` with infinite df, and `r`
  functions at infinite parameters that return the limits of their `q` functions.
- Descriptive statistics (#16 to #473): moments, `sd`, `scale`, `cv` and `prcomp` scaled before centring (no overflow
  where the deviations do), `sum` and `mean` with values in three bands of magnitude that cancel, `weightedMean` with
  products below the normal range, `hist`, `cut`, `ecdf` and `findInterval` with more than 2^31 values or breaks,
  `omega`'s convergence warning.
- Hypothesis tests (#41 to #507): tail probabilities computed directly (`ksTest`'s exact p-value for D ≥ 1/2: 2.0e-20
  where it was 0), intervals at confidence levels next to 1, `binomTest` and `poissonTest` at large counts and beyond
  2^53, `quadeTest` and `flignerTest` at any scale, `mcnemarTest` where a pair's counts overflow and its continuity
  correction with fractional counts, `ansariTest`'s interval and estimate at the ends of the range, `wilcoxTest`'s
  signed rank interval at a large `mu`, `survdiff` with a singular variance.
- Linear models and ANOVA (#8 to #509): standard errors independent of the units of x and of the weights (`lm` with a
  column of 1e-200 or weights below 1e-308), `aov` with `Error()` and large covariates, `anova` and `glmAnova` test
  only nested fits (judged on the rows of positive weight), `aovEz` scaled on the kept subjects only, `predict` with
  the exact inner product where the plain sum overflows, warnings of the fits carried to the tables, `mauchlyTest`
  checks.
- `glm`: hat values follow the rows of the last QR (a working weight that underflowed shifted them), the null deviance
  with weights of 1e308, `glmPredict`'s standard errors where the squares overflow, Rao's score test with the smaller
  model's intercept (as R), profile intervals of `glmConfint` whose restricted fits cycled in the last bits (NaN
  limits), `glmAnova` warns about a model that has not converged, `glmRstandard` keeps small residuals of a rank-0 fit,
  deviances and AIC of the binomial, Poisson, Gamma and inverse Gaussian families where their terms overflow,
  `glmPredict` with the exact inner product.
- `lmer` and lmerTest: a response of 1e200 times ordinary data fits (#9), random slopes at any units of x (#11),
  Satterthwaite's degrees of freedom independent of the units of the response and of x (#10; a response times 1e6 made
  the df of x 7.4e8 instead of 31), a response with a large constant added is no longer taken for an exact fit (#12),
  and `lmerAnova` compares the fixed effects of fits as column spaces (#8).
- `coxph`: a column dropped by the Cholesky factorisation no longer enters the solution (#13), tests in units of each
  covariate's scale, times near 1e308.
- Linear algebra (#55 to #465): `eigen`, `svd`, `schur`, `qr`, `solve` and `expm` at the ends of the range, triangular
  solves, `determinant`, `matMul`, `crossprod` and `tcrossprod` with the exact inner product where the plain sum
  overflows or falls below the normal range, `rcond`, `qrSolve` and `kappa` on singular matrices.
- Numerical methods (#13 to #504): `integrate`, `optimize` and `uniroot` on intervals whose width overflows, `seq`,
  `approx` and `spline` near overflow, `barylag` with nodes of any scale (#14), `splinefunH` and `hermiteInterp`
  where differences overflow, `ode`, `optimHess` and `hessian` with large steps or values.
- Data handling (#35 to #500): `pivotLonger` and `pivotWider` as tidyr (name transforms, separators after zero-width
  matches, repeated columns), `merge` with key columns of different types.

## 0.15.3 - 2026-10-29

### Fixed

- `qcauchy` returned ±Infinity for p between about 1.8e-309 and 5.6e-309 although the quantile is finite
  (`qcauchy(2.2e-309, { lowerTail: false })` is now 1.4468631190172319e308): scale / p overflowed before the division
  by π.
- `pt`, `dt` and `qt` at a huge df: from about 1.3e300 `dt` and `pt` were NaN (`pt(10, 1e305)`,
  `dt(0, 1e305)`), and `qt` was off (`qt(1.31e-295, 7.19e301, { lowerTail: false })` was 36.72783758590317; now
  36.727901113286414, as R) or took a second. Above df = 1e200 the normal is used where t²/df < 1e-17, and the far tail
  -(df/2) log1p(t²/df) beyond; likewise with `ncp`, where `pt(-4.05e269, 3.586e307, { ncp: 1 })` and `dt` were NaN
  (R gives 0.5 for that `pt`; it is 0).
- `qt` and `dt` at a subnormal df: `qt(1e-5, 1e-310, { lowerTail: false })` was 4.26 although `pt` is 1/2 at every
  finite t there (now Infinity, as at df = 1e-300 and in R), `dt(0, 5e-324)` was NaN; with `ncp`, `pt` and `dt` at
  df = 5e-324 were NaN, and below df = 1e-308 tails of the order of df were 0, Infinity on the log scale or lost
  digits (`pt(51.65, 2.6e-316, { ncp: 51.6 })` was 0, below its value at 49.77).
- `qt` near p = 1/2 for df between 1e-15 and about 1e-9 (`qt(0.499999999, 1e-10, { lowerTail: false })` was 0.59,
  not 2425.8), and `qt(-1e100, 1e150, { logP: true })` (-1, not -1.4e50).
- `qt` with `ncp` at a tiny df and a large ncp: `qt(1e-300, 1e-300, { ncp: 1e4 })` was 1, where `pt` is 3.4e-298 (now
  2.463741370564455e-146; R gives 18961.5, with `pt(1, 1e-300, 1e4)` 0). The test for a t so near 0 that `pt` is
  Φ(-δ) overflowed below df = 2e-300 with a large ncp, and at t = 0 it was NaN, so the solver's first step to 0 led
  nowhere; the solver now starts from the gamma quantile where P[T <= t] is about Q(df/2, (df/2) δ²/t²) (at df = 1e-200
  it took 50 ms). And `pt` with `ncp = 1e5` and `1e6` at a subnormal df was +Infinity on the log scale at some t
  (`pt(1e-155, 1e-310, { ncp: 1e5, logP: true })`, now -2500000735.787591), where the peak of the integral was not
  found.
- The gamma family, `chisq`, `invgamma`, `weibull` and `lnorm` at a huge parameter: from a shape, df, alpha or sdlog of
  about 1e301 many calls were NaN (`pgamma(1.4e-284, 4.2e301, { rate: 0.0014, logP: true })`, now -5.643831101470294e304
  as R; `pchisq(1e-300, 1e308)`, `dchisq(0.22, 5.3e306)`, `dweibull(1.9e-255, 6.6e306, { scale: 98.6 })`,
  `pinvgamma(5.1e280, 2e304)`, `plnorm(2, { sdlog: 1e302 })`, `qlnorm(1e-30, { sdlog: 9.3e307 })`), where double-double
  products of numbers above 1e300 overflowed in their splitting or an overflowed term met another in a sum; and
  `dchisq(1e308, 1e308)` was 0, not 2.8209479177387811e-155 (2πx overflowed in the normalizing factor).
- The same functions at a subnormal parameter: `qchisq(0.5, 1e-310)` and `qgamma` at shapes below about 1e-307 were NaN
  (now 0, as R); `pgamma(Inf, 892.4, { rate: 2.8e-316 })`, where 1/rate overflows, was NaN (now 1; R gives NaN) and
  `qgamma` at such a rate NaN for a quantile below the normal range (now Infinity, as at other p, since `pgamma` is 0 at
  every finite q there); and upper tails of the order of a shape below 1e-300 lost digits on the log scale
  (`pgamma(1, 4.8e-316, { scale: 2.06, lowerTail: false, logP: true })` was 5e-9 off,
  `pgamma(1e-310, 5e-324, { lowerTail: false, logP: true })` 3e-4), so that `dgamma` did not match their differences.
- The beta and F families at a huge parameter: from a shape of about 1e299 `pbeta` was NaN far from the mass
  (`pbeta(1.5e-236, 9220.5, 2.6e301)`, now 1 as R; `pbeta(1e-307, 55.1, 6.3e307)`; and where b log(1 - x) is beyond the
  doubles, `pbeta(0.998, 55.1, 6.3e307)` and `dbeta` there), where the double-double divisions and products of the
  continued fraction overflowed in their splitting; `qbeta` was 0 after 0.8 s (`qbeta(5.9e-49, 9220.5, 2.6e301)`, now
  3.078354768366422e-298 as R) or did not return (`qbeta(8.7e-285, 1.3e304, 5.9)`, now 1; R does not converge);
  `qf(1.9e-13, 0.0885, 6e302)` did not return (now the χ² limit 4.611344535319733e-287, where R gives
  4.6113445353195029e-287), and the noncentral `qf` far out took seconds (`qf(5.4e-11, 3.7e-313, 1249, { ncp: 1.7e243 })`
  did not return; now Infinity, as R, from Chernoff bounds at the ends; from a df2 of about 1e40 the noncentral χ²
  limit, where `qf(-385.8, 1.05, 1.1e264, { ncp: 1.7e262, logP: true })` did not return (R gives Inf)); `pf` with ncp
  near the largest double was 0 in both tails (`pf(2.5e300, 1828, 0.165, { ncp: 3.7e307 })`; R gives NaN); and the
  `nbinom` upper tail far out at prob near 1e-300 is no longer NaN (`pnbinom(1e303, 641, { prob: 9e-300, lowerTail: false
  })`, 0).
- The beta and F families at a subnormal or tiny parameter: noncentral densities at a tiny ncp were NaN
  (`dbeta(1.05e-231, 0.19, 141, { ncp: 1.4e-303 })`, `dchisq(1, 1, { ncp: 1e-310 })`, `df(2.9e-257, 0.0275, 3, { ncp:
  5e-324 })`; now the central density, which they equal to the double); the log of a beta tail of the order of a
  shape below 1e-300 lost digits, so that `dbeta` did not match its differences (`pbeta(0.97, 0.13, 8.15e-322, { logP:
  true })`, now -736.93155014878607; R gives -736.93128475074695); `pbeta(1 - 6e-14, 0.97, 4.7e-307, { lowerTail:
  false })` was 1 - 5.5e-14 beside a lower tail of 1.4e-305 (now 1, as R); a subnormal `qbeta` was 5e-14 off
  (`qbeta(3.8e-277, 27.9, 1.5e299)`, now 9.585930727509766e-309 as R); and `pf(2e-323, 0.0121, Inf)` was 0 (q df1
  underflowed; now 0.01091389160021212, R gives 0).
- `qtukey` with nranges > 1 did not return where 1 - W underflows in the upper tail
  (`qtukey(1.5e-287, 3, 4.7e10, { nranges: 2, lowerTail: false })`, now 51.31849500218445; R does not converge), as the
  log of that tail was -Infinity (`ptukey(54.5, 3, Inf, { nranges: 2, lowerTail: false, logP: true })`, now
  -744.6488312090673; R gives -Inf).
- `qcauchy` with `logP` at a subnormal scale lost digits (`qcauchy(-547.5, { location: 3.5e-180, scale: 9.1e-314,
  logP: true })` was 7e-11 off; scale / π was subnormal), and was -Infinity from log p = -1420 on although the quantile
  at the smallest scales is finite down to -1454.
- `qkumar` at a shape a below 1e-300 was NaN (`qkumar(4.8e-52, 9.9e-314, 2.5)`, now 0 as extraDistr); the log of the
  lower tail of `pkumar` and `ppareto` at a subnormal shape lost digits (`pkumar(0.2, 0.42, 1.85e-317, { logP: true })`
  was 2.5e-10 off, `ppareto(318.7, { a: 1.04e-317, logP: true })` 3e-11; extraDistr gives -Inf for both).
- `dnbinom(0, size)` from a size of about 1e299 was NaN (`dnbinom(0, 2.4e301, { prob: 1 - 2.3e-11 })`, now 0 and
  -5.5037505412224715e290 on the log scale, as R).
- Noncentral χ²: from ncp = 2e290 at a tiny x, `pchisq` and `dchisq` were NaN (`pchisq(1e-308, 294, { ncp: 2.9e304
  })`, now 0 as R; on the log scale -λ/2 to the double, where R's `dchisq` gives -1.02e307 instead of -1.45e304); at a
  subnormal x with an odd last bit, the rounding of x/2 showed (2% at `pchisq(1.63e-322, 0.49, { ncp: 1 })`, 2e-6 in the
  differences of `pchisq` against `dchisq(7.02e-315, 0.5, { ncp: 24.3 })`), and below x = 2.2e-308 the log Poisson
  weights of the mixture took log Γ in double, so that `pchisq(2.1e-317, 1.2e-51, { ncp: 197 })` was 3.8e-15 above its
  value at 5.3e-296 (likewise 1.4e-15 at x = 1e-307 and df = 1.1e-261). At a huge x and a tiny ncp `pchisq` and `dchisq`
  were NaN (`dchisq(3e307, 0.5, { ncp: 2.2e-320 })`, `pchisq(4.2e301, 0.0115, { ncp: 1.5e-303 })`), and where x + ncp
  is beyond the doubles they were wrong or NaN (`pchisq(1e308, 3.3e268, { ncp: 6.9e307 })` was 0.55, not 1, and NaN or
  -Infinity above; `qchisq(-85.6, 3.3e268, { ncp: 6.9e307, logP: true })` was Infinity, not 6.939005443890441e307;
  `dchisq(1.79e308, 3, { ncp: 1e308, log: true })` was -Infinity).
- `pcauchy` and `dcauchy` where q - location overflows: the smaller tail was 0 and the log density -Infinity
  (`pcauchy(1.79e308, { location: -1.1e307, scale: 2.7e296, lowerTail: false })`, now 4.529328385253959e-13).
- `dnorm` at an sd below about 2.2e-309, where 1 / sd overflows, was NaN (`dnorm(4.85e-319, { sd: 1.7e-322 })`, now 0;
  `dnorm(30 sd, { sd })` is now 8.772626419912559e125 there).
- `qtriang` with a subnormal width returned the mode where the tail's share of its part overflowed
  (`qtriang(1.6e-8, { a: 0, b: 1.03e-316, c: 8.7e-317, lowerTail: false })`, now 1.02817096e-316).
- Quantile searches at a subnormal p: the residual F(x) / p overflowed, and the steps went astray
  (`qgamma(7.2e-317, 3.3e126, { scale: 0.136, lowerTail: false })` was 8.2e146, 1e21 times the mean; now
  4.4838914172971214e125, as R).
- `pbeta` at a subnormal x and a shape above 1e300 was NaN (`pbeta(1.5e-323, 1.4e304, 0.5)`, now 0 as R, and
  -1.0617460181147866e307 on the log scale; `pbeta(4.2e-310, 4.1e307, 1113)`, where a log x overflows, now 0).
- `pf` at a subnormal df1 was 1 in the upper tail from x = 1e301 on (`pf(1e301, 1.4e-312, 6.72, { lowerTail: false })`,
  now 1.77365978354e-311), and `qf` there did not return (`qf(1.1e-322, 1.4e-312, 6.72, { lowerTail: false })`, now
  Infinity as R); `qf` whose search stepped to Infinity, where `pf` was NaN, returned 1 after 5 s
  (`qf(-735.2, 1.25e-305, 3.3e5, { lowerTail: false, logP: true })`, now 4.63214927370753e306); the noncentral `qf` at
  a huge ncp took a second (`qf(3.97e-237, 364.4, 1.476, { ncp: 1.94e11 })`).
- `ptukey` at a subnormal q lost digits (3e-11 in the log at `ptukey(3.53e-316, 2, 486.9, { logP: true })`) and took
  20 to 50 ms a call, so that `qtukey(-726.9, 2, 486.9, { logP: true })` took 1.2 s: the lower tail is now scaled from
  q = 2^-1000 by q^((k-1) r).
- `lgamma` at a subnormal argument was Infinity (`lgamma(5e-324)`, now 744.4400719213812 as R), and with it `lbeta`
  (`lbeta(5e-324, 3)`); `lbeta(1e-310, 1e-310)` was NaN (now 714.494526008714 as R), `beta(1e-310, 1e-310)` NaN (now
  Infinity; R gives NaN).
- Densities whose linear value passed through a subnormal intermediate lost digits: `dlaplace` and `dlogis` through
  exp(-|z|) (`dlaplace(9.4863e-158, { mu: 9.4863e-158 + 4.5e-167, sigma: 6.04e-171 })` was 6e-4 off; extraDistr is
  right there), `dlogis`, `dcauchy` and `dnorm` through a subnormal scale (`dnorm(-1.59e-321, { sd: 3e-323 })` 3e-4
  off; `dcauchy(1e-10, { scale: 5e-324 })` was 0, now 1.5726597949504821e-304), `dnbinom` through size / (size + x) at
  a subnormal size (`dnbinom(57, 3.94e-315, { prob: 0.125, log: true })` was 2.4e-8 off), and `dtriang` through a
  subnormal ratio of lengths, as was the log of `ptriang` (extraDistr gives -Inf for it).
- Quantiles at a log p below -708: `qexp`, `qweibull` and `qkumar` took exp(p) on the subnormal grid
  (`qexp(-720.6, { rate: 7.4e-258, logP: true })` was 4e-14 off, `qkumar(-744.24, 1.13, 0.124, { logP: true })` 17%;
  extraDistr gives 0 for it).
- `pgeom` at a subnormal prob was 0 from x = 1e290 on (`pgeom(1e290, 5e-324)`, now 4.940656458412465e-34).
- Gamma and Poisson tails of a few subnormal ulps were 0 (`pchisq(150856.77, 172464.33)`, now 1e-323 as R; its log
  was right): the factor x^a e^-x / Γ(a + 1) underflowed before the product with the series.

## 0.15.2 - 2026-10-28

### Fixed

- Calls that did not return: `ptukey` and `qtukey` for small or huge q (`ptukey(1e-20, 200, 5)`); `qpois` for λ
  around 1e20; `qnbinom`, `qgamma`, `qchisq`, `qinvgamma`, `qbeta`, `qf` and `pf` at huge or tiny parameters;
  `pchisq` with a noncentrality parameter and a large df (`pchisq(1.1e10, 1e10, { ncp: 1e9 })`); the noncentral
  quantiles at extreme parameters. All now return in milliseconds.
- TypeErrors: `dweibull` and `pweibull` when x / scale underflows or overflows (`dweibull(1e-300, 2, { scale: 1e100 })`);
  the noncentral `qbeta` upper tail for a tiny p, also at an ordinary ncp
  (`qbeta(1.2e-270, 0.0316, 0.279, { ncp: 0.646, lowerTail: false })`); `qnbinom`, `qbeta`, `dbeta`, `dgamma`, `pf`
  and `qf` at extreme parameters.
- NaN, or values outside [0, 1], for valid arguments: `dchisq` with a noncentrality parameter and a large df;
  `pnorm` and `dnorm` when (x - mean) / sd overflows; `qlnorm`'s upper tail (`-Infinity` for `+Infinity`); the
  triangular distribution for very wide or very narrow intervals; `ppareto`'s upper tail (0 for a subnormal b / x);
  `pkumar` and `qkumar` for large b; `pinvgamma` (a positive log, `pinvgamma(3.65e-16, 35.87, { beta: 269.9, logP: true })`)
  and `dinvgamma` when beta / x underflows; `pgamma`, `pchisq`, `ppois` and `pbeta` at huge parameters.
- `qunif`'s upper tail lost digits near `max` (`qunif(3.7e-216, { min: -1, max: 0, lowerTail: false })` was 0).

- Accuracy:
  - The noncentral t, χ², F and beta distribution functions could give a larger tail an ulp or two above 1, and
    step backwards; the larger tail is now 1 minus the smaller.
  - `pbeta` lost accuracy for a large non-integer shape just below a power of 2 (relative error 1.3e-4 in the log at
    a = 2^52 - 0.5), and at tiny shapes (above 1). `pbinom`, `pnbinom` and `pf` gain from the same fixes
    (`pbinom` was 2e-15 off near the upper end).
  - Subnormal arguments and results: `pgamma` and `qgamma` (0 for `pgamma(2e-323, 0.0548, { rate: 0.045 })`),
    `qinvgamma`, `pf` and `qf`, `dlnorm` (relative error 2.8e-7), the arcsine distribution.
  - `pt` and `qt` at huge or tiny df (`qt(9.2e-16, 9e243)` was 0); `dt` and `pt` with a noncentrality parameter at
    large df (NaN from about df = 1e14); `pinvgamma` for alpha above 1e15; `pnbinom` at tiny size; `pgeom` for x
    around 1e300.
- `qbeta`'s upper tail for a tiny first shape (`qbeta(2.2e-265, 5.7e-37, 5643, { lowerTail: false })` is 0.088;
  R gives 1 with a warning), and `df` at subnormal x (R gives NaN), now differ from R; see docs/differences-from-r.md.

## 0.15.1 - 2026-10-27

### Fixed

- `pchisq` and `qchisq` with a noncentrality parameter when x λ > 4e18: the distribution function came from an
  expansion valid only far in the right tail, and gave values outside [0, 1] near the centre
  (`pchisq(3e9, 1, { ncp: 3e9 })` was -21849.97, now 0.5) and a relative error up to 3e-3 in the log of the right
  tail. It now integrates the density, to full double precision in both tails and in log scale. `qchisq` with a huge
  λ no longer takes seconds.
- `dchisq` with a noncentrality parameter when x λ > 4e18 lost digits to the difference of two rounded square roots
  (relative error 1e-8 for λ = 1e15); it is now accurate to rounding.
- `dsignrank`, `psignrank` and `qsignrank` depended on earlier calls with the same n: once the centre of the
  distribution had been evaluated, small values underflowed (`dsignrank(0, 2000, { log: true })` became `-Infinity`)
  or lost digits. Results no longer depend on the order of calls.

## 0.15.0 - 2026-10-27

### Breaking

- `lmer`, `lmerSummary`, `lmerContest` and `lmerAnova` check their options: an option of R that is not supported
  (`weights`, `offset`, `subset`, `naAction`, `control`, `start`, ...) and an unknown key are errors (they were
  ignored: `lmer(..., { weights })` fitted without weights, `{ reml: false }` fitted by REML). The logical options
  (`REML`, `joint`, `confint`, `refit`) accept booleans and numbers (0 is false); a string such as `"no"` is the
  error `argument is not interpretable as logical`.
- `lmer` throws for a response fitted exactly by the fixed effects (a constant response, or as many fixed effects
  as observations) and for a random-effects term without columns (`(0 | g)`), which it fitted before.

### Fixed

- `lmer` could stop at a local minimum of the criterion (crossed groups without a fixed intercept, where one term
  takes the place of the intercept), with a higher criterion than the model without that term. The fit now compares
  its result with the boundary points where one term is removed and continues from a lower one. lmerTest's tests and
  the model comparisons follow.
- The names of `lmer`'s fixed effects follow the formula without the random-effects terms, as lme4's do:
  `y ~ (z | g) + x * z` has `x:z` (it was `z:x`), and the rows of `lmerAnova`'s tables follow.
- `lmer` failed ("did not converge") for a response with a large mean (1e6 and more): the fit now works with the
  response minus its least-squares fit on the fixed effects, which gives the same model without the cancellation.
- `lmer(..., { REML: 0 })` reports `REML: false` (it was `0`).
- `glm`: the warning `NaNs produced` when a step makes a mean negative under a family whose deviance takes the
  logarithm of y/μ (Poisson, quasi-Poisson and Gamma with the inverse link, for example), before `step size truncated
  due to divergence`, as in R; the deviance of `quasi` with variance `"mu^2"` for a negative response follows R's.

## 0.14.0 - 2026-10-27

### Added

- **Tests for linear mixed models** (area `@numero-uno-jpn/rstats/mixed`), as lmerTest 3.2.1 and lme4 give them:
  - `lmerSummary(fit)`: the coefficient table with Satterthwaite's degrees of freedom, t values and p-values
    (`summary()` of a `lmerTest::lmer` fit).
  - `lmerContest(fit, L, { joint, rhs, confint, level })`: t-tests of contrasts with confidence intervals, and joint
    F-tests (`lmerTest::contest`).
  - `lmerAnova(fit, { type })`: the Type III (default), II and I ANOVA tables with Satterthwaite's F-tests
    (`anova()` of a lmerTest fit), with lmerTest's hypothesis matrices (and their rounding) and its "Missing cells"
    message.
  - `lmerAnova([fit1, fit2, ...], { refit, names })`: likelihood-ratio comparison of fits (lme4's `anova()`), REML
    fits refitted by maximum likelihood.
  The degrees of freedom use exact (analytic) derivatives at the exact optimum and agree with references computed
  in 128-bit arithmetic to about 1e-13; lmerTest differentiates numerically at lme4's approximate optimum, so its
  values differ in about the 4th to 8th significant digit (see docs/differences-from-r.md). A summary takes about
  0.05 s for a fit with 5000 groups. Kenward-Roger, `ranova`, `ls_means` and `step` are not included.
- `lmer` accepts `contr.poly` among the `contrasts` of the fixed effects.

## 0.13.0 - 2026-10-27

### Breaking

Results change where they now follow R (details under Fixed):

- Numeric group labels with the same 15-digit text form one group (`table`, `tapply`, `split`, `aggregate`, the
  tests' (x, g) forms and others), and numeric level names are written as R writes them ("1e+15").
- `beta` and `lbeta` return NaN for a negative argument.
- `kappa` without `exact` no longer throws for the norms "F", "M" and "2" through the triangular factor (it uses
  the 1-norm, as R does), a lower-case "i" there gives the 1-norm estimate, and `qr(x, { lapack: true }).qraux` has
  min(n, p) elements.
- Several functions throw R's errors for arguments they used to accept (`optimize`/`uniroot` with infinite ends,
  `tabulate` with a negative `nbins`, `pretty` with a negative `n`, `approx` with `f` outside [0, 1], `cut` of data
  without a finite range).

### Added

- `prcomp` options `rank` and `tol` (R's `rank.` and `tol`): `rotation` and `x` keep only the first components;
  `sdev` keeps all of them, as in R.
- `factanal` option `scores` (`"regression"` or `"Bartlett"`) and the `scores` of the result.

### Fixed

Differences from R found by an external check of 0.11.1 against R (4057 cases) and confirmed with R 4.5.2:

- `optimize` never returned when an end of the interval was infinite; it and `uniroot` now fail with R's
  `invalid 'xmin' value` / `invalid 'xmax' value`.
- `eigen` of a nonsymmetric matrix now balances it first, as LAPACK's dgeev does: badly scaled matrices lost most of
  their accuracy (eigenvalues of [[1, 1e8, 0], [1e-8, 1, 1e6], [0, 1e-6, 2]] were 2.635, 1.714, -0.348 instead of
  2.802, 1.445, -0.247).
- `sum`, `prod`, `cumsum`, `cumprod`, `mean` (also trimmed), `median` and `weightedMean` gave NaN when a running
  sum or product passed the double range; they now give R's values (R accumulates in long double), for example
  `mean([1e308, 1e308, 1e308])` = 1e308 and `prod([1e-308, 1e-10, 1e10])` = 1e-308.
- Numbers as group labels (`table`, `tapply`, `split`, `aggregate`, the (x, g) forms of the k-sample tests and
  multiple comparisons, survival strata, `aovEz`, `mauchlyTest` and others) are grouped by their 15-digit text, as
  R's `factor()` does: 0.1 + 0.2 and 0.3 are one group, and so are 1e15 and 1e15 + 1. A level's value is the
  smallest of its values; numeric level names are written as R writes them ("1e+15"). **Results for such labels
  change.**
- Gamma and chi-squared distributions with an infinite shape (`qgamma(p, Inf)` gave 1, `pgamma(Inf, Inf)` NaN).
  Where R itself gives NaN (0 < q/scale < 1) the library gives the limit; see docs/differences-from-r.md.
- `tTest` with `varEqual: true` accepts a sample of size 1, as R does.
- `glm` accepts every named link in every family, as R does (`poisson` with `"inverse"`, `binomial` with
  `"identity"`, ...), with R's errors for links that fail (`Value 1.1 out of range (0, 1)`) or are unknown.
- `cut` drops NaN among the breaks and gives R's errors for data without a finite range.
- `cor` and `cov` of fewer than 2 observations are NaN, the diagonal included.
- `dbinom` with `size` Inf is 0 (1 at x = 0 for prob 0), as in R 4.5.
- `beta` and `lbeta` with a negative argument are NaN, as in R (they gave the analytic continuation).
- `qr` with `lapack: true` returns `qraux` with min(n, p) elements.
- `kappa` estimates: through the triangular factor, every norm other than "I" gives the 1-norm estimate (R warns),
  instead of an error for "F", "M" and "2"; with `method: "direct"` other norms are R's error.
- `dbeta` with a shape of 1 is exact (`dbeta(x, 1, 1, { log: true })` is 0).
- `findInterval` with fewer than 2 break points, `tabulate` with a fractional or invalid `nbins`, `pretty` with a
  negative or fractional `n` or invalid `minN`, `mad` with `low`/`high` and missing values, and `approx` with `f`
  outside [0, 1]: R's values and errors.

## 0.12.0 - 2026-10-27

### Added

- **Linear mixed models:** `lmer`, lme4's `lmer()`, in a new area `@numero-uno-jpn/rstats/mixed` (`dist/mixed.js` on a
  CDN). It is not in the main entry point or the single-file bundle `dist/rstats.js` while it is new. REML (default)
  and maximum likelihood; random-effects terms `(x | g)` and `(x || g)`, crossed factors, `a:b` and nested `a/b`
  grouping, the fixed-effects part coded as in `lm` (`contrasts`, `levels`). The result has the quantities of
  `fixef`, `coef(summary())` (estimates, standard errors, t values; p-values come later), `vcov`, `sigma`,
  `VarCorr`, `ranef`, `fitted`, `residuals`, `logLik`, `AIC`, `BIC`, `deviance`, `REMLcrit` and `isSingular`, with
  lme4's checks, messages and warnings. Implemented from Bates, Mächler, Bolker and Walker (2015) with a sparse
  Cholesky factorisation and the analytic gradient of the profiled criterion; the estimates are the exact optimum
  (references at the optimum in 128-bit arithmetic, matched within 1e-9 and the log-likelihood within 1e-12), which
  lme4's optimiser approaches to its own tolerances, so lme4's variance components differ in about the 5th to 9th
  significant digit. A fit with 5000 subjects and correlated random slopes takes under a second (lme4: 0.35 s);
  see docs/performance.md and docs/differences-from-r.md.

### Fixed

Six differences from R in the formula functions, found by an external check of 471 formula cases against R and
confirmed with R 4.5.2:

- `modelMatrix` made all-zero columns for a value of a string column that occurs only in rows dropped for a missing
  value (`y ~ A` with `A = "c"` only where `y` is missing gave a column `Ac`; `y ~ A * B` gave 9 columns instead of
  4). A string column is now a factor of the rows kept, as R's; a column with `levels` given still keeps its unused
  levels in `modelMatrix`, as an R factor does. **The model matrices of such data change.**
- `lm`, `aov` (and `lmer`) threw "contrasts can be applied only to factors with 2 or more levels" for a boolean
  column with one value in the rows used. Booleans are now always coded with the levels FALSE and TRUE in model
  matrices, as R codes logicals: the column is aliased (coefficient `NaN`, R's `NA`). Grouping by a boolean (the
  formula forms of the tests) still uses the values present.
- `1 * B`, `1/B`, `0 * B` and other `*`, `/` and `%in%` whose left operand expands to no terms gave the terms of the
  right operand; R gives none (`B * 1` still gives `B`).
- `^` with a non-integer power was an error; R truncates it (`(A + B)^2.5` is `(A + B)^2`).
- `contrasts` naming a variable that is not in the formula is now warned about (`variable 'B' is absent, its
  contrast will be ignored`), in `modelMatrix`, `lm`, `aov` (where a variable only inside `Error()` is absent) and
  `lmer`; a numeric variable is an error (`contrasts apply only to factors`). Both were ignored silently.
- `aggregate("y ~ A:B", ...)`, `"y ~ A*B"`, `"y ~ ."` and `"y ~ 1"` were errors; as in R, the grouping variables are
  all the variables of the right-hand side, whatever its operators (`y ~ 1`: one row).

### Changed

- docs/differences-from-r.md: the "Not supported" list no longer lists the formula interfaces of the tests, `lm`
  and `aov`, which are supported since 0.10.0 and 0.11.0.

## 0.11.1 - 2026-10-26

Documentation only; the code is the same as in 0.11.0.

### Added

- The [API reference](https://numero-uno-jpn.github.io/rStats.js/api/) is published on GitHub Pages, built from
  each release: a front page, the functions grouped by subject, every result field documented, and an example for
  every function (the examples are run by the tests, which found and fixed wrong values in eight of the older ones).
- [docs/r-functions.md](docs/r-functions.md) (and [docs/ja/r-functions.md](docs/ja/r-functions.md)): the R function
  that each rStats.js function corresponds to, with a one-line description, generated from the doc comments.
- The performance page is remeasured on 0.11.0, with R's times alongside.

## 0.11.0 - 2026-10-26

### Added

- Data handling, for "missing values → groups → test" without hand work:
  - formula forms of the tests: `tTest("y ~ g", data)` (also `"y ~ 1"` and `"Pair(a, b) ~ 1"`), `wilcoxTest`,
    `varTest`, `ansariTest`, `moodTest`, `ksTest`, `kruskalTest`, `flignerTest`, `bartlettTest`, `onewayTest`
    (several factors as their interaction), `friedmanTest` and `quadeTest` (`"y ~ w | b"`), `corTest("~ x + y",
    data)`, with R's handling of missing values, levels and messages;
  - `completeCases` (`complete.cases`) and `naOmit` (`na.omit`);
  - `tapply`, `split` (a `Map` in R's order) and `aggregate` (formula and data-frame forms);
  - `merge` (R's row order, including its order of duplicated keys), `subset`, and `rbind` / `cbind` of data
    frames (the matrix forms are unchanged);
  - `fromRows` and `toRows`: data frames from arrays of row objects (JSON, parsed CSV) and back;
  - `pivotLonger` and `pivotWider` (tidyr's `pivot_longer` and `pivot_wider`): wide and long formats, with
    `.value`, `namesSep`, `namesPattern`, `valuesFill` and `valuesFn`.
- [docs/guide-for-js-developers.md](docs/guide-for-js-developers.md) (and its Japanese translation): R's way of
  writing an analysis explained for JavaScript developers, with a worked example that the tests run.

### Changed

- The tests with a formula form import the formula and model-frame code: `tTest` alone is 24.9 KB gzipped (was
  21.4 KB), `wilcoxTest` 12.1 KB (was 8.6 KB). Everything together is 185.8 KB.

## 0.10.0 - 2026-10-26

### Added

- Model formulas: `lm(formula, data)` and `aov(formula, data)` take an R formula string and a data frame (an
  object of columns; strings and booleans are factors), besides the existing matrix and group forms. Formulas
  support `+`, `-`, `*`, `/`, `:`, `%in%`, `^`, `.`, `0`/`1` and parentheses, with R's term order, labels and
  coding (contrasts or indicators by R's rule, the first factor coded by indicators without an intercept), the
  contrasts `contr.treatment`, `contr.sum` and `contr.helmert`, a `levels` option and weights. `modelMatrix`
  returns R's `model.matrix` with the attributes of `terms()`.
- `anova` (`anova.lm`): the sequential table of a fit and the comparison of several fits; `aovSummary`
  (`summary(aov(...))`).
- `aov` with an `Error()` term: the error strata and their tables, as R's multistratum `aov`.
- `Anova` (`car::Anova` for linear models): type II and type III tests.
- `aovEz` (`afex::aov_ez`): repeated-measures, between-subjects and mixed designs from long data, with car's
  univariate tests, the Greenhouse-Geisser and Huynh-Feldt corrections, Mauchly's tests, generalized and partial
  eta squared (`es`, `observed`), types II and III, and afex's aggregation and checks.
- `mauchlyTest` (`mauchly.test`) for the responses of several measurements per subject, with `group`, `M`, `X`
  and `idata`.
- The fits are computed in double-double where R's QR decomposition loses digits (a mean of 1e6: R's
  coefficients are off by up to 1.5e-11); every table agrees with R to 1e-12 or with exact rational values.
- Effect sizes (effectsize): `cohensD` and `hedgesG` (one sample, two samples pooled or not, paired), and
  `etaSquared` (partial, non-partial, generalized), `omegaSquared` and `epsilonSquared` of `anova` and `Anova`
  tables, with confidence intervals. The limits are the exact solutions; effectsize's optimiser leaves them about
  1e-9 (up to 3e-3) off.
- Power calculations: `powerTTest`, `powerPropTest`, `powerAnovaTest` (R's `power.*.test`) and pwr's `pwrTTest`,
  `pwrT2nTest`, `pwr2pTest`, `pwr2p2nTest`, `pwrPTest`, `pwrNormTest`, `pwrRTest`, `pwrChisqTest`, `pwrAnovaTest`,
  `pwrF2Test` with `esH`, `esW1`, `esW2` and `cohenES`. Give the quantity to solve for as `null`; it is found with R's
  own `uniroot` calls, with accurate noncentral distributions (R's noncentral t and F are not: computed powers
  differ from R's by up to 3e-8).

- More tests: `leveneTest` (car), `propTrendTest` (`prop.trend.test`), `jonckheereTest` (DescTools' and clinfun's
  variants), `cochranQTest` (DescTools), and nortest's `adTest`, `lillieTest`, `cvmTest`, `sfTest`, `pearsonTest`.
- Effect sizes of repeated-measures designs: `etaSquared`, `omegaSquared`, `epsilonSquared` of `aov` fits with
  `Error()` and of `aovEz` results, with exact intervals.
- Multiple comparisons: PMCMRplus's `dscfAllPairsTest` (Steel-Dwass), `kwAllPairsDunnTest`, `kwManyOneDunnTest`, `manyOneUTest` (Steel's many-one rank test),
  `dunnettTest`, `gamesHowellTest`, `tukeyTest` and `steelTest` (its errors); dunn.test's `dunnTest`; multcomp's
  Dunnett comparisons (`glhtDunnett`). Dunnett-type probabilities are computed exactly by a one-dimensional integral
  (R's mvtnorm integration is randomised and about 1e-3 accurate); studentized-range p-values are R's to full
  precision (R's `ptukey` has about 8 digits).
- Survival analysis: `survdiff` (log-rank, G-rho family) and `survfit` (Kaplan-Meier with its intervals and median).
- `coxph` (Cox regression, survival's `coxph` for right-censored data with a covariate matrix): Efron and Breslow
  ties, case weights, strata, starting values, R's Newton-Raphson iterations and warnings, and the summary's
  coefficient table, intervals and the likelihood-ratio, score and Wald tests.
- Agreement and reliability: `kappa2`, `kappamFleiss`, `icc` (irr), `cronbachAlpha`, `partialR` (psych).
- `schur` (real Schur decomposition, `Matrix::Schur`) and `expm` (the matrix exponential, expm's `Higham08.b`,
  `Higham08`, `Pade`, `Taylor`, `PadeO` and `TaylorO` with `order`).
- `factanal` (maximum-likelihood factor analysis with varimax and promax rotations), on `optim`'s L-BFGS-B.
- `omega` (McDonald's ω, psych's `omega`): minres factor analysis, varimax and oblimin rotations, the
  Schmid-Leiman transformation, ω_h, ω_t, ω_lim, α, G6, ECV and the group omegas.
- `polychor` and `polyserial` (polycor's two-step estimates) and `pbvnorm` (bivariate normal rectangle
  probabilities, Genz's method). With `{ ML, stdErr }`, the maximum-likelihood estimates (correlation and
  thresholds) and the standard errors with polycor's chi-squared statistics, at the exact maximum of the likelihood
  (R's optimisers stop up to 1e-3 short of it, and fail on some strongly associated tables).
- `optim` with Nelder-Mead, BFGS, CG, L-BFGS-B (a port of the Netlib code), SANN and Brent, following R's iterations
  (the same evaluation counts), and `optimHess`.

### Fixed

- `pchisq` and `pf` with a huge noncentrality (above about 1e12) far from the quantile returned wrong values or NaN;
  a Chernoff bound now returns 0 and 1 there.


## 0.9.0 - 2026-10-25

### Added

- `glm` (R's `glm` with a matrix interface): generalized linear models fitted by iteratively
  reweighted least squares, with every family of R's `stats` (`gaussian`, `binomial`,
  `quasibinomial`, `poisson`, `quasipoisson`, `Gamma`, `inverse.gaussian`, `quasi` with its five
  variance functions) and every link each accepts, power links (`{ power: lambda }`), prior weights,
  an offset, starting values, `epsilon`, `maxit` and a model without intercept. A binomial response
  can be rows of (successes, failures). The result has the coefficients (NaN for aliased columns),
  fitted values, deviance, null deviance, AIC, degrees of freedom, iterations, `converged`,
  `boundary`, and R's warnings as strings in `warnings`.
- `glmSummary` (`summary.glm`): dispersion, coefficient table with z or t tests, unscaled and scaled
  covariance; `glmResiduals` (deviance, Pearson, working, response); `glmHatvalues`,
  `glmRstandard`, `glmCooksDistance`; `glmPredict` on the link or response scale with standard
  errors, for the data or new rows (with their offset).
- `glmConfint`: profile likelihood confidence intervals (likelihood ratio or Rao score), with the
  exact limits where R's `confint` interpolates a spline (R is up to 4.5e-4 standard errors from
  them); see [docs/differences-from-r.md](docs/differences-from-r.md#design-choice-generalized-linear-models).
- `glmAnova` (`anova.glm`): the sequential analysis of deviance of one fit (each column of `x` a
  term) and the comparison of several fits, with the `"Chisq"`/`"LRT"`, `"Rao"`, `"F"` and `"Cp"`
  tests and R 4.4's default test.
- Together they add 7.8 KB gzipped to everything (122.2 → 130.0 KB); `glm` with `glmSummary` alone
  is 27.2 KB, with all its methods 39.2 KB.

## 0.8.0 - 2026-10-25

### Added

- `RNGkind({ kind, sampleKind })` (R's `RNGkind()`): the `"L'Ecuyer-CMRG"` generator (L'Ecuyer's
  MRG32k3a) besides R's default Mersenne-Twister, and `sampleKind: "Rounding"`, the `sample` of R
  before 3.6.0 (affects `sample`, `sampleInt` and `rwilcox`), with R's streams after the same seed.
  As in R, changing the kind in the middle of a stream seeds the new generator from the next
  uniform, and the call returns the previous kinds. R's `set.seed(seed, kind, sample.kind)` is
  `RNGkind({ kind, sampleKind })` followed by `setSeed(seed)`.
- `nextRNGStream` and `nextRNGSubStream` (R's `parallel::nextRNGStream()` and
  `nextRNGSubStream()`): the L'Ecuyer-CMRG state advanced by 2^127 or 2^76 steps, for independent
  streams in parallel work.
- `getRandomSeed` and `setRandomSeed` handle every supported combination in R's `.Random.seed`
  format (kind code `10403`, `403` with Rounding, `10407` for L'Ecuyer-CMRG with 6 seeds).
- `brunnerMunzelTest` (`lawstat::brunner.munzel.test()`): the Brunner-Munzel test for the relative
  effect P(X < Y) + P(X = Y)/2 of two samples, with its interval. The interval is set with
  `confLevel` (lawstat's `alpha = 1 - confLevel`); small p-values are computed from the upper tail
  directly, where lawstat's 1 − P loses them. It adds 0.4 KB gzipped to everything (121.8 → 122.2
  KB with the speed-up below).

### Changed

- `sampleInt` accepts n up to 4.5e15, as R (before: less than 2^31), when sampling with
  replacement or with a size of at most n / 2 (`sampleInt(1e10, { size: 3 })`); weighted sampling and
  sampling more than half without replacement still need n < 2^31. Uniform integers above 2^47 are
  built from random bits without rounding.
- Bundle size: `setSeed` with `rnorm` is unchanged (1.7 KB gzipped); `sampleInt` grows from 1.9 to
  2.1 KB and `getRandomSeed` with `setRandomSeed` from 1.0 to 1.5 KB (they read L'Ecuyer-CMRG
  states). The new generator is only included with `RNGkind`, `setRandomSeed` or the stream
  functions. Everything together grows from 119.6 to 120.9 KB.

- Speed: the incomplete beta function with both parameters large (ab/(a + b) >= 25, x near the
  mean) uses Temme's uniform asymptotic expansion, in constant time (about 1 µs):
  `pbeta(0.5, 1e6, 1e6)` becomes about 245 times faster and `pbinom(n/2, n, 0.5)` with n = 1e6
  about 170 times. The continued fraction of the incomplete beta function runs without array
  allocations (bit-identical results, about twice as fast), and Loader's deviance, `dbeta` and the
  prefactors leave out double-double steps whose rounding an error bound shows to be negligible.
  On typical inputs (`npm run bench`, Apple M1): `pbeta` 1.6, `dbeta` 2.0, `pt` 1.7, `dbinom` 2.1,
  `pf` 1.7, `qbeta` 1.8 and `qgamma` 1.3 times faster (see [docs/performance.md](docs/performance.md)).
  Accuracy is unchanged: all tests pass with the same tolerances, and new mpmath fixtures cover
  the large-parameter region.
- Bundle size: the expansion and the allocation-free loop add about 3.6 KB gzipped to everything
  that uses the incomplete beta function (`qbeta` 18.5 → 22.1 KB, `pt` and `qt` 25.5 → 29.4 KB,
  `tTest` 16.7 → 20.3 KB, everything 115.4 → 119.6 KB).
- Speed: the incomplete beta function with one parameter large and the other small (a >= 15,
  b <= 40, x in the bulk) uses DiDonato and Morris's asymptotic expansion (TOMS 708, eq. 9, in the
  form of Boost.Math's `beta_small_b_large_a_series`) where it used the continued fraction, whose
  length stops growing with a but which took 30 to 170 double-double steps there. This covers `pt`
  and `pf` with large degrees of freedom, `pbeta(x, 1e6, 10)` and `pbinom` with x near 0 or n:
  `pt(1.5, 1e6)` becomes 12 times faster, `pbeta(1 - b/(a + b), 1e10, 0.5)` 31 times,
  `pf(3, 1, 1e5)` 14 times, `pbeta(1 - b/(a + b), 1e6, 10)` 1.4 times, and `pt` over t ~ N(0, 3²)
  takes about the same time for every df from 1e5 to 1e15 (5 to 9 times faster); `qt`, `qbeta`,
  `qf` and `qbinom` there become about 2 times faster (see [docs/performance.md](docs/performance.md)).
  Its cases are within 1.2e-15 of mpmath and Rmpfr references, as the continued fraction was; new
  mpmath fixtures cover a from 15 to 1e10 and b from 0.1 to 40.
- Bundle size: the expansion adds 0.8 to 1.1 KB gzipped (`pt` and `qt` 29.4 → 30.3 KB, `qbeta`
  22.1 → 23.2 KB, `tTest` 20.3 → 21.4 KB, everything 120.9 → 121.8 KB).

### Fixed

- Weighted sampling with replacement by Walker's alias method (more than 200 likely candidates)
  compares in the same way as R (t + u against q[t] + t), so that rounding cannot pick a different
  candidate in rare cases.
- The log of the larger tail of the incomplete beta function for x (or 1 − x) in the subnormal
  range: `pbeta(1e-308, 1, 1e8, lowerTail: false, logP: true)` was off by 4.7e-14, as R's value
  still is (now 1.8e-15).
- `pt` and `pf` with degrees of freedom above about 1e21 (the continued fraction in the frame of the
  large parameter, now replaced by the expansion for large a): `pt(0.001, 1e22, lowerTail: false)`
  was 1.19 and `pt(0.01, 1e25)` off by 2.6e-4; with degrees of freedom from about 1e153 on, `pt` and
  `pf` returned NaN (`pt(1, 1e160)`, `pf(2, 3, 1e160)`). `pt` now agrees with its normal limit to
  5e-16 for |t| up to 31.6 (beyond, where the tail is below 1e-218, the NaN remains for df from
  1e153 on).

## 0.7.0 - 2026-10-25

### Added

- `ansariTest`: `confInt` and `confLevel` (R's `conf.int = TRUE`), the confidence interval for the
  ratio of scales and its estimate, exact and by the normal approximation.
- `chisqTest` and `fisherTest`: `simulatePValue` and `B` (R's `simulate.p.value`, default 2000),
  with Monte Carlo p-values from the random stream of `setSeed`, the same as R's after `set.seed()`.
- `chisqTest(x, y, options)` with two factor vectors (arrays of labels; `null` for missing values):
  the test of independence in their table, with the levels in `rowLevels` and `colLevels`.
- `r2dtable` (random two-way tables with given margins, Patefield's algorithm), with R's random
  stream.
- `log1pmx`, `lgamma1p`, `log1mexp` and `log1pexp`, the log1p-type functions of R's C API
  (Rmath.h), checked against correctly rounded values.

### Changed

- With ties and `exact` unset, R's `ansari.test(conf.int = TRUE)` fails ("object 'cint' not
  found"); `ansariTest` returns the normal-approximation interval there (see
  [docs/differences-from-r.md](docs/differences-from-r.md)).
- Bundle size: `chisqTest` now includes the random number generator, `sample` and `r2dtable`;
  the `tests` entry grows from 59.4 KB to 65.2 KB gzipped, `fisherTest` alone from 13.8 KB to
  15.4 KB, and everything from 112.4 KB to 115.4 KB.

## 0.6.1 - 2026-10-24

The first release of the 0.6 series on npm. A `v0.6.0` tag was pushed to GitHub earlier the same
day but never published to npm and has been withdrawn; use 0.6.1.

### Added

- Everything jStat offers, with R's names and defaults, and a migration guide
  ([docs/migrating-from-jstat.md](docs/migrating-from-jstat.md)) whose replacements are checked
  against jStat itself (`test/jstat-replacement.test.ts`):
  - descriptive statistics (`@numero-uno-jpn/rstats/descriptive`): `sum`, `prod`, `mean` (with `trim`),
    `weightedMean`, `variance` (R's `var`), `sd`, `median`, `range`, `cumsum`, `cumprod`, `cummax`,
    `cummin`, `diff`, `quantile` (all nine types), `IQR`, `fivenum`, `mad`, `rank`, `cov` and `cor`
    for vectors and matrices (Pearson, Kendall, Spearman, with `use`), `tabulate`, `table`, `unique`,
    `cut`, `findInterval`, `pretty`, `hist`, `ecdf`, `scale`, and `skewness`, `kurtosis` (e1071),
    `geometricMean`, `modes`, `meanAD`, `cv` (DescTools); sums in double-double;
  - matrix arithmetic: `matMul`, `add`, `subtract`, `multiply`, `divide`, `outer`, `t`, `diag`,
    `cbind`, `rbind`, `matrix`, `kronecker`, `seq`, and `lu` (`Matrix::lu`) and `prcomp`;
  - hypothesis tests: `binomTest`, `poissonTest`, `propTest`, `mcnemarTest`, `varTest`,
    `bartlettTest`, `kruskalTest`, `friedmanTest`, `quadeTest`, `flignerTest`, `moodTest`,
    `onewayTest`, `shapiroTest`, `mantelhaenTest`, `ansariTest`, `ksTest`, `pairwiseTTest`,
    `pairwiseWilcoxTest`, `pairwisePropTest`, `aov` (one way), `TukeyHSD` and `zTest` (BSDA);
  - linear models: `lm` with a matrix interface and the quantities of `summary.lm`, `confint`,
    `predict`;
  - numerical methods (`@numero-uno-jpn/rstats/numerics`): `integrate`, `optimize`, `uniroot` (with
    `extendInt`), `approx`, `spline`, `splinefun`, `splinefunH`, `barylag` (pracma),
    `hermiteInterp`, `ode` (fixed-step, deSolve), `grad`, `jacobian`, `hessian` (numDeriv);
  - distributions outside base R with extraDistr's names: `invgamma`, `kumar`, `pareto`, `triang`,
    `laplace`, and `arcsine` (d/p/q/r), and `distSummary` (mean, variance, sd, median, mode,
    skewness, kurtosis) for 23 distributions (all but signrank, wilcox and tukey);
  - special functions: `gammainc`, `erfinv`, `erfcinv`, `perm`.
- Subpath exports and per-area CDN files: `@numero-uno-jpn/rstats/distributions`, `/tests`, `/linalg`,
  `/descriptive`, `/numerics`, `/special` (`dist/<area>.js`, with shared code split out).
- `choose`, `lchoose`, `factorial` and `lfactorial`, for any real `n` (and `x`).
- `digamma`, `trigamma` and `psigamma` (derivatives up to 100, negative arguments by
  reflection; unlike R, also for x < 0 with deriv ≥ 6).
- `besselI`, `besselK` (with `exponScaled`, R's `expon.scaled`), `besselJ` and `besselY` for any
  real order, ported from Boost.Math.
- The option `rCompatible` of `choose`, `lchoose`, `trigamma` and `psigamma` (type
  `RCompatibleOptions`): by default they follow R at its edge cases (n near an integer in
  `choose`, infinite arguments); `rCompatible: false` returns the mathematical values there.
- `erf` and `erfc`, which R lacks (checked against mpmath). `erfc` is now accurate in the far tail:
  it forms exp(-x^2) from an exact x^2 and no longer flushes subnormal results to 0.
- `dmultinom`, as a product of binomial probabilities (accurate for large counts).
- The new functions are checked against R 4.5.2, and against mpmath (100 to 800 digits) where R
  is inaccurate or fails (docs/differences-from-r.md).

### Changed

- Code that followed the GPL sources of R (and of BSDA, for `zTest`) too closely was re-implemented independently, so that the
  package stays MIT licensed: `propTest`, the two-sided p-values of `poissonTest` and `binomTest`,
  the exact 2 × 2 parts of `mantelhaenTest` and `fisherTest`, the intervals of `wilcoxTest`,
  `zTest`, `approx`, `spline`, `splinefun`, `splinefunH`, `uniroot`, `seq`, `pretty`, `hist` and
  `quantile`.
- `uniroot`'s zero finder is now a port of netlib's `zeroin.f` (public domain).
- **Type change:** `fStatistic` and `fPValue` of `lm`'s result are optional; they are absent for a
  model with nothing beyond the intercept, as `summary.lm` has no `fstatistic` there.
- The error messages of `grad`, `jacobian`, `hessian` and `zTest` are worded differently.

### Fixed

- `lbeta` and `beta` with an argument of 2^52 or more: `lbeta(1e17, 31)` was off by 20 and
  `lbeta(1e100, 31)` returned 0.92 instead of -7063.

- Accuracy of the incomplete beta function behind `pbeta`, `pt`, `pf`, `pbinom` and `pnbinom`
  (checked against mpmath). The 15 `pnbinom` cases that were excluded as known accuracy
  problems now pass:
  - results near 1e-308 kept their exponent only to double precision (up to 1.2e-13 relative);
  - the continued fraction rounded a + b, losing the digits of a small b (up to 6e-11 relative,
    e.g. `pnbinom(1e8, 0.01, mu = 1e4)`).
- With parameters of 2^52 or more the continued fraction stopped advancing its coefficients, and
  a result could pass through a subnormal intermediate: `pnbinom` with q around 1e17 was off by
  up to 1e-3 relative, and returned NaN in some cases.
- `pgamma` and `ppois` with a shape (or lambda) above about 1e6, 5 to 40 standard deviations below
  the mean (lower tail of `pgamma`, upper tail of `ppois`): off by up to 2e-14 relative, now 2.7e-15.
  The series is summed in double-double there, which makes those calls about 9 times slower.
- `pchisq` and `pbeta` with `ncp` around 1000 in the far tails: off by up to 1.4e-13 relative, now
  below 5e-15 (the terms of the Poisson mixture are corrected to the exact shape a + j).
- Fixed since the withdrawn `v0.6.0` tag:
  - `propTest` with missing groups and with `p`; `pairwisePropTest` with missing groups (dropped and
    the rest renumbered, as in R);
  - `uniroot` when `f` returns a non-finite value;
  - default number of points and range of `spline`, now taken from the regularized x;
  - the third derivative of `splinefunH` and of `splinefun` with `method: "monoH.FC"` is now the
    exact one; R returns h times it on an interval of width h (see docs/differences-from-r.md);
  - `lm` with weights of 0 (those rows are left out of the fit, all zero is an error) and with an
    intercept-only model (R² = 0 and no F test, as in R);
  - `optimize` with `lower >= upper` is now an error, as in R;
  - a non-integer `deriv` (`splinefun`, `splinefunH`) is truncated and non-integer lengths (`n`)
    are rounded up, as in R;
  - `barylag` with duplicate nodes; `lu` forms its multipliers as LAPACK does;
  - `TukeyHSD` comparison names (labels, or positions in the list; groups without data left out);
  - `kruskalTest` and `flignerTest` with an empty group, `mcnemarTest` with different numbers of
    levels in x and y, `bartlettTest` with infinite values, `poissonTest` with zero counts and
    zero `T` or `r`, all now as in R;
  - accuracy of `besselK` and `besselI` for orders near 2.5, the arcsine distribution near its
    upper end, `gammainc` for large a, `perm` (overflow and non-integer k), the `distSummary` kurtosis of
    `lnorm` for small sdlog, `psigamma` for large x, `beta` for huge a, and `choose` for
    non-integer n;
  - `pretty` no longer overflows for huge ranges.

## 0.5.0 - 2026-10-21

First public version.

### Included

- Special functions: `gamma`, `lgamma`, `beta`, `lbeta`.
- d/p/q functions with `lowerTail` and `logP` for the normal, t, chi-squared, F, beta, gamma,
  binomial, Poisson, uniform, exponential, log-normal, logistic, Cauchy, Weibull, geometric,
  negative binomial, hypergeometric, Wilcoxon signed rank and rank sum, and studentized range
  distributions, and the non-central chi-squared, t, F and beta (`ncp`).
- Random numbers that reproduce R's `set.seed()` streams: `setSeed`, `getRandomSeed`,
  `setRandomSeed`, 20 `r*` functions, `sample` and `sampleInt`.
- Hypothesis tests returning R's `htest` fields as plain objects: `tTest`, `chisqTest`,
  `fisherTest` (including r × c tables), `wilcoxTest` (exact and normal approximation, with
  confidence intervals), `cor`, `corTest` and `pAdjust`.
- Linear algebra on matrices given as arrays of rows: `crossprod`, `tcrossprod`, `norm`,
  `backsolve`, `forwardsolve`, `chol`, `chol2inv`, `qr` (R's default limited pivoting and the
  LAPACK variant) with `qrQ`, `qrR`, `qrX`, `qrCoef`, `qrQy`, `qrQty`, `qrResid`, `qrFitted`,
  `qrSolve`, `solve`, `det`, `determinant`, `rcond`, `kappa`, `svd`, `eigen` (symmetric and
  general, including complex eigenvalues) and `ginv`.

### Conventions

- Indices are 0-based, matching JavaScript arrays: `sampleInt(n)` returns integers in `0..n-1`
  (R's `sample.int()` minus 1, from the same random stream), and the `pivot` of `qr()` and of
  `chol(x, { pivot: true })` is 0-based.
- Errors are thrown with English messages, and the class tells the kind of problem: `TypeError`
  for wrong types or shapes, `RangeError` for values out of range, and `Error` for numerical
  failures (singular matrix, not positive definite, no convergence, data essentially constant).
- A single-file minified ES module, `dist/rstats.js`, for loading from a CDN; release tags contain
  the build output so that jsDelivr can serve it from GitHub.
- ESM only, no dependencies, tree-shakable. Requires Node.js 22 or later (or another ES2022
  environment).
