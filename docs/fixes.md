# All fixes

English | [日本語](ja/fixes.md)

Every fault found in a released version from 1.44.1 on, also the ones found by the project itself and those that touch
no result: what was wrong, how serious it was (high: a wrong number returned without warning; medium: a wrong error or a
missing warning; low: the rest), the version that fixed it and how it was found. "Since" is the first version with the
fault when known. The wrong results alone, by area and with their conditions, are in [reliability](reliability.md).

<!-- reliability:earlier -->
Up to 1.44.0, the "Fixed" sections of CHANGELOG.md list 202 items in 33 of 70 releases (an item may hold several fixes).
<!-- /reliability:earlier -->

<!-- reliability:bugs -->
| Id | What | Severity | Since | Fixed in | Found by |
|---|---|---|---|---|---|
| RV552 | `classIntervals` ("box") gave an infinite break where a fence falls on an extreme value | low | ? | 1.52.3 | comparison with R |
| RV551 | `mauchlyTest` gave `NaN` for linearly dependent measurements | low | ? | 1.52.3 | comparison with R |
| RV550 | `clm` with `scale` could throw the higher of two maxima away | medium | 1.52.2 | 1.52.3 | comparison with R |
| RV549 | `predictRmaMv` without moderators gave `NaN` prediction limits where the levels have variances of their own | medium | ? | 1.52.3 | comparison with R |
| RV548 | `metaSubgroup`: the test between subgroups was `NaN` by the rounding where one has the standard error 0 | low | ? | 1.52.3 | comparison with R |
| RV547 | `metabias` and `regtest` (`lm`) tested the rounding where all studies have the same effect | medium | ? | 1.52.3 | comparison with R |
| RV546 | `jointTests` left out the row "(confounded)" where two factors have the same groups | low | 1.49.2 | 1.52.3 | comparison with R |
| RV545 | `jointTests` and `emmTest` (`joint`) with a covariate in large units lost rows or degrees of freedom | medium | ? | 1.52.3 | comparison with R |
| RV544 | `lmerStep` tested a factor beside its coarsening against the same model | medium | ? | 1.52.3 | comparison with R |
| RV543 | `glmConfint` on separated data: limits `NaN`, infinite or finite where they are not, also by the order of the rows | medium | ? | 1.52.3 | comparison with R |
| RV542 | `lsMeans` held a numeric covariate with two values at their middle instead of at its mean | high | ? | 1.52.3 | comparison with R |
| RV541 | The risk ratio and the hazard ratio had the same name in five languages of the forms and in the notes of seven references | medium | ? | 1.52.2 | user |
| RV540 | `coords` and `ciThresholds` at "best" with `bestWeights` left out thresholds that are tied | low | ? | 1.52.2 | comparison with R |
| RV539 | `clmm` with the cauchit link and adaptive quadrature ended on a peak that only the quadrature has | high | ? | 1.52.2 | comparison with R |
| RV538 | `clmm`: standard errors off by several percent, or NaN, where the variance is nearly 0 | low | ? | 1.52.2 | comparison with R |
| RV537 | `glmNb` of separated data stopped with an error in some orders of the rows | low | ? | 1.52.2 | comparison with R |
| RV536 | `rmaMv` of equal estimates far from 0: a QE of rounding errors | low | ? | 1.52.2 | comparison with R |
| RV535 | `epiSsequb`, `epiSsninfb`, `epiSssupb`: a power up to 0.007 too high where `n` does not divide into the groups | medium | ? | 1.52.2 | comparison with R |
| RV534 | `arima` without a mean on a series far from 0 stopped with an error or below the maximum | medium | ? | 1.52.2 | comparison with R |
| RV533 | `glmer` with a covariate far from 0 stopped with an error, or above the minimum, in some orders of the rows | low | ? | 1.52.2 | comparison with R |
| RV532 | `clm` with scale covariates ended on a lower maximum | medium | ? | 1.52.2 | comparison with R |
| RV531 | `polr` on separated data, or beside a far row, stopped with an error in some orders of the rows | low | ? | 1.52.2 | comparison with R |
| RV530 | `coxph` on separated data: a coefficient of 0 for NaN, or NaN without a warning | low | ? | 1.52.2 | comparison with R |
| RV529 | `coxZph` stopped with an error where a coefficient goes to infinity | low | ? | 1.52.2 | comparison with R |
| RV528 | `lmer` with a random slope: "did not converge" from one origin of the covariate and not from another | low | ? | 1.52.2 | comparison with R |
| RV527 | `geeglm`: an error where the equations have a solution or in some orders of the rows, and a fit that ran off returned as converged | medium | ? | 1.52.2 | comparison with R |
| RV526 | `nls` stopped with an error near the solution | low | ? | 1.52.2 | comparison with R |
| RV525 | `glmer` on separated data stopped below the maximum, with standard errors off by about 1 % | medium | ? | 1.52.2 | comparison with R |
| RV524 | `glmer` on separated data could run for nearly a minute and then stop with an error | low | ? | 1.52.2 | comparison with R |
| RV523 | `rlm` took a column that is a sum or difference of others for a column of its own | medium | ? | 1.52.2 | comparison with R |
| RV522 | `glm` took a difference of two columns, computed with rounding, for a column of its own | medium | ? | 1.52.2 | comparison with R |
| RV521 | `glmAnova` of one fit: a degree of freedom and a p-value for a column that the fit leaves out | low | ? | 1.52.2 | comparison with R |
| RV520 | `glm` on separated data: a column lost during the iterations, or a stop far from the maximum | medium | ? | 1.52.2 | comparison with R |
| RV519 | `multinom` on separated data: coefficients near 1e15 and a deviance below the least possible, or a stop short of the limit | medium | ? | 1.52.2 | comparison with R |
| RV518 | Cook's distances, `lmRstandard` and `lmRstudent` of a row alone in its factor level: a number like 5e-36 for NaN | low | ? | 1.52.1 | comparison with R |
| RV517 | `geeglm`: "singular working information matrix" where geepack has a result | medium | ? | 1.52.1 | comparison with R |
| RV516 | `glmNb` with the square-root link stopped where a fitted mean is 0 | low | ? | 1.52.1 | comparison with R |
| RV515 | `nls`: "step factor reduced below minFactor" or "singular gradient" where R's `nls` has a result | low | ? | 1.52.1 | comparison with R |
| RV514 | `rmaMv` with a correlation ended at a correlation of 1 beside a higher maximum | medium | ? | 1.52.1 | comparison with R |
| RV513 | `arima` with `xreg` (method "CSS-ML") could stop far from the maximum | high | ? | 1.52.1 | comparison with R |
| RV512 | `emmeans` and what is computed from its grids: standard errors off with a covariate far from 0 | medium | ? | 1.52.1 | comparison with R |
| RV511 | `step`, `stepAIC` without a `scope` searched in both directions, where R only drops terms | medium | ? | 1.52.1 | comparison with R |
| RV510 | `geeglm`: a robust standard error of NaN, or 1e8, where its true value is 0 or the data are separated | medium | ? | 1.52.1 | comparison with R |
| RV509 | `lmer`, `timeROC`, `fisherTest`, `format` and long formulas: "Maximum call stack size exceeded" on large data | medium | ? | 1.52.1 | user |
| RV508 | `factanal`: an error where another start has a solution, a search that stopped short of the maximum, and a lower maximum in models without degrees of freedom | medium | ? | 1.52.1 | comparison with R |
| RV507 | `geeglm`, `geeQIC`: standard errors off by up to 1 %, and a wrong CIC and QIC, with covariates far from 0 | high | ? | 1.52.1 | comparison with R |
| RV506 | `rlm`: wrong standard errors with nearly collinear columns | high | ? | 1.52.1 | comparison with R |
| RV505 | `multinom`: a fit short of the maximum reported as converged, and the warning of separated data missing on many such data sets | medium | ? | 1.52.1 | comparison with R |
| RV504 | `smoothSpline`: nearly equal x values were not grouped as in R | low | ? | 1.52.1 | comparison with R |
| RV503 | `glm`: with collinear columns and separated data the rank changed during the iterations | medium | ? | 1.52.1 | comparison with R |
| RV502 | `clm`, `polr`, `clmm` and the binomial `glm` with the cauchit link ended on a lower maximum of the likelihood | medium | ? | 1.52.1 | comparison with R |
| RV501 | `clmm` with the cauchit link ended on a peak that only the Laplace approximation has | high | ? | 1.52.1 | comparison with R |
| RV500 | `smoothRoc` with a fitted density gave a meaningless area without a warning beside a far observation | low | ? | 1.52.1 | comparison with R |
| RV499 | `omega` with three or more factors stopped short of the minimum, or at one that was not the lowest | medium | ? | 1.52.1 | comparison with R |
| RV498 | `structTS`, `naKalman`: an error on ordinary series, and a search that stopped short of the maximum | medium | ? | 1.52.1 | comparison with R |
| RV497 | `glmnet`, `cvGlmnet`: with columns of very different units or nearly collinear ones a fit could run for minutes or end unconverged; the automatic path went on after R's had ended | medium | ? | 1.52.1 | comparison with R |
| RV496 | `clm`, `clmm`: standard errors of NaN, or in `clmm` wrong ones without a warning, beside a covariate value far from the others | high | ? | 1.52.1 | comparison with R |
| RV495 | `ets`: the search of 1.52.0 stopped at a lower maximum than 1.51.1 on some series | medium | 1.52.0 | 1.52.1 | comparison with R |
| RV494 | `ets`: "no model able to be fitted" for a series that a model fits exactly | low | ? | 1.52.0 | comparison with R |
| RV493 | `rmaMv` with three or more variance components could stop at a lower maximum of the likelihood | medium | ? | 1.52.0 | comparison with R |
| RV492 | `lmer` and `glmer` with `subset` made the bases of `poly()`, `ns()`, `bs()` and `scale()` from the rows of the subset | medium | ? | 1.51.0 | comparison with R |
| RV491 | `contrast` and `pairs` with `simple` and `combine: true` kept the Tukey adjustment, which does not hold there | medium | ? | 1.51.0 | comparison with R |
| RV490 | `emtrends` with a covariate that a formula of `covReduce` predicts took the slopes at its mean | medium | ? | 1.51.0 | comparison with R |
| RV489 | `corTest` with Spearman's method and the continuity correction: a two-sided p-value a little below 1 where the correction takes rho across 0 | low | ? | 1.51.0 | comparison with R |
| RV488 | `ets` with multiplicative errors could stop below the best likelihood on a series with an outlier, or where smoothing parameters are at a bound | medium | ? | 1.51.0 | comparison with R |
| RV487 | `ets` (and `holt`, `hw`, `stlf`, `forecastEts`) with a trend could stop at the lower of two maxima, and another model was then chosen | high | ? | 1.50.0 | user |
| RV486 | Group means were rounded before they were subtracted (`onewayTest`, `tTest`, the multiple comparisons, `cohensD`, `manova`, `prcomp` and others): lost digits for data far from 0 against their spread | high | ? | 1.50.0 | user |
| RV485 | `loess`: where values of x are repeated often, the cells of the interpolated surface were not R's | high | ? | 1.50.0 | comparison with R |
| RV484 | `smoothSpline`: near interpolation GCV and CV had lost their digits, and such a curve was chosen in place of the true minimum | high | ? | 1.50.0 | comparison with R |
| RV483 | `multinom` with a far outlier and its square stopped before the maximum: standard errors up to 10 % too small and a wrong warning that no maximum exists | high | ? | 1.50.0 | comparison with R |
| RV482 | `rma` with studies far more precise than the others: a standard error of tau2 too small or NaN, and with `method: "DL"` a wrong tau2 | high | ? | 1.50.0 | comparison with R |
| RV481 | `coxph` (and `survfit` on it), `crr`: a covariate with one value within every risk set got a coefficient made of rounding instead of NaN or an error | high | ? | 1.50.0 | comparison with R |
| RV480 | `lda` left out a combination of variables almost collinear within the groups up to a slightly larger spread than R's | high | ? | 1.50.0 | comparison with R |
| RV479 | `ets` with `beta` fixed above 0.9 (or `gamma` or `alpha` near its limit), and models with multiplicative errors after a large outlier, stopped with "no model able to be fitted" | medium | ? | 1.50.0 | user |
| RV478 | `glm`: a row whose fitted mean is almost 0 or 1 and whose response is far from it could stop the fit with "inner loop 1; cannot correct step size" | medium | ? | 1.50.0 | comparison with R |
| RV477 | `rq` with about 12 or more coefficients often stopped with "quantile regression vertex walk did not converge within maxit" | medium | ? | 1.50.0 | comparison with R |
| RV476 | `rqSummary` with `se: "rank"` stopped with "the path of the test could not be followed" for some data with ties and for a response that is constant or fitted exactly | medium | ? | 1.50.0 | comparison with R |
| RV475 | `nls` that had reached the solution could end in "step factor reduced below minFactor" | medium | ? | 1.50.0 | comparison with R |
| RV474 | `holtWinters` with `seasonal: "multiplicative"` stopped with "L-BFGS-B needs finite values of 'fn'" for some series | medium | ? | 1.50.0 | comparison with R |
| RV473 | `arima`: some seasonal fits stopped with "the eigendecomposition did not converge", and series that change seldom with "non-finite finite-difference value" | medium | ? | 1.50.0 | comparison with R |
| RV472 | `eigen` of a matrix that is not symmetric could go on without converging | medium | ? | 1.50.0 | comparison with R |
| RV471 | `minRootModulus`: with a last coefficient far below the others the smallest root was off by up to 1e-4, or 0 | medium | ? | 1.50.0 | comparison with R |
| RV470 | `multinom`: on separated data with a covariate near 1e8 the coefficients stopped halfway (with the warning that there is no maximum), with a deviance far above the limit | low | ? | 1.50.0 | comparison with R |
| RV469 | `rlm` with `psi` "bisquare" or "hampel" stopped with "'x' is singular" where the weights of all the rows of a small group reached 0 on the way | medium | ? | 1.49.3 | comparison with R |
| RV468 | An array in the place of the options (`regtest`, `rma`, `pageTest`), an unknown `crossAdjust` of `emmSummary`, `emmConfint` and `emmTest` where no p value is adjusted across groups, and a `parametric` or `dropSquare` of `loess` that is no predictor were ignored without a message | low | ? | 1.49.3 | user |
| RV467 | `emtrends`, `refGrid`, `emmeans` and the like: `model.fn` of the result was the name of the first of these functions called on the fit | low | ? | 1.49.3 | user |
| RV466 | `predictArima` after `method: "CSS"`: the forecasts and their standard errors were NaN where the fitted AR part is not stationary | medium | ? | 1.49.3 | comparison with R |
| RV465 | `crr`: an outlying covariate value of a subject in no risk set any more stopped the iterations short of the maximum, or gave the error "empty Fine-Gray risk set" | medium | ? | 1.49.3 | comparison with R |
| RV464 | `nlsConfint`: a profile limit was NaN, with a warning, where the response is large beside its residuals | medium | ? | 1.49.3 | user |
| RV463 | `lda`: nearly collinear variables stopped with "appear to be constant within groups" | medium | ? | 1.49.3 | comparison with R |
| RV462 | `emmeans` with `weights: "cells"` or `"flat"`: the mean of a combination without data was NaN where nothing is averaged over and the model gives it | high | ? | 1.49.3 | comparison with R |
| RV461 | `survreg`, `tobit`: some fits stopped far short of the maximum likelihood, with the warning "Ran out of iterations" | medium | ? | 1.49.3 | comparison with R |
| RV460 | `nls`: with an outlier or other large residuals the fit ended in "number of iterations exceeded" though it was at the solution | medium | ? | 1.49.3 | comparison with R |
| RV459 | `geeglm`: one outlying covariate value whose fitted probability or mean is almost 0 stopped the fit with "singular working information matrix" | medium | ? | 1.49.3 | comparison with R |
| RV458 | `coxphResiduals` (martingale, deviance, Schoenfeld, partial) and `coxZph`: a coefficient that goes to infinity and is reported as NaN was taken as 0 | high | ? | 1.49.3 | comparison with R |
| RV457 | `rlm`: with a group of one row some fits warned of no convergence after 1000 steps, at the solution | low | ? | 1.49.3 | comparison with R |
| RV456 | `rlm`: with a group of one row, or a column fitted exactly, the iterations could stop at once, far from the solution, reported as converged | high | ? | 1.49.3 | comparison with R |
| RV455 | `smoothSpline`: with some numbers of distinct x (58, 64, 117, 186, ...: 114 of those from 50 to 3200) the last knot was the second largest x, and the curve was wrong without a warning | high | ? | 1.49.3 | comparison with R |
| RV454 | `mauchlyTest`: measurements whose differences are the same for every subject gave W and p from rounding noise (p = 0, NaN or 0.89 for the same data in other units; R does so too). | medium | ? | 1.49.2 | independent review |
| RV453 | `confintGlmer` (profile, binomial and poisson): separated data, whose standard errors are about 1e7, gave NaN or a limit with 3 correct digits. | low | ? | 1.49.2 | independent review |
| RV452 | `ICC`: ratings with missing values where no subject has two ratings (the coefficient depended on the unit, 0.65 to 1; psych stops too). | medium | ? | 1.49.2 | independent review |
| RV451 | `ICC` with missing ratings and as many ratings as effects: a residual variance of about 1e-9 from rounding in the place of 0, which changed ICC1 and ICC2 in the 5th digit with the unit and between processors. | low | ? | 1.49.2 | independent review |
| RV450 | A matrix whose first row is `null` was read as a vector, and `mean` was one last digit off where huge values cancel beside tiny ones. | low | ? | 1.49.2 | independent review |
| RV449 | `clogit` (exact) gave NaN and a wrong Wald statistic without a warning for separated data with a product of a covariate far from 0. | low | ? | 1.49.2 | independent review |
| RV448 | `frdAllPairsConoverTest`, `frdManyOneNemenyiTest`, `pageTest` refused labels in a typed array. | low | ? | 1.49.2 | independent review |
| RV447 | `smoothRoc` with a fitted Weibull density was wrong for values far from 0 relative to their spread. | medium | ? | 1.49.2 | independent review |
| RV446 | `cor`, `cov` of a vector of booleans gave an empty matrix; booleans count 1 and 0. `predictLoess` gave NaN for some numbers written as strings. `classIntervals` ("maximum") gave another number of classes in another unit. | low | ? | 1.49.2 | independent review |
| RV445 | `multinomSummary`: the pseudo R² of weighted data took n as the number of rows; it is the sum of the weights. | medium | ? | 1.49.2 | independent review |
| RV444 | `robustRma` (clubSandwich): a study that the fixed effects fit exactly (the only one of a level) added a rounding error to the standard errors, degrees of freedom and QM; beside a very large variance between clusters the standard error was near 0. | high | ? | 1.49.2 | independent review |
| RV443 | `wilcoxTest`: the exact interval of data with ties or zeros was not the inverse of the test, so that it could hold rejected values and did not mirror (R 4.6's rule differs too). | high | ? | 1.49.2 | independent review |
| RV442 | `match`: distances of decimals that are equal up to rounding were not ties, so that the unit decided the matches. | medium | ? | 1.49.2 | independent review |
| RV441 | `simSlopes`, `johnsonNeyman`: rows of weight 0 counted in the means and standard deviations; an aliased term stopped them although the slope is defined. | medium | ? | 1.49.2 | independent review |
| RV440 | `mediate`: the effect of a treatment with contrasts was in units of the contrast; an interaction inside a call was not recognised; `bootCiType: "bca"` gave NaN limits where all draws are equal. | medium | ? | 1.49.2 | independent review |
| RV439 | `sobelTest`, `mediationMonteCarlo`, `moderatedMediation`, `simSlopes`, `johnsonNeyman`: the effect of M took the coefficient of M alone where another term reads M too, such as `I(C - M)` or an `offset()` (a slope of 0.739 for 0.951), and an interaction or a curved term written with a call, `X:log(M)`, passed without a word. Such terms count; where there is no single effect the call is an error. | high | ? | 1.49.2 | independent review |
| RV438 | `forestPlotData` of `rmaMh` rates gave wrong weights, and labelled fixed-effect models "RE Model". `predictionBandData` gave the first letter of a factor's level, an offset or the response as x. `coefPlotData` of a glm fit stopped with an unrelated error. | medium | ? | 1.49.2 | independent review |
| RV437 | `coxphForestData` took every contrast for a treatment contrast: reference rows in the place of coefficients. | high | ? | 1.49.2 | independent review |
| RV436 | `report` called the odds ratio of `clogit` a hazard ratio, did not say that a test is one-sided for several tests, and wrote (NA) degrees of freedom. | medium | ? | 1.49.2 | independent review |
| RV435 | `format`: log coefficients of `clogit` and `crr` beside exponentiated limits; t statistics of `rmaMv`, `rmaGlmm` and robust fits headed z; coefficients with the name of a result's property left out or renamed; unrelated vectors joined in one table (`crr`, `netmeta`, `cancor`, `princomp`). | medium | ? | 1.49.2 | independent review |
| RV434 | `format` put variance components of `rmaMv`, scales of `survreg`, residual quantiles of `glmer` and cluster sizes on the rows of coefficients. | high | ? | 1.49.2 | independent review |
| RV433 | `format` of a `tost` called its 90 % interval a 95 % one. | high | ? | 1.49.2 | independent review |
| RV432 | `readXlsx`: the doubled apostrophe of a sheet name in a range, and escapes in the text of a formula, were not undone. `allowEscapes` did not read octal and hexadecimal escapes. | low | ? | 1.49.2 | independent review |
| RV431 | `readXlsx`, `excelSheets` could not read a workbook with a chart sheet. `readSav`, `readPor`, `readXpt` refused files of more than 10 million cells. | medium | ? | 1.49.2 | independent review |
| RV430 | `readSav`, `readSas`: Shift_JIS files that declare "UTF-8" in capitals or only "ASCII", UTF-8 files that declare "ASCII", and files that declare CP936, CP949 or CP950 were read as windows-1252 or refused; Shift_JIS names that differ in one letter were refused. | medium | ? | 1.49.2 | independent review |
| RV429 | `readXlsx` took number formats with blanks such as `_D` for dates. | high | ? | 1.49.2 | independent review |
| RV428 | `readPor` read `? : # @ ' =` and the double quote as other characters. | high | ? | 1.49.2 | independent review |
| RV427 | `det`, `determinant` overflowed or lost digits for entries near 1e308 or of very different size; `qr` with tolerance 0 and a zero column gave a Q that is not orthogonal; `rbind` kept null and `""` in its result; the derivative of a `periodicSpline` was wrong where it is 0. | low | ? | 1.49.2 | independent review |
| RV426 | `polyroot` merged distinct roots up to 6 % apart into double roots. `splinefun` ("monoH.FC") could still fall between increasing data. | medium | ? | 1.49.2 | independent review |
| RV425 | `nlminb` stopped far from the minimum with convergence 0 for regressions on covariates of different units, for a parameter starting at 0 with a large objective and for objectives above 1e30; a parameter could lie one unit in the last place outside its bounds (also `optim` "L-BFGS-B"). | high | ? | 1.49.2 | independent review |
| RV424 | `besselY`, and `besselJ` of a negative order, were up to 1.6e-3 off for an order next to an integer and x below 1; `besselY` was NaN and `besselI` Infinity for x below 1e-308. `sample` without replacement could draw an element of weight 0 beside tiny weights. | low | ? | 1.49.2 | independent review |
| RV423 | `pf`, `qf`: wrong for degrees of freedom above about 1e28. `pweibull`, `pexp`: a log probability of −Infinity for an ordinary value (as in R). `distSummary` of F: the mean for `df2` up to 2 is Infinity. `psmirnov`, `qsmirnov`, `rsmirnov`: a missing value in `z` counted as a value (now an error). | low | ? | 1.49.2 | independent review |
| RV422 | `pmvt` with few degrees of freedom and limits far out missed the tail; `qmvt` stopped at −3.6e21 and was only as accurate as `abseps` in one dimension; `pbvnorm` lost a lower tail beside an unbounded coordinate. | medium | ? | 1.49.2 | independent review |
| RV421 | An integer or 32-bit typed array as a parameter of a distribution function gave a wrong number, NaN or no return; an object there, `pt(-1, { df: 5 })`, gave a number and is an error. | medium | ? | 1.49.2 | independent review |
| RV420 | `cusum`, `ewma`: no warning where a missing value ends the chart. `fromRows`, `pivotLonger`, `pivotWider`, `tapply`, `aggregate`, `split` refused `""` among numbers or some typed arrays. | low | ? | 1.49.2 | independent review |
| RV419 | `paretoChart` joined `""` to the total as text; `xtabs` summed `""` among the weights as 0. `rank` took `naLast` "k" or "f" as "last". | medium | ? | 1.49.2 | independent review |
| RV418 | Values on a border were put on one side by rounding: `quantile` types 1 to 3 (`quantile(1:100, 0.07)` type 1: 8 for 7), `boxplotStats` (the fence), `cut`, `mean` (`trim`), `qcc` and `shewhartRules` (the centre). R does so. | medium | ? | 1.49.2 | independent review |
| RV417 | `processCapability`: the interval of Cpm was too wide away from the target (as qcc). `mqcc` read one-column matrices of `newdata` transposed. The charts counted `""` in `newdata` as 0. | medium | ? | 1.49.2 | independent review |
| RV416 | `qcc` (np) kept the centre of the calibration data for new groups of another size, with false violating runs (as qcc). | high | ? | 1.49.2 | independent review |
| RV415 | `ppr` lost the direction for predictors of very different units. `lowess` with a small `f`, and `supsmu` ("cv"), jumped with the unit or the origin of the data. | medium | ? | 1.49.2 | independent review |
| RV414 | `loess` with several predictors: a rare 0/1 predictor gave another fit than the same one coded 1/2; `enpTarget` counted dropped squares; nearly collinear predictors gave a fit up to 1 off; `s` was NaN for x near 1e160. The last value of `loessSmooth` could be NaN. | medium | ? | 1.49.2 | independent review |
| RV413 | `loess` with prior weights: the residual scale, the standard errors of `predictLoess` and the F of `anovaLoess` ignored the weights or did not belong to the weighted fit (in part as in R). | high | ? | 1.49.2 | independent review |
| RV412 | `loess` (default surface): fitted values far outside the data for near-ties of x (127.85 for y 33.1), values of x that differ by rounding (0.3 and 0.1 + 0.2: predictions of 1e14), a point at the bandwidth (125 for a constant series of 100), or a value of x that many rows share (even a straight line was missed); fits drawn towards 0 where the neighbours have too few distinct values. R's surface does the same in part. | high | ? | 1.49.2 | independent review |
| RV411 | `kmeans` refused centers in a typed array; `classIntervals` ("sd") with an unsorted `sdM` gave breaks that do not increase. | low | ? | 1.49.2 | independent review |
| RV410 | `lda` accepted a variable that is constant within groups up to rounding (scalings of 5e16). `ldaPredict` returned nothing for data with a predictor named `values`. | medium | ? | 1.49.2 | independent review |
| RV409 | `mjca` ("indicator"): the principal coordinates and correlations of supplementary categories were too small (as in ca). | medium | ? | 1.49.2 | independent review |
| RV408 | `factanal`: the regression scores of a promax rotation left out the correlations of the factors (as in R); scores of integer typed arrays were truncated. | high | ? | 1.49.2 | independent review |
| RV407 | `ckmeans`: the variance of a cluster of equal decimals was 1e-33, not 0, and too many clusters were chosen (6 for 1); values of weight 0 changed the number chosen; the best partition could be missed where groups lie far apart (also `classIntervals` "fisher" and "jenks"). | high | ? | 1.49.2 | independent review |
| RV406 | `classIntervals` ("fixed") threw `fixedBreaks` away when the default number of classes reached the number of distinct values (as classInt). | high | ? | 1.49.2 | independent review |
| RV405 | `manova`: `as.numeric(y)` with a null or `""` replaced y by the codes of its values sorted as text. | high | ? | 1.49.2 | independent review |
| RV404 | `naiveBayes` of a matrix ignored `naAction`, while `dataUsage` said that rows were dropped. | high | ? | 1.49.2 | independent review |
| RV403 | `naiveBayesPredict` replaced a density that underflows by 0.001, more than the densities of a variable in large units: an impossible class won and the answer depended on the unit (as in e1071). A declared class without rows made every posterior NaN. | high | ? | 1.49.2 | independent review |
| RV402 | `terasvirtaTest`, `whiteTest` (type "F") rejected 11 % at 5 % for 20 values (as in tseries). `cpgram` of a constant series drew rounding noise. A forecast level of 0.005 gave the 50 % limits. `structTS` could return a variance of −1e-13. | low | ? | 1.49.2 | independent review |
| RV401 | `accuracy`: ACF1 paired errors that are not neighbours when a value is missing. `forecast` of a long-period series with missing values differed from `stlf`. `dmTest` gave p 1e-143 for a constant loss difference. | medium | ? | 1.49.2 | independent review |
| RV400 | `boxCox` with a negative `lambda` gave a number for a negative value; the forecast functions now warn of values without a transform. | medium | ? | 1.49.2 | independent review |
| RV399 | `arima`, `autoArima`, `arima0` with a frequency that is not an integer: "Invalid array length", or every seasonal model silently dropped. `ar` (mle) silently cut a given `orderMax` to 12. | medium | ? | 1.49.2 | independent review |
| RV398 | `ets`, `ses`, `holt`: sigma2 and the intervals shrank with the share of missing values (as in forecast); `ses` and `holt` with a simple start failed on a missing first value; `holt` and `hw` with `damped` used the simple start. | medium | ? | 1.49.2 | independent review |
| RV397 | `arima` (CSS) with missing values left out seasonal differences whose two values are observed. | medium | ? | 1.49.2 | independent review |
| RV396 | `arima` with d + D of 2 or more: the log-likelihood, sigma2 and standard errors depended on the level of the series, and counted a past level as an observation or left an observation out after a long gap. Seasonal series at a level of some thousands stopped with "non-finite value supplied by optim". | medium | ? | 1.49.2 | independent review |
| RV395 | `thetaf` of a seasonal series with values at or below 0: lower limits above the upper ones or forecasts of 1e14 without a warning. | high | ? | 1.49.2 | independent review |
| RV394 | `predictHoltWinters`: the intervals of a multiplicative fit were too narrow (as in R). | high | ? | 1.49.2 | independent review |
| RV393 | `autoArima` gave an exact seasonal pattern a drift of the step per season, not per observation, and removed missing values before the seasonal differencing, so that d could be wrong. | high | ? | 1.49.2 | independent review |
| RV392 | `forecastArima`, `autoArima`: the residual variance, and so the intervals, grew with the level of a differenced series and depended on the origin of a regressor. | high | ? | 1.49.2 | independent review |
| RV391 | `arima` (ML, d + D of 1 or more) could end beside a unit root, 3 to 7 log-likelihood units below the maximum, with a standard error near 0; or at the lower of two maxima. | high | ? | 1.49.2 | independent review |
| RV390 | `arima` with regressors: standard errors (and a little the coefficients) depended on the origin of a regressor; with dates a standard error was 6 times too large, NaN or 20 times too small without a warning. With a seasonal difference and missing values, or a fixed coefficient, the fit could stop below the maximum. | high | ? | 1.49.2 | independent review |
| RV389 | `predictRmaMv` stopped at a missing value in `newmods`; `rma` with `control.maxiter: 1000` was an error where the default gives an estimate. | low | ? | 1.49.2 | independent review |
| RV388 | `metaSubgroup` took a missing label for a subgroup, `discomb` and `netcomb` ignored an unknown `inactive` component: now errors. `metacont` (SMD) lost accuracy for groups of millions; `pairwise` gave a standard error with an sd of 0 in one arm. | medium | ? | 1.49.2 | independent review |
| RV387 | `rma`: an own column of 1 that is not first was not the intercept; with equal estimates through the origin QE was 0 (as metafor). `regtest` ("lm") lost digits for a moderator far from 0. | medium | ? | 1.49.2 | independent review |
| RV386 | `metainc`, `metacont`, `metaprop`, `metacor`, `metamean`, `metarate` did not keep the effect measure, so that `format` showed ratios as logarithms. | medium | ? | 1.49.2 | independent review |
| RV385 | `metapropGlmm`, `metacum`, `metainf` stopped or lost steps for equal proportions. | medium | ? | 1.49.2 | independent review |
| RV384 | `rmaGlmm`: the Wald test QE was rounding noise where the tables with positive weight do not identify every coefficient; a study with an empty group counted as a table at the end of its range. | medium | ? | 1.49.2 | independent review |
| RV383 | `trimfill` named the side trimmed as the side filled, and an explicit `side` filled the opposite side. | high | ? | 1.49.2 | independent review |
| RV382 | `pWeightedChisq`, and with it the tau² intervals and the GENQ and GENQM estimates, was far too small with many unequal weights, and off by up to 1e-3 with a few very unequal ones. | high | ? | 1.49.2 | independent review |
| RV381 | `rmaGlmm` (CM.EL): wrong likelihood, estimates and standard errors for some tables without a message, NaN heterogeneity tests with rare control events, and an arbitrary tau² or slope where the likelihood has no finite maximum (now an error). | high | ? | 1.49.2 | independent review |
| RV380 | `confintRmaMv`, `profileRmaMv`: profiles that were not maximised over the other components (NaN, or limits too near the estimate: tau² 0.651 for 2.694), and limits near 1e15 for Infinity. | high | ? | 1.49.2 | independent review |
| RV379 | `rmaMv` with a spatial structure and estimates with a trend: tau² and the range ran to 1e14, where the coefficients and the likelihood were rounding error; the fit could depend on the order of the rows or the unit. `robustRma` of such a fit was rounding error too. | high | ? | 1.49.2 | independent review |
| RV378 | `rmaMv` (UN, GEN) could return correlations that no correlation matrix has where some were fixed or a start was given. | high | ? | 1.49.2 | independent review |
| RV377 | `rmaMv` stopped below the maximum of the likelihood: struct GEN in most fits with 3 or more columns (by up to 6.5), pairs of levels that never occur together (UN, GEN), spatial structures with a second term, HCS and HAR with few estimates. | high | ? | 1.49.2 | independent review |
| RV376 | `predictRmaMv` of a robust fit (CR2) used the degrees of freedom of the intercept for every prediction. | high | ? | 1.49.2 | independent review |
| RV375 | `predictRma`, `predictRmaMv`, `robustRma` with the cube of a year: standard errors off by 20 %, predictions by 8 %; powers of a year were dropped as redundant although the data determine them. | high | ? | 1.49.2 | independent review |
| RV374 | `rma`, `metagen` (ML, REML) could return the lower of two maxima of the likelihood of tau², and stopped far from the maximum for effects in small units; `rma` gave a rank error for moderators in large units. | high | ? | 1.49.2 | independent review |
| RV373 | `predictRma`, `predictRmaMv`, `metareg`: a row of `newmods` in the order of the columns given was read in the order of the model when a constant or redundant column had been moved or dropped: wrong predictions without a message. | high | ? | 1.49.2 | independent review |
| RV372 | `smoothRoc`, `varRoc`: numbers of rounding noise, NaN curves or a NaN AUC for points without a binormal line or a density that is infinite at a value of the data; now an error. | medium | ? | 1.49.2 | independent review |
| RV371 | `powerRocTest`: `kappa` had no effect on the number of cases of two unpaired curves, an undefined one counted as 1, and `power`, `sigLevel` and `kappa` were not checked for two curves. | medium | ? | 1.49.2 | independent review |
| RV370 | The default points of `ciSe` and `ciSp` missed the points of the curve at 0.3, 0.6 and 0.7 by rounding (as R's `seq`). | high | ? | 1.49.2 | independent review |
| RV369 | `rocTest` ("venkatraman") with tied values depended on the order of the rows and rejected far too often (up to 35 % at 5 %; as pROC). | high | ? | 1.49.2 | independent review |
| RV368 | The `epi*` sample sizes: a whole group size was rounded up by one, and a true difference on the margin in decimals gave an error or 1e33. | low | ? | 1.49.2 | independent review |
| RV367 | `powerFree1wayTest`: wrong or NaN with a class of probability 0, and no `n` for a fractional `allocRatio`. | medium | ? | 1.49.2 | independent review |
| RV366 | `powerCT`, `ssizeCT`: an error when every control of the pilot data has the event, and hazards above 1 for a risk ratio above 1. `powerStratify`, `ssizeStratify`: `timeUnit` below 1 and `gVec` that does not sum to 1 gave numbers. | medium | ? | 1.49.2 | independent review |
| RV365 | `powerPropTest`: an unknown proportion could be below 0 or above 1 (p2 1.0226), or on the other side of the given one without a warning. | medium | ? | 1.49.2 | independent review |
| RV364 | `grubbsTest`: the end tested at a tie depended on the unit. `jonckheereTest`: the label `""` was an error. `bartlettTest`, `TukeyHSD`: no warning when every group is constant. | low | ? | 1.49.2 | independent review |
| RV363 | `ICC` with missing ratings could stop at a local minimum. `icc`: NaN bounds and p for perfect agreement. `kappa2`: a z of rounding noise with a constant rater. | medium | ? | 1.49.2 | independent review |
| RV362 | `pearsonTest` (normality): values equal to the mean changed their class with the unit of the data. `shapiroTest` lost digits for data far from 0. | medium | ? | 1.49.2 | independent review |
| RV361 | `chisqTest`: a typed array `y` was taken for the options, and a simulated p-value was given for an undefined statistic. `pairwisePropTest`: one undefined pair stopped the whole table. `dunnTest`: chi² counted rows with a missing label as a group. | medium | ? | 1.49.2 | independent review |
| RV360 | `gamesHowellTest`, `emmeans`, `tTOST`: p was NaN where 2 degrees of freedom rounded to just below 2. | medium | ? | 1.49.2 | independent review |
| RV359 | `free1wayConfint`: PI, AUC and OVL depended on `mu`, OVL was wrong for large loglog and cloglog shifts, and `level` was not checked. | medium | ? | 1.49.2 | independent review |
| RV358 | `free1way` with `mu` other than 0: exact and Monte Carlo permutation p-values were given for residuals that are not exchangeable; the asymptotic one is now given with a warning, and its variance has changed. | medium | ? | 1.49.2 | independent review |
| RV357 | `wilcoxTest` with infinite values and ties: an interval could have a finite end where no finite shift is rejected. | medium | ? | 1.49.2 | independent review |
| RV356 | The asymptotic intervals of `wilcoxTest`, `wilcoxTOST` and `ansariTest` were useless for data in small units, their roots being found to an absolute 1e-4 (as in R); `tolRoot: 1e-4` gives R's. | medium | ? | 1.49.2 | independent review |
| RV355 | `ansariTest` (`confInt`): the estimate could be an end of the search range, NaN or depend on the unit; 8000 values per group took 100 s and 3 GB. | medium | ? | 1.49.2 | independent review |
| RV354 | `shirleyWilliamsTest` (permutations): the two-sided p-value differed between x and −x (as PMCMRplus), and permutations equal to the observed statistic were not all counted. | medium | ? | 1.49.2 | independent review |
| RV353 | `propTest` with two groups and given `p`: the continuity correction exceeded the distance (X² 0.15 for a perfect fit; as R). | medium | ? | 1.49.2 | independent review |
| RV352 | `poissonTest`: the expected count of a comparison with a ratio `r` other than 1 was wrong (7.97 for 11.80 in one case; as R). The p-value was right. | medium | ? | 1.49.2 | independent review |
| RV351 | `tTest`, `tost`, `tTOST`, `logTOST`, `cohensD` (paired): differences constant up to rounding gave t of 1e14 and more; they are the error of constant data. `leveneTest`: F from rounding noise where all deviations are equal. | medium | ? | 1.49.2 | independent review |
| RV350 | `mcreg` (bootstrap): the BCa interval could leave out the estimate on data in whole numbers (0.8452 to 0.8541 for the slope 1); "tBoot" gave limits of 1e14 or stopped where one resample has no standard error; a resample with covariance 0 had a Deming slope of 1e16. | high | ? | 1.49.2 | independent review |
| RV349 | `mcreg` (Passing-Bablok and the others) on decimal data: slopes equal to −1 or to each other up to rounding changed the slope, the interval, the standard errors and the cusum test with the unit. | high | ? | 1.49.2 | independent review |
| RV348 | `bootTTOST`: studentized limits of 1e13 for data with decimals, and limits that depended on the unit where a resample is constant; resamples with the observed statistic were counted by rounding. | high | ? | 1.49.2 | independent review |
| RV347 | `tTOST`, `tsumTOST`: the interval of Glass's delta left out its own estimate for unequal standard deviations, and the paired one ignored the correlation of the pairs (as TOSTER). | high | ? | 1.49.2 | independent review |
| RV346 | `flignerTest` gave a p-value of rounding noise where all absolute deviations are equal; it is NaN. | medium | ? | 1.49.2 | independent review |
| RV345 | `wilcoxTest`, `pairwiseWilcoxTest`, `wilcoxTOST`, `flignerTest`, `quadeTest`, `ansariTest`: differences, deviations and ranges of decimals that are equal up to rounding were not ties, so that p changed with the unit of the data (paired `wilcoxTest`: 0.0391 in tenths, 0.0313 in whole numbers; R does so). | high | ? | 1.49.2 | independent review |
| RV344 | `coxph` gave no warning for some separated data; `coxZph` (km) gave rounding noise where the transform is constant (now an error); `coxmeAnova` depended on the order of the models. | low | ? | 1.49.2 | independent review |
| RV343 | `coxphResiduals`: `collapse` ordered numeric ids as text and was refused for a right-censored fit with `id`. `coxph` with frailty accepted a weight of 0. `survreg` kept a missing cluster label. | low | ? | 1.49.2 | independent review |
| RV342 | `survfit`: se(rmean) of a curve with a robust variance was not robust (as in R); it is the jackknife's. | medium | ? | 1.49.2 | independent review |
| RV341 | `tmerge` read `""` in a numeric value column as 0. | high | ? | 1.49.2 | independent review |
| RV340 | `survfitCoxph`: curves and standard errors were NaN where the baseline hazard underflows (one row far from the others). | medium | ? | 1.49.2 | independent review |
| RV339 | `coxph`, `survreg`, `crr`, `clogit` with the square or products of a covariate far from 0 dropped columns (NaN), stopped below the maximum or gave wrong standard errors; the curves of `survfitCoxph` and `predictCrr` were 0, 1 or NaN. | high | ? | 1.49.2 | independent review |
| RV338 | `survreg` with a stratum without an event gave a fit below the null model or below the attainable likelihood without a warning. | medium | ? | 1.49.2 | independent review |
| RV337 | `survreg`, `tobit` dropped log(scale) or a covariate as aliased, depending on a covariate's unit: wrong scale, standard errors and log-likelihood without a warning. | high | ? | 1.49.2 | independent review |
| RV336 | `coxme`: the fit of a random slope depended on the unit and origin of its covariate (the variance could be 0) or did not end; nested groups whose joined labels agree were taken for one. | high | ? | 1.49.2 | independent review |
| RV335 | A call in a random-effects term failed in `lmerAnova` and in predictions with new data; `simulateLmer` ignored the weights of new data; `lsMeans` refused a term `factor(n)`. | medium | ? | 1.49.2 | independent review |
| RV334 | `glmer`: a Gamma model with the inverse link stopped where a smaller starting theta gives the fit, and a `start` was ignored where the first step fails. | medium | ? | 1.49.2 | independent review |
| RV333 | Rows of weight 0 counted in sigma, BIC and the standard errors of `glmer` and in the hypotheses of `lmerAnova`; a level only in such rows, or left out for a missing weight, was an error or was counted. | medium | ? | 1.49.2 | independent review |
| RV332 | `lmerContest`, `lmerAnova`: a joint F test lost a degree of freedom to the units of the coefficients (as lmerTest). | medium | ? | 1.49.2 | independent review |
| RV331 | `ranova`, `lmerStep` compared REML fits whose `scale()` or `poly()` columns were computed on different rows. | high | ? | 1.49.2 | independent review |
| RV330 | `lmerAnova` types I and II: a covariate with a large mean was tested by another hypothesis; type III was NaN or depended on the unit of a covariate that is constant in one level. | high | ? | 1.49.2 | independent review |
| RV329 | `confintLmer`, `confintGlmer` (profile): limits too narrow or NaN where the profile has two minima, the fit is singular or a covariate lies far from 0; the last could also take minutes. | high | ? | 1.49.2 | independent review |
| RV328 | `glmer` with a covariate far from 0 did not converge or gave wrong standard errors; the unit of a covariate changed the standard errors and the `singular` flag. | high | ? | 1.49.2 | independent review |
| RV327 | `lmer`: a response fitted exactly by the fixed and random effects gave a residual standard deviation of 1e-9 at one origin of the covariate and an error at another; the error "decreases without bound" came for fits that have a proper minimum. | high | ? | 1.49.2 | independent review |
| RV326 | `lmer`: a random slope on a covariate far from 0 gave errors, wrong fits, wrong standard errors and wrong degrees of freedom; the fit could be a local minimum (with one scalar effect on small data, with several effects, slopes or an outlier). The search no longer depends on the origin and unit of the covariates, and is proved global for one scalar effect. | high | ? | 1.49.2 | independent review |
| RV325 | `emmeans` of a `clmm` fit with a missing weight stopped with an unclear error or took other rows. | medium | ? | 1.49.2 | independent review |
| RV324 | `jointTests` ignored grid options given with a grid, and `at` was ignored for variables that a counterfactual grid keeps at their data; both are errors. | medium | ? | 1.49.2 | independent review |
| RV323 | `emmeans` of `lmer` and `glmer` with a cell of only weight 0: estimable means were NaN. | medium | ? | 1.49.2 | independent review |
| RV322 | `emmeans` with a covariate far from 0: NaN beside an aliased column, off by up to 25 % for a nominal interaction of `clm`, and with lost digits for x² (`polr`, `clmm`, `glmer`). | medium | ? | 1.49.2 | independent review |
| RV321 | Tukey's adjustment over several sets of comparisons (`by: null`) used the family size of one set; it is changed to "sidak" with a note, as in R. | medium | ? | 1.49.2 | independent review |
| RV320 | The `offset` option for `clm`, `clmm` and `polr` had the wrong sign, or was ignored. | medium | ? | 1.49.2 | independent review |
| RV319 | The means of the grid (covariates, an `offset` argument, `counterfactuals`) counted rows of weight 0, so that a grid depended on rows that take no part in the fit (R counts them). | medium | ? | 1.49.2 | independent review |
| RV318 | The weights of `lmer`, `glmer` and `coxme` fits were not used for the frequencies of the grid. | high | ? | 1.49.2 | independent review |
| RV317 | Contrasts of log2 and log10 responses were back-transformed with exp; `log(y, base)` was not back-transformed. | high | ? | 1.49.2 | independent review |
| RV316 | `cvGlmnet`, `glmnetPredict`: a probability of exactly 0.5 gave the second class. | low | ? | 1.49.2 | independent review |
| RV315 | `clmConvergence` stopped with a singular matrix and `clmScaleTest` gave NaN for covariates far from 0 or in large or small units. | low | ? | 1.49.2 | independent review |
| RV314 | `clmm` without an intercept fitted a parameter that the data do not identify; `clmmPredict` (conditional) without the grouping factor gave population predictions without a word. | medium | ? | 1.49.2 | independent review |
| RV313 | `clm`, `clmm` dropped the square of a date without a warning; they keep it, or warn. | medium | ? | 1.49.2 | independent review |
| RV312 | `clm`, `polr` with a covariate far from 0 in the scale part or in products: NaN standard errors, short of the maximum, `polrConfint` NaN, and `clm` called a valid fit invalid (code −3); `clmPredict` and `emmeans` of a scale model gave 0 or NaN. | medium | ? | 1.49.2 | independent review |
| RV311 | `clmm`: a random slope on, or products and squares of, a covariate far from 0 stopped below the maximum, with NaN standard errors or standard errors up to 50 times too small without a message; a slope on a covariate of small values stopped at a local optimum. | high | ? | 1.49.2 | independent review |
| RV310 | `clmConfint` (profile): an error of the root search, or limits where the likelihood ratio does not have the level: with a scale model (2.61 for 5.95), with cloglog and loglog and a covariate far from 0, with the cauchit link in small samples, and a finite limit where the profile levels off. With nominal effects and a category missing in one group the call failed or all limits were NaN. | high | ? | 1.49.2 | independent review |
| RV309 | `glm` (cloglog) did not warn of a group that is all 1; `multinom` reported separated data for an outlying row. | low | ? | 1.49.2 | independent review |
| RV308 | `glmnet`, `cvGlmnet`: the null deviance was not that of the intercept model with an offset or weights; the multinomial path did not start at the unpenalised fit; folds of weight 0 counted in the standard error. | medium | ? | 1.49.2 | independent review |
| RV307 | `geeAnova` used the sandwich covariance for some rows of the table of a fit with jackknife standard errors (as geepack). | medium | ? | 1.49.2 | independent review |
| RV306 | `rlm` (`wtMethod` "inv") counted rows of weight 0 as residuals of 0, which shrank the scale and the standard errors (as in MASS). | medium | ? | 1.49.2 | independent review |
| RV305 | `glmPredict` took the offset of new data as 0 without a word for a fit with an offset array; it is an error unless `newoffset` is given. An offset of zeros no longer needs one. | medium | ? | 1.49.2 | independent review |
| RV304 | `glm` (Gamma with the inverse link, poisson and binomial with identity or log) stopped with "no valid set of coefficients" although the maximum exists, as R does. | medium | ? | 1.49.2 | independent review |
| RV303 | `nls`: "port" stopped with "step factor reduced below minFactor" where the bounded minimum exists (7 % of random problems); self-starting models of falling or negative curves stopped or ended in a local minimum. | low | ? | 1.49.2 | independent review |
| RV302 | `nlsConfint` (profile): the limits depended on the units of the response and of the predictor, or were NaN, or too narrow where the profile has another branch. | high | ? | 1.49.2 | independent review |
| RV301 | `rqAnova` left the first column out of the test even where it was not the constant; bootstrap standard errors of `rqSummary` depended on rounding. | medium | ? | 1.49.2 | independent review |
| RV300 | `rqSummary` (se "rank") on tied data stopped with an error, or its limits changed with the order of the rows, the unit or the sign of a covariate. | medium | ? | 1.49.2 | independent review |
| RV299 | `rq` ("br") could stop above the minimum of the check loss, without a warning, for covariates far from 0 (calendar years), their squares and products; `rqPredictInterval`, `rqAnova` and `rqSummary` ("nid", "ker") were wrong on such data. | high | ? | 1.49.2 | independent review |
| RV298 | The studentized residual of the one wrong point of an exact line was NaN or rounding noise (`lmRstudent`, `lmInfluence` and others); it is Infinity. | low | ? | 1.49.2 | independent review |
| RV297 | `mauchlyTest`, `aovEz`: the p-value of Mauchly's test used a wrong third term of its expansion for more than three measurements (by up to 1.7e-3 in the cases seen; R does so too). | medium | ? | 1.49.2 | independent review |
| RV296 | `vcovHC` and the tests on it lost digits for a covariate far from 0. | medium | ? | 1.49.2 | independent review |
| RV295 | `predict` (lm, glm): no warning of a prediction that is not estimable when a predictor has large values; a level only in left-out rows stopped it. | medium | ? | 1.49.2 | independent review |
| RV294 | `anova` of `lm` fits gave an F test for models whose offsets differ. | medium | ? | 1.49.2 | independent review |
| RV293 | `drop1`, `step`, `stepAIC` of a model without an intercept dropped a term into a model that is not the formula without it (R does so too). | medium | ? | 1.49.2 | independent review |
| RV292 | `aov` with `Error()`: a covariate far from 0 (a calendar year) was left out of its stratum, and the other F tests were wrong. | high | ? | 1.49.2 | independent review |
| RV291 | `modelTables` (means) of a model without an intercept added the grand mean twice. | high | ? | 1.49.2 | independent review |
| RV290 | `glm`, `qr` (small tolerance): an exactly dependent column (a date beside its year, month and day) could be kept, so that `glm` gave coefficients of 1e10 and more, a wrong deviance and wrong degrees of freedom without a warning (as in R). | high | ? | 1.49.2 | independent review |
| RV289 | Large data could overflow the call stack (`drop1` and `step` of a fit without an intercept, `survPlotData` with some 100,000 times). | medium | ? | 1.49.2 | independent review |
| RV288 | A level of a factor and a variable whose columns have one name (level 2 of g beside a variable g2) were mixed up: `coeftest`, `coefci`, `polr`, `clm`, `clmm`, `multinom`, `betareg`, `rlm`, `rq`, the predictions and `emmeans` of `lmer`, `polr` and `clmm`, `simSlopes` and the mediation functions could use the coefficient or standard error of the other, or lose one. The later one is now called g2.1, with a warning. | high | ? | 1.49.2 | independent review |
| RV287 | A formula stopped, or was wrong, for: a logical column compared with a string (never equal), `levels` inside a call (ignored), column names that are not ASCII in `aggregate`, `manova` and the block tests, an empty string in a weights column, `poly()` of several variables with an unnamed degree. | medium | ? | 1.49.2 | independent review |
| RV286 | `new Set([a, b]).forEach(tTest)` tested a sample against itself. A callback of (value, key, object) is now answered as f(value), or refused where the function needs a second sample. | medium | ? | 1.49.2 | independent review |
| RV285 | `null` in the place of the options object gave "Cannot read properties of null" in many functions (`mean(x, null)`, `pAdjust(p, null)`); it means no options. | medium | ? | 1.49.2 | independent review |
| RV284 | A level `""` of a factor stopped the predictions of `polr`, `multinom`, `betareg` and `geeglm` and the `emmeans` of `polr`; `""` among numbers in a factor column with `levels` was an error; labels of only `""` and null were all taken as missing. | medium | ? | 1.49.2 | independent review |
| RV283 | `""` in the new data of a prediction was read as 0, was an error or gave the prediction of the intercept (`ldaPredict`, `princompPredict`, `pprPredict`, `predictCrr`, `survregPredict`, `survfitCoxph`, `glmnetPredict`, `predictLoess`, `spline`, `approx`, `splinefun`, `ecdf`, `ksmooth`, offsets of new data, lm fits given a column of only `""`); it is a missing value, or a level where the fit has one. | high | ? | 1.49.2 | independent review |
| RV282 | `""` among numbers used as group labels, clusters, strata, states or subject numbers (`survfit`, `coxph`, `survreg`, `concordance`, `robustRma`, `tapply`, `aggregate`, `aovEz`, `loglm`, `btm` and the tests by group) was a group of its own; it is a missing value. | high | ? | 1.49.2 | independent review |
| RV281 | powerTTest, powerPropTest, powerAnovaTest and the pwr functions: a quantity solved for could have a power far from the one asked for: a significance level below 2e-4 up to 100 times too large, variances and differences in small units (as in R). | high | ? | 1.49.2 | independent review |
| RV280 | sobelTest, mediationMonteCarlo and moderatedMediation accepted a model with an interaction of the treatment and the mediator, however written, or a curved term of the mediator, and gave the effect at one point as the indirect effect. | high | ? | 1.49.2 | independent review |
| RV279 | nls with SSfpl and no starting values stopped with an error for about half of falling data sets. | low | ? | 1.49.2 | independent review |
| RV278 | Polynomial contrasts of 21 or more levels were not scaled to integers for many degrees (estimates and standard errors on another scale; t and p the same). | low | ? | 1.49.2 | independent review |
| RV277 | metainf, metacum, trimfill, metaSubgroup: an option given as undefined replaced the fit's own setting by the library's default. | low | ? | 1.49.2 | independent review |
| RV276 | btm: contestCovariates columns shorter than the contests dropped contests without a word. | low | ? | 1.49.2 | independent review |
| RV275 | survregPredict of a tobit fit: a standard error of NaN or 0 for a response near 1e200 or 1e-200. | low | ? | 1.49.2 | independent review |
| RV274 | simSlopes, johnsonNeyman: an interaction with a call such as sqrt(Z) was held at 0 without a word when the data had a string column whose name begins the call. | medium | ? | 1.49.2 | independent review |
| RV273 | epiSssupb, epiSssupc: the power on or just above the margin also counted rejections in the wrong direction (twice alpha on the margin). | low | ? | 1.49.2 | independent review |
| RV272 | gsdesignNormal and the others: looks closer than about 1e-6 of the information gave boundaries with a wrong type I error. | low | ? | 1.49.2 | independent review |
| RV271 | free1way (exact: true): the exact permutation p-value left out ties when the statistic was 0 or nearly so (0.8 for 1). | medium | ? | 1.49.2 | independent review |
| RV270 | polrConfint (profile likelihood) gave NaN limits for a covariate with values above about 1e20. | low | ? | 1.49.2 | independent review |
| RV269 | geeSummary's p-values were 2 (1 - pnorm(|z|)): exactly 0 beyond z of about 8.3, with few digits before. | medium | ? | 1.49.2 | independent review |
| RV268 | metareg refused a moderator given as a vector with a cryptic TypeError. | low | ? | 1.49.2 | independent review |
| RV267 | A fitted model given to TukeyHSD or another post hoc test was a cryptic TypeError. | low | ? | 1.49.2 | independent review |
| RV266 | Data in another test's form (an array of groups or labels as a sample) gave NaN or another p-value without an error (tTest, wilcoxTest). | low | ? | 1.49.2 | independent review |
| RV265 | A negative, fractional or non-numeric horizon gave an empty or wrong-length forecast in predictArima, predictAr, predictHoltWinters and kalmanForecast. | low | ? | 1.49.2 | independent review |
| RV264 | dunnettTest's two-sided p-value was min(1, 2 P(max T >= |t|)) instead of P(max |T| >= |t|). | medium | ? | 1.49.2 | independent review |
| RV263 | Vectorised distribution functions gave integer-truncated results for an Int32Array. | medium | ? | 1.49.2 | independent review |
| RV262 | Typed arrays in the place of numeric arrays or matrix rows gave NaN, another result or a cryptic error in several functions (cusum, ewma, qcc, kappamFleiss, spectrum, balTab, weightit, the Kalman filters and others). | medium | ? | 1.49.2 | independent review |
| RV261 | forestPlotData did not use the study labels kept with a meta-analysis fit. | low | ? | 1.49.2 | independent review |
| RV260 | format() of an mle fit printed the covariance matrix without the parameter names. | low | ? | 1.49.2 | independent review |
| RV259 | simSlopes, johnsonNeyman and the mediation functions given a mixed model failed with an internal TypeError. | low | ? | 1.49.2 | independent review |
| RV258 | Functions of one kind of meta-analysis given another (rmaMh, rmaPeto, rmaGlmm, rmaMv) failed with internal TypeErrors, or funnelPlotData called the fit a meta-regression. | low | ? | 1.49.2 | independent review |
| RV257 | metabin reported a study without events in either group as left out for missing values. | low | ? | 1.49.2 | independent review |
| RV256 | aovEz reported a subject with one missing response as missing values in the response and in id. | low | ? | 1.49.2 | independent review |
| RV255 | moderatedMediation computed its default moderator and treatment values from rows of weight 0 too. | low | ? | 1.49.2 | independent review |
| RV254 | forestPlotData and funnelPlotData drew the study intervals at 95 % whatever confidence level the meta-analysis was fitted with, so the level option of metagen, metabin and the other meta functions had no effect. | medium | ? | 1.49.2 | independent review |
| RV253 | format() of multinom, multinomSummary and survfitCoxph results printed tables without the names of the classes, terms and columns. | low | ? | 1.49.2 | independent review |
| RV252 | predictRma returned empty results without a message when newmods was not an array (an object of columns or a single number). | low | ? | 1.49.2 | independent review |
| RV251 | rq and geeglm stopped with a singular-matrix error when levels declared a level with no observations. | medium | ? | 1.49.2 | independent review |
| RV250 | predict of a coxph fit in array form failed with an internal TypeError. | low | ? | 1.49.2 | independent review |
| RV249 | drop1, step, add1, extractAIC and predict given a fit they do not support failed with an internal TypeError, extractAIC of mixed models returned NaN, and predictionBandData of a glm fit returned NaN limits. | low | ? | 1.49.2 | independent review |
| RV248 | `coxph`, `survreg` and `coxme` fits with contrasts could not be used for predictions on new data: survfitCoxph(newdata), survregPredict(newdata), emmeans and jointTests stopped with an error. | medium | ? | 1.49.2 | independent review |
| RV247 | aov results (without Error strata) were refused by predict on a data frame, emmeans and related functions, and (weighted fits) by drop1 and step, although the same lm fit is accepted; dummyCoef of an aov fit with contrasts returned wrong effects without a warning. | medium | ? | 1.49.2 | independent review |
| RV246 | `modelTables` and `proj` (fits without Error strata): for some row orders the projections used effects whose signs belong to another decomposition, so a group's mean or effect was given under another group's name, without a warning (about 0 to 2 % of random row orders of one-way designs). | high | ? | 1.49.2 | independent review |
| RV245 | null was not treated as NaN in the pilot data of ssizeCT, powerCT, ssizeEpi, powerEpi and numDEpi, nor in the start values of nlminb. | low | ? | 1.49.2 | independent review |
| RV244 | An empty string among numbers was read as 0; it is now a missing value, as null and NaN. | high | ? | 1.49.2 | independent review |
| RV243 | Vectors or formula columns of different lengths returned numbers in loessSmooth, genqInterval, btm, loess, survfit, pageTest, drop1, add1 and step; now a RangeError. | high | ? | 1.49.2 | independent review |
| RV242 | An unknown string for an option of literal values silently selected another method; now a RangeError. | high | ? | 1.49.2 | independent review |
| RV241 | A number, string or boolean given where the options object belongs was silently ignored (R positional calls such as pnorm(1, 5, 2) used the defaults); now a TypeError. | high | ? | 1.49.2 | independent review |
| RV240 | `quantile` search (qf and others): a slope lost to rounding was taken as convergence and the start returned (qf(6.7e-109, 1.6e15, 0.06) was 1). | low | ? | 1.49.2 | independent review |
| RV239 | `digamma`: just above a negative integer up to 38% off. besselY: tiny x with a tiny order 0 or wrong. | medium | ? | 1.49.2 | independent review |
| RV238 | `svd`: a matrix without columns gave u of zeros; the identity. | medium | ? | 1.49.2 | independent review |
| RV237 | `chol` (pivot): the default tolerance was twice LAPACK's: diag(4, 1.2e-15) had rank 1, is 2. | low | ? | 1.49.2 | independent review |
| RV236 | `kappa`: with invZ and z beyond 2^±256 off by the power of 2. | medium | ? | 1.49.2 | independent review |
| RV235 | `prcomp`: a given scale with 0 or NaN was dropped and the columns decomposed unscaled; an error. | medium | ? | 1.49.2 | independent review |
| RV234 | `eigen`, `schur`: a strongly graded matrix did not converge; a 2 x 2 block below about 1e-162 of the rest had wrong eigenvalues (complex pairs real). | medium | ? | 1.49.2 | independent review |
| RV233 | `polyroot`: coefficients whose quotient leaves the double range gave 0 roots or an error. | medium | ? | 1.49.2 | independent review |
| RV232 | `grad`: with two or more coordinates a derivative below 1e-20 was a negative number of the wrong size. | medium | ? | 1.49.2 | independent review |
| RV231 | `barylag`: tiny values on large nodes gave 0 (2.375e-300 expected). | low | ? | 1.49.2 | independent review |
| RV230 | `splinefun`: the third derivative at NaN was a number; NaN. splinefunH with no points returned NaN values; an error. | medium | ? | 1.49.2 | independent review |
| RV229 | `splinefun` monoH.FC: monotone data with a flat interval after a steep one gave a curve rising above the data (15.04 for a maximum of 15). | low | ? | 1.49.2 | independent review |
| RV228 | `optim` CG: par and value could belong to different points (maxit, abstol): 55 of 1500 random problems; now value = fn(par). | medium | ? | 1.49.2 | independent review |
| RV227 | `optim` BFGS, CG: a failed line search where f is not finite returned a point outside the domain with value NaN; the start of that search and its value. | medium | ? | 1.49.2 | independent review |
| RV226 | `nlm`, `nlminb`, `constrOptim`, `ode`: a function that writes to its argument changed the solver's state (wrong result); it is given copies. | medium | ? | 1.49.2 | independent review |
| RV225 | `nlm`: after a first trial value that was not finite, f was called with NaN for the rest of the line search. | medium | ? | 1.49.2 | independent review |
| RV224 | `nlm`: an objective of size 1e200 or 1e-200 stopped near the start; minimised in scaled form. | medium | ? | 1.49.2 | independent review |
| RV223 | `nlm`: parameters of very different curvature stopped with code 2 far from the minimum (an ordinary regression: SSE 2894 for 0.331); it goes on with the hessian by differences. | high | ? | 1.49.2 | independent review |
| RV222 | `nlminb`: a non-negative objective with a parameter beyond 1e10 times its start stopped with "singular convergence (7)" (1.34e10 for 5e11); it goes on. | medium | ? | 1.49.2 | independent review |
| RV221 | `nlminb`: an objective Inf or NaN outside its domain stopped at the start; the search goes on (x/2 - log x from 20: 2, was 20). | medium | ? | 1.49.2 | independent review |
| RV220 | `nlminb`: a failed line search, or a step without progress, was convergence 0 away from a minimum (a gradient of the wrong sign); now "false convergence (8)". | high | ? | 1.49.2 | independent review |
| RV219 | `nlminb`: an objective much smaller than 1 (data of size 1e-7, 1e-14 * rosenbrock) stopped far from the minimum with convergence 0; it now reaches it (the decay fit: [2e-7, 0.3], was [1.17e-7, 0.1]). | high | ? | 1.49.2 | independent review |
| RV218 | pprPredict accepted rows of another width. | low | ? | 1.49.2 | independent review |
| RV217 | r functions recursed without end on a non-number parameter. | high | ? | 1.49.2 | independent review |
| RV216 | loess wrong for x near 1e+-80. | low | ? | 1.49.2 | independent review |
| RV215 | loess weights not checked. | medium | ? | 1.49.2 | independent review |
| RV214 | the descriptions of `a` and `b` of `rpareto` and its relatives were swapped in the documentation | medium | ? | 1.49.2 | independent review |
| RV213 | loess direct far extrapolation. | medium | ? | 1.49.2 | independent review |
| RV212 | Noncentral rt/rf/rbeta vector parameters. | medium | ? | 1.49.2 | independent review |
| RV211 | runmed Infinity with NaN. | medium | ? | 1.49.2 | independent review |
| RV210 | tukeySmooth underflow. | medium | ? | 1.49.2 | independent review |
| RV209 | smoothSpline wrong for y near 1e+-160. | medium | ? | 1.49.2 | independent review |
| RV208 | loess fit without observations was 0. | medium | ? | 1.49.2 | independent review |
| RV207 | predictLoess returned 0 for too few columns. | medium | ? | 1.49.2 | independent review |
| RV206 | loess symmetric returned a zero fit. | high | ? | 1.49.2 | independent review |
| RV205 | qf returned 1 for tiny df1 and huge df2. | low | ? | 1.49.2 | independent review |
| RV204 | the moments of the Kumaraswamy distribution (`distSummary`) were NaN or Infinity | medium | ? | 1.49.2 | independent review |
| RV203 | pf/qf wrong for df1 >= 1e35. | medium | ? | 1.49.2 | independent review |
| RV202 | small exact probabilities of `pbirthday` were noise | low | ? | 1.49.2 | independent review |
| RV201 | Tiny Dunnett p values wrong. | low | ? | 1.49.2 | independent review |
| RV200 | Noncentral pbeta/pf wrong for a shape near 1e15. | medium | ? | 1.49.2 | independent review |
| RV199 | the symmetry test of the `mvt` functions was too strict beside 0 | low | ? | 1.49.2 | independent review |
| RV198 | `pmvt` was wrong at df >= 1e16 | medium | ? | 1.49.2 | independent review |
| RV197 | `pmvt` was wrong at small degrees of freedom in 3 or more dimensions | medium | ? | 1.49.2 | independent review |
| RV196 | `qmvt` returned 7.25e21 for quantiles beyond 2^60 | medium | ? | 1.49.2 | independent review |
| RV195 | `pmvnorm`, `pmvt`, `qmvnorm`, `qmvt` accepted indefinite matrices | medium | ? | 1.49.2 | independent review |
| RV194 | Equicorrelated Dunnett integral wrong at large finite df (emmeans). | high | ? | 1.49.2 | independent review |
| RV193 | pbirthday/qbirthday wrong with many classes. | high | ? | 1.49.2 | independent review |
| RV192 | pmvt NaN or 0 at df < 1. | high | ? | 1.49.2 | independent review |
| RV191 | qmvnorm/qmvt wrong for small variances. | high | ? | 1.49.2 | independent review |
| RV190 | `ppoints` of a one-element array returned one point | low | ? | 1.49.2 | independent review |
| RV189 | `lowess`: one infinite y made every value NaN. | medium | ? | 1.49.2 | independent review |
| RV188 | medianChart made a group of null labels. | low | ? | 1.49.2 | independent review |
| RV187 | qccOverdispersionTest accepted counts above size. | medium | ? | 1.49.2 | independent review |
| RV186 | mqcc scored newdata of another group size with the data's. | medium | ? | 1.49.2 | independent review |
| RV185 | shewhartRules ignored a one-element center. | medium | ? | 1.49.2 | independent review |
| RV184 | ocCurves dropped a count on a limit. | high | ? | 1.49.2 | independent review |
| RV183 | d2(25) and d3(50) were NaN: charts of groups of 25 had no limits. | high | ? | 1.49.2 | independent review |
| RV182 | data-frame newdata, truncated prcomp, array of arrays | low | ? | 1.49.2 | independent review |
| RV181 | emmipData type, funnel of meta-regression, rma.mh weights, np centre line | medium | ? | 1.49.2 | independent review |
| RV180 | ordinalProbData held factor(x) at its mean | high | ? | 1.49.2 | independent review |
| RV179 | emmeans comparison arrows on another scale than the means | high | ? | 1.49.2 | independent review |
| RV178 | survPlotData/survTableData did not read survfitCoxph results | high | ? | 1.49.2 | independent review |
| RV177 | date labels and missing values in file units, long-string label order, ISO 1000 ms, __proto__ columns, colNames with skip | low | ? | 1.49.2 | independent review |
| RV176 | xlsx rows without r, _xHHHH_ escapes, duplicate colNames, CP932, non-ASCII set names, variable set names, sas7bdat names | medium | ? | 1.49.2 | independent review |
| RV175 | string missing values and value labels of `readSav`/`readPor` lost leading blanks, so wrong cells were null | high | ? | 1.49.2 | independent review |
| RV174 | readPor lost a missing range followed by a discrete value | high | ? | 1.49.2 | independent review |
| RV173 | readXpt returned later members as rows of the first | high | ? | 1.49.2 | independent review |
| RV172 | confidence level rounded with digits or printed with all decimals; a covariate pA shown as a p-value | low | ? | 1.49.2 | independent review |
| RV171 | robust standard errors of `coxph`, headings with "knha", heterogeneity of two studies, `aovSummary` with strata and `report` of Fisher's test were missing or wrong | medium | ? | 1.49.2 | independent review |
| RV170 | format() shifted ARIMA standard errors with fixed coefficients | high | ? | 1.49.2 | independent review |
| RV169 | report() called a Wilcoxon location shift a CI for mean difference | high | ? | 1.49.2 | independent review |
| RV168 | unrelated vectors of one length were tabled on coefficient or variable rows | high | ? | 1.49.2 | independent review |
| RV167 | a count or proportion named p was labelled p-value | high | ? | 1.49.2 | independent review |
| RV166 | format() of an emmeans grid ignored non-estimable rows, type "response" and warnings | high | ? | 1.49.2 | independent review |
| RV165 | `coxphResiduals`: weighted deviance residuals of events were not sqrt(w) d, and NaN where w m > 1 (as R) | medium | ? | 1.49.2 | independent review |
| RV164 | SSlogis had no start for decreasing data. | medium | ? | 1.49.2 | independent review |
| RV163 | rq method fn failed on tied integer data. | medium | ? | 1.49.2 | independent review |
| RV162 | survreg read interval2 (0, u] as left censored for location-scale distributions. | medium | ? | 1.49.2 | independent review |
| RV161 | coxphResiduals was wrong for covariates near 1e+-200. | medium | ? | 1.49.2 | independent review |
| RV160 | clm failed with a call in nominal. | medium | ? | 1.49.2 | independent review |
| RV159 | crr could diverge, and its time grew as n^4. | medium | ? | 1.49.2 | independent review |
| RV158 | rq rank intervals were wrong at small responses or large covariates. | high | ? | 1.49.2 | independent review |
| RV157 | rma EE/FE with a zero variance returned NaN without a message. | medium | ? | 1.49.2 | independent review |
| RV156 | isInfluential.dfbetas was false where dfbetas is NaN. | low | ? | 1.49.2 | independent review |
| RV155 | lm influence measures were wrong or NaN for a tiny response. | medium | ? | 1.49.2 | independent review |
| RV154 | netconnection and netposet accepted vectors or rows of unequal length. | low | ? | 1.49.2 | independent review |
| RV153 | baujat ignored the study labels. | low | ? | 1.49.2 | independent review |
| RV152 | rmaMv with UN, HCS, HAR or DIAG could stop short of the maximum without a warning. | high | ? | 1.49.2 | independent review |
| RV151 | The survdiff result did not record rho. | low | ? | 1.49.2 | independent review |
| RV150 | btm with random effects failed on a contest without an outcome. | medium | ? | 1.49.2 | independent review |
| RV149 | survfit with a robust variance, ctype 2 and stype 1 gave too narrow limits (S multiplied twice). | high | ? | 1.49.2 | independent review |
| RV148 | `format` of a meta-analysis: heterogeneity dropped when an interval is NaN (k = 2); now shown. | medium | ? | 1.49.2 | independent review |
| RV147 | `metagen` dataUsage: seTE 0 was "missing"; now "invalidValue". | low | ? | 1.49.2 | independent review |
| RV146 | `forestPlotData` (`rma`.mh, `rma`.peto, `rma`.mv, `rma`.glmm): studies renumbered and slab ignored; now the fit's labels / input numbers; labels may be given for all studies. | medium | ? | 1.49.2 | independent review |
| RV145 | the lm influence functions of a `glm` fit returned NaN, and the glm ones of an `lm` fit threw a TypeError from inside | low | ? | 1.49.2 | independent review |
| RV144 | `rma` threw on `mods` given as a typed array | low | ? | 1.49.2 | independent review |
| RV143 | `regtest`: a dropped predictor returned the moderator's test as the asymmetry test; now an error. | medium | ? | 1.49.2 | independent review |
| RV142 | `predictRma`: se wrong for moderators with a large common value (1.8 % at 1e8); now stable. | medium | ? | 1.49.2 | independent review |
| RV141 | `metagen`, `metaSubgroup`, `rma` (REML, ML): a scoring iteration that ran out returned the unconverged tau^2 silently; on about 0.2 % of small data sets the steps cycle and the value was far from the maximum (p 5e-6 for 0.033). Now the maximum is found (`rma` with control.maxiter given stops with an error). | high | ? | 1.49.2 | independent review |
| RV140 | `escalc`: negative cells or ai > n1i gave negative variances; now an error. SMD/ZCOR +-Inf now NaN with the warning. | medium | ? | 1.49.2 | independent review |
| RV139 | `confintRma`: I^2 0 and H^2 1 for EE/FE fits; now an error (metafor). | high | ? | 1.49.2 | independent review |
| RV138 | `pairwise`: events > n gave an estimate; now an error. | medium | ? | 1.49.2 | independent review |
| RV137 | `decompDesign`: a treatment name with ":" gave df -1; now right. | medium | ? | 1.49.2 | independent review |
| RV136 | `confintRmaMv`: upper bound = estimate for tiny-scale data; now the bound. | medium | ? | 1.49.2 | independent review |
| RV135 | `rmaGlmm` CM.EL: tau2 1681 on sparse tables (ll -30.1); now the maximum (about 6, ll -19.1). | high | ? | 1.49.2 | independent review |
| RV134 | `vcalc`, `robustRma`: missing cluster labels formed one cluster; now an error. | medium | ? | 1.49.2 | independent review |
| RV133 | `metareg`: 95 % intervals for a fit with another levelMa; now the fit's level. | medium | ? | 1.49.2 | independent review |
| RV132 | `trimfill`: methodTauCi "BJ" became "QP"; now kept. | medium | ? | 1.49.2 | independent review |
| RV131 | `cumulRmaMh`, `leave1outRmaMh`, `baujatPlotData`: threw when a step had no events (rmaPeto) or on typed arrays; now NaN for the step / works. | low | ? | 1.49.2 | independent review |
| RV130 | `netmeta`, `discomb`: seTE Inf was accepted; now an error. | medium | ? | 1.49.2 | independent review |
| RV129 | meta functions, rmaMh, rmaGlmm, rmaMv, escalc, regtest, predictRma, netrank, pairwise, metabias, trimfill, metainf/metacum pooled: unknown values gave another choice silently; now RangeError. levelMa 95 gave NaN limits; now RangeError. | medium | ? | 1.49.2 | independent review |
| RV128 | `metainf`, `metacum` of `metapropGlmm`: inverse-variance pooling (-1.563); now GLMM refits (-1.634, R). | high | ? | 1.49.2 | independent review |
| RV127 | `discomb`, `netcomb`: multi-arm studies had comparisons - rank df and the two-arm tau2; now sum(arms - 1) - rank and netmeta's tau2 (0.0599 -> 0.1002 in the report's data). | high | ? | 1.49.2 | independent review |
| RV126 | `netmeta`, `discomb`, `netcomb`: a multi-arm study with a missing or repeated comparison gave wrong weights (se 0, negative weights); now an error. | high | ? | 1.49.2 | independent review |
| RV125 | `metaSubgroup`(tauCommon): the random intervals were classic 95 %; now the refit's method and level. | high | ? | 1.49.2 | independent review |
| RV124 | `metainf`, `metacum`, `trimfill` (`metaprop`, `metarate`, `metamean`, `metacor`): the fit's null effect was dropped: a test against 0 (p 9e-8) where the fit has none; now NaN, or the fit's null. They also take levelPredict and levelHetstat. | high | ? | 1.49.2 | independent review |
| RV123 | `mjca`: rowdist and rowinertia were not the chi-square distances and inertias of the rows (as R's ca) | high | ? | 1.49.2 | independent review |
| RV122 | ldaPredict named columns, isoMDS matrix, ckmeans zero weights, naiveBayesPredict, caCoord, dist | medium | ? | 1.49.2 | independent review |
| RV121 | `classIntervals`: empty or NaN breaks | medium | ? | 1.49.2 | independent review |
| RV120 | lda CV with an unused class mislabelled the posterior columns | high | ? | 1.49.2 | independent review |
| RV119 | kmeans clustered null as 0 | high | ? | 1.49.2 | independent review |
| RV118 | specPgram, cpgram, findfrequency, boxCoxLambda at extreme or particular values | medium | ? | 1.49.2 | independent review |
| RV117 | bizdays/monthdays/easter frequencies and periods, two NYSE closings | medium | ? | 1.49.2 | independent review |
| RV116 | ets damped, forecastEts and forecastStlm bias adjustment | medium | ? | 1.49.2 | independent review |
| RV115 | unequal lengths, too many lags, too large qstar, short newxreg or sStart accepted | medium | ? | 1.49.2 | independent review |
| RV114 | unknown option strings selected another method | medium | ? | 1.49.2 | independent review |
| RV113 | `forecast` levels: fractions read as percentages and out-of-range levels silently accepted | medium | ? | 1.49.2 | independent review |
| RV112 | autoArima with xreg or lambda chose d and D from the raw series | high | ? | 1.49.2 | independent review |
| RV111 | cvLm wrong with collinear or constant columns and with large column offsets | high | ? | 1.49.2 | independent review |
| RV110 | rwf with lag > 1 and drift left the drift out of the forecasts | high | ? | 1.49.2 | independent review |
| RV109 | arima0 fits with differencing forecast the differenced series | high | ? | 1.49.2 | independent review |
| RV108 | weights of an extreme unit, `trimWeights` with NaN, `mediate` without an intercept, checks of the weights, a missing group in `tableOneSmd` | medium | ? | 1.49.2 | independent review |
| RV107 | simple slopes depended on the origin of interacting covariates | medium | ? | 1.49.2 | independent review |
| RV106 | moderatedMediation monteCarlo silently wrong for boolean moderators, unused terms and logistic models | high | ? | 1.49.2 | independent review |
| RV105 | the ML refit's minimum, calls in random-effects terms, degrees of freedom and likelihood ratio tests at small scales, the model returned by `lmerStep`, and the bootstrap with a weight-0 row | medium | ? | 1.49.2 | independent review |
| RV104 | profile limits too narrow at a correlation of ±1 | high | ? | 1.49.2 | independent review |
| RV103 | simulateGlmer ignored prior weights for Gamma and gaussian | high | ? | 1.49.2 | independent review |
| RV102 | glmer failed on a weight-0 row outside the binomial identity link's range | low | ? | 1.49.2 | independent review |
| RV101 | glmer returned a singular fit although a lower minimum lay inside | medium | ? | 1.49.2 | independent review |
| RV100 | glmer's estimate depended on the unit of a random-slope covariate | high | ? | 1.49.2 | independent review |
| RV99 | lmer could return a local minimum (covariate units, boundary) | high | ? | 1.49.2 | independent review |
| RV98 | `polrSummary` / `polrConfint`: a covariate near 1e200 or 1e-200, returned SE Inf with t 0, or SE 0 with t Inf; now standard errors in the unit of the covariate. | medium | ? | 1.49.2 | independent review |
| RV97 | `clmmPredict`: conditional newdata with a factor or log() slope, returned NaN, or "object not found"; now a clear error (not supported). | medium | ? | 1.49.2 | independent review |
| RV96 | `clmmPredict`: conditional newdata with a logical grouping factor, returned population predictions; now the group's. | medium | ? | 1.49.2 | independent review |
| RV95 | `polrPredict`: newdata with factor(x) in the formula, returned "object 'factor(x)' not found"; now predictions. | medium | ? | 1.49.2 | independent review |
| RV94 | `tobitSummary`: an aliased column, returned Wald df counting it; now df of the estimable coefficients. | medium | ? | 1.49.2 | independent review |
| RV93 | `multinom`: about 130000 rows or more, returned stack overflow; now fits. | medium | ? | 1.49.2 | independent review |
| RV92 | `coxph`: tt() fit with robust: true, returned an error asking for cluster or id; now the robust variance by subject. | medium | ? | 1.49.2 | independent review |
| RV91 | `coxph`: tt() fit, returned rsq and maxrsq with the number of split rows; now with the number of subjects, as R. | medium | ? | 1.49.2 | independent review |
| RV90 | `coxph`: tt() fit with the robust variance (non-integer weights) and no cluster(), returned a sandwich over the split rows as if independent; now summed over the subjects (differs from R). | high | ? | 1.49.2 | independent review |
| RV89 | `clmm`: a single slope term (0 + x | s) with abs(nAGQ) > 1, returned a likelihood without the rows with x = 0 (wrong thresholds, coefficients, SD); now all rows. | high | ? | 1.49.2 | independent review |
| RV88 | `cvGlmnet`: typeMeasure "auc" with weights or unequal folds, returned unweighted pairs and a plain mean of the folds; now weighted pairs, folds weighted by their weights (R's numbers). | medium | ? | 1.49.2 | independent review |
| RV87 | `cvGlmnet`: typeMeasure "auc", returned 1 - AUC as cvm/cvup/cvlo; now the AUC (lambdaMin and lambda1se choose as before). | high | ? | 1.49.2 | independent review |
| RV86 | `coxmeAnova`: several fits on different rows, returned a p-value; now an error. | medium | ? | 1.49.2 | independent review |
| RV85 | `coxmeAnova`: one fit, a later term with missing values, returned smaller models on more rows: negative chisq; now all on the rows of the fit. | high | ? | 1.49.2 | independent review |
| RV84 | `coxmeAnova`: one fit with strata(), returned intermediate rows refitted without strata: wrong loglik, negative chisq; now refits stratified. | high | ? | 1.49.2 | independent review |
| RV83 | `coxph`: frailty fit: confLevel outside (0,1), init, control, cluster(), start >= stop, event at Infinity, returned NaN limits, ignored options, or a fit; now errors. | medium | ? | 1.49.2 | independent review |
| RV82 | `coxph`: frailty fit with a constant or collinear covariate, returned all coefficients 0, df -1.7e291, or se Infinity, without warning; now the aliased coefficient NaN, the rest as without it (as coxph). | high | ? | 1.49.2 | independent review |
| RV81 | `coxph`: frailty fit with theta = 0 (also when REML finds no heterogeneity), returned standard errors, coefficient df and tests inflated by the frailty block; now those of the model without the term. | high | ? | 1.49.2 | independent review |
| RV80 | `tmerge`: cumevent with `value` where an interval ends in a record of value 0, returned the running count; now 0, as R. | high | ? | 1.49.2 | independent review |
| RV79 | `tmerge`: text values of tdc or event, returned NaN, and no split; now the strings (empty string for no event, null before a tdc's first time), as R. | high | ? | 1.49.2 | independent review |
| RV78 | `survfit`: se(rmean) with case weights 1e200 or 1e-200, returned 0 or Infinity; now the value of weights 1 over sqrt(w). | medium | ? | 1.49.2 | independent review |
| RV77 | `survreg`: a location-scale response of extreme size (1e200, 1e-200), returned NaN or 0 for seFit, ld residuals, dfbeta, robust SE; now values that scale with the response. | medium | ? | 1.49.2 | independent review |
| RV76 | `survregPredict`: seFit on a robust or cluster fit, returned the model-based standard errors; now those of `var`, the robust variance. | high | ? | 1.49.2 | independent review |
| RV75 | `survfit`: robust variance with `id` and case weights that change within a subject, returned standard errors using each subject's first weight; now each row's weight in its terms (infinitesimal jackknife by subject). | high | ? | 1.49.2 | independent review |
| RV74 | `survfitCoxph`: a newdata profile with a very large risk score, returned NaN before the first event; now survival 1 there. | low | ? | 1.49.2 | independent review |
| RV73 | `clogit`: confLevel outside (0, 1) with method "exact", returned NaN limits; now a RangeError. | medium | ? | 1.49.2 | independent review |
| RV72 | `concordance`: a time censored at Infinity, a NaN stratum, negative or infinite weights, times equal up to rounding in the array form, returned a dropped or uncounted row, a number from negative weights, or a result unlike coxph; now the censoring is kept, the NaN stratum dropped, such weights an error, near-equal times merged. | medium | ? | 1.49.2 | independent review |
| RV71 | `concordance`: a missing status, returned the row counted as censored; now the row is dropped. | high | ? | 1.49.2 | independent review |
| RV70 | `survfitCoxph`: `init` with a column that is rescaled inside, returned wrong curves; now `init` is rescaled with the column. | high | ? | 1.49.2 | independent review |
| RV69 | `clogit`: method "exact" with covariates in very different units, returned NaN for one coefficient and a wrong other one, without warning; now the same fit whatever the unit. | high | ? | 1.49.2 | independent review |
| RV68 | rlm tolerances were set by the largest value in the data. | medium | ? | 1.49.2 | independent review |
| RV67 | Method "br" stopped above the minimum on tied data. | high | ? | 1.49.2 | independent review |
| RV66 | `nls` bounds and derivatives, the `mle` profile, `rq` covariance and rank intervals, splines: see CHANGELOG.md | medium | ? | 1.49.2 | independent review |
| RV65 | emtrends of x with other terms in x, of a factor, of higher degree; nested contrast labels; response scale of non-estimable rows. | medium | ? | 1.49.2 | independent review |
| RV64 | Case weights of clm, clmm, polr and coxph were not used for the weights of the grid. | high | ? | 1.49.2 | independent review |
| RV63 | coxph grids without an intercept column called estimable cells non-estimable or the reverse. | high | ? | 1.49.2 | independent review |
| RV62 | Rows of weight 0 entered the null basis of the estimability check. | high | ? | 1.49.2 | independent review |
| RV61 | Response of strings or booleans; anova of fits of different responses; newoffset without newdata was ignored. | medium | ? | 1.49.2 | independent review |
| RV60 | geeQIC for quasi families used the wrong quasi-likelihood. | medium | ? | 1.49.2 | independent review |
| RV59 | Rows dropped for missing values were counted; aliased columns had standard errors. | high | ? | 1.49.2 | independent review |
| RV58 | geeAnova lost the levels of the fit and compared fits of different responses. | medium | ? | 1.49.2 | independent review |
| RV57 | Unstructured correlation ignored the waves. | high | ? | 1.49.2 | independent review |
| RV56 | step/drop1/add1 at extreme scales; level "" of a factor made by a call. | medium | ? | 1.49.2 | independent review |
| RV55 | seContrast with weights or a matrix of the wrong number of rows; aliased columns at extreme scales. | medium | ? | 1.49.2 | independent review |
| RV54 | dummyCoef and modelTables ignored the levels and the intercept of the fit. | medium | ? | 1.49.2 | independent review |
| RV53 | Columns named T or F were read as TRUE and FALSE. | high | ? | 1.49.2 | independent review |
| RV52 | Residual standard deviation under- or overflowed at extreme scales of the response. | medium | ? | 1.49.2 | independent review |
| RV51 | `simulateGlm`: gaussian residual scale at extreme scales; glm.nb with infinite theta draws Poisson. | medium | ? | 1.49.2 | independent review |
| RV50 | lmerAnova type III wrong for a covariate with a large mean (rank tolerance of ginv); now a QR with tol 0. | high | ? | 1.49.2 | independent review |
| RV49 | blandAltmanRepeated missing subject and zou warning; blandAltmanRegression equal means | medium | ? | 1.49.2 | independent review |
| RV48 | aov(x, g) rejected the label empty string | medium | ? | 1.49.2 | independent review |
| RV47 | `bootTTOST`/`tTOST` paired: results depended on the units | high | ? | 1.49.2 | independent review |
| RV46 | `free1wayConfint`: finite limit from rounding noise | high | ? | 1.49.2 | independent review |
| RV45 | tamhaneT2Test list form ignored levels | low | ? | 1.49.2 | independent review |
| RV44 | `polychor`: negative variance and wrong estimate from inaccurate small cell probabilities | medium | ? | 1.49.2 | independent review |
| RV43 | polyserial ML/stdErr returned the bound where the maximum is interior | high | ? | 1.49.2 | independent review |
| RV42 | powerRocTest ignored options; auc of a smoothed curve with partialAuc threw; timeROCConfint dataUsage | low | ? | 1.49.2 | independent review |
| RV41 | `covRoc`/`powerRocTest` obuchowski: sign of the covariance for curves of opposite directions | high | ? | 1.49.2 | independent review |
| RV40 | powerFree1wayTest could not solve delta for less or mu != 0 | medium | ? | 1.49.2 | independent review |
| RV39 | Obuchowski variance with unequal standard deviations and partial areas | high | ? | 1.49.2 | independent review |
| RV38 | polyserial chisq over wrong classes | high | ? | 1.49.2 | independent review |
| RV37 | `ksTest`, `tTest`, `wilcoxTest`, `ansariTest`: a function name given as `y` silently gave a two-sample result | high | ? | 1.49.2 | independent review |
| RV36 | mcreg jackknife NaN without warning | low | ? | 1.49.2 | independent review |
| RV35 | smoothRoc logistic/Cauchy fits depend on units | high | ? | 1.49.2 | independent review |
| RV34 | ICC with missing ratings stuck at a zero variance | high | ? | 1.49.2 | independent review |
| RV33 | smoothRoc discrete densities; timeROCCompare adjusted; powerRocTest options and kappa | medium | ? | 1.49.2 | independent review |
| RV32 | formula ROC curves with missing markers mispaired | high | ? | 1.49.2 | independent review |
| RV31 | mantelhaenTest exact underflow | medium | ? | 1.49.2 | independent review |
| RV30 | free1way permutation tails, weights, large exact cases, matching of options | high | ? | 1.49.2 | independent review |
| RV29 | epiSss*/epiSsequ* null side; gsDesign accuracy; epi interaction probabilities; pwrChisqTest w=0 | medium | ? | 1.49.2 | independent review |
| RV28 | `powerPaired2x2`: direction with a null odds ratio other than 1 | medium | ? | 1.49.2 | independent review |
| RV27 | `wpCorrelation`: negative r with rho0 != 0 | high | ? | 1.49.2 | independent review |
| RV26 | `williamsTest`: no decision reported as not rejected for df < 5 | medium | ? | 1.49.2 | independent review |
| RV25 | `quadeTest`: p-value where the statistic is not defined | medium | ? | 1.49.2 | independent review |
| RV24 | `pageTest`: continuity correction ignored the alternative | medium | ? | 1.49.2 | independent review |
| RV23 | `manyOneUTest`: wrong z with unequal group sizes | high | ? | 1.49.2 | independent review |
| RV22 | `lda`, `ppr`, `loess` and the moderator formulas of meta-regression silently ignored `offset()` | medium | ? | 1.49.2 | independent review |
| RV21 | `survfit` silently ignored `offset()` in the formula; it now warns | medium | ? | 1.49.2 | independent review |
| RV20 | `jointTests` of a two-factor fit with `offset()` threw | medium | ? | 1.49.2 | independent review |
| RV19 | `modelTables` means of a fit with `offset()` added the grand mean of y to projections of y minus the offset | medium | ? | 1.49.2 | independent review |
| RV18 | `format` of an `emmGrid` showed estimates without the offset | high | ? | 1.49.2 | independent review |
| RV17 | `lmerStep` returned a formula with nested `offset()` | low | ? | 1.49.2 | independent review |
| RV16 | `aov` with `Error()` ignored `offset()` | medium | ? | 1.49.2 | independent review |
| RV15 | `emmeans` joint tests threw on contrasts whose offsets cancel | medium | ? | 1.49.2 | independent review |
| RV14 | `emmeans` counterfactual grids used the mean offset for every observation | high | ? | 1.49.2 | independent review |
| RV13 | `glmnetPredict` of a fit with an offset predicted with offset 0 when none was given | high | ? | 1.49.2 | independent review |
| RV12 | `coxme` ignored `offset()` in the formula | high | ? | 1.49.2 | independent review |
| RV11 | `emmeans` linear predictor: a scale holding only an offset did not divide the location offset | low | ? | 1.49.2 | independent review |
| RV10 | `emmeans` of a `polr` fit with `offset()` threw a TypeError | medium | ? | 1.49.2 | independent review |
| RV9 | `polr` ignored an `offset()` not written as `+ offset(name)` | high | ? | 1.49.2 | independent review |
| RV8 | `geeglm` silently dropped offsets other than `offset(v)` and `offset(log(v))` | high | ? | 1.49.2 | independent review |
| RV7 | `add1`, `step`: a scope term that is a call new to the model (`log(w)`) was "object not found" | medium | ? | 1.49.2 | independent review |
| RV6 | `Anova` type II/III of an `lm` fit with `offset()` used y, not y minus the offset, in the term sums of squares | high | ? | 1.49.2 | independent review |
| RV5 | `drop1` of an `lm` fit with `offset()` computed deviances from y, not from y minus the offset | high | ? | 1.49.2 | independent review |
| RV4 | `step`, `stepAIC`, `add1`: the refits dropped `offset()` and reported another model's deviance and coefficients | high | ? | 1.49.2 | independent review |
| RV3 | the bootstrap of `mediate` threw a TypeError with a transformed term | medium | ? | 1.49.2 | independent review |
| RV2 | `mediate` left `offset()` out of its predictions and gave wrong effects; `offset()` is now an error | high | ? | 1.49.2 | independent review |
| RV1 | `mediate`: terms computed from the treatment or the mediator (`I(M^2)`, `I(X*M)`, `log(M)`, `poly()`) stayed at their observed values, giving wrong effects | high | ? | 1.49.2 | independent review |
| CO1 | cumulRmaMh with a missing key in order gave a wrong cumulative analysis without an error: null was read as 0, and NaN left the studies in a wrong order. The study is now left out of the steps, as metafor's cumul(), and dataUsage records it | medium | 1.48.0 | 1.49.0 | machine check |
| DU3 | qccGroups counted an observation whose sample id was NaN in a group of its own ("NaN"), while a null id left it out: the two ways of writing a missing id gave different groups (the contract audit's null-vs-nan, 10 cases). R's qcc.groups leaves out an NA id and makes only R's NaN a group; a NaN id is now missing, as null (D1494) | low | 1.44.1 | 1.46.0 | contract audit |
| DU2 | coxph with id and right-censored data (no start) gave the model-based variance when an id had more than one event, and robust: true clustered by row, not by id; survival's coxph makes the variance robust and clusters it by id with or without start (rStats.js did so only with start). Found by the R probes of the formula form's new id (experiments/levels146/09-fixes/02-03); the rule now holds with or without start | medium | ? | 1.46.0 | tests |
| DU1 | metamean left out a study with a missing (NaN) mean without a word (its TE NaN, dropped from the pooling and from k), where 1.43.0 made a missing study value an error in the other meta functions (D1425, as rma, D1335); a missing sd or n was already an error. A missing or infinite mean is now the error "metamean: means must be finite", as metacont's | low | 1.43.0 | 1.46.0 | independent review |
| EM1 | emmeans (and the reference grid) of an lm or glm fit whose numeric column the formula's levels option had made a factor took the column as a covariate, reduced it to its mean and stopped on "factor dose has new level 5.33333333333333"; R's emmeans of the same fit (the column a factor with those levels) gives the levels in their order. The grid now reads the fit's factors and keeps the order of levels | medium | 1.23.0 | 1.46.0 | tests |
| PF1 | format and print showed the missing cells of analysis-of-variance and model-comparison tables as NaN or NA (lmerAnova and glmerAnova of several fits, nlsAnova, polrAnova, drop1, add1, step, glmNbAnova, multinomAnova, clmAnova, anovaLoess, coxmeAnova, loglmAnova), where R's print.anova leaves them empty, as rStats.js already did for anova of lm and glm; they are now empty | low | 1.39.0 | 1.45.1 | machine check |
| OR6 | loglm on a data frame sorted the levels of a column of numbers as text (1, 10, 2), where R's factor orders them as numbers (1, 2, 10): the fitted values, the table and the parameters were in another order than R's (the deviance and the tests were the same) | low | 1.17.0 | 1.45.1 | independent review |
| OR5 | lda sorted the classes of a numeric grouping as text (1, 10, 2), in the matrix and the formula forms, where R's lda orders them as numbers (1, 2, 10): lev, prior, the class means and the columns of the posteriors were in another order than R's (the fit itself was the same) | low | 1.9.0 | 1.45.1 | independent review |
| OR4 | contrast ignored ref with trt.vs.ctrl1 and trt.vs.ctrlk (silently the first or the last level as the control), where emmeans uses the given ref; it now does, also with exclude and include | medium | 1.23.0 | 1.45.1 | machine check |
| OR3 | glmnet and cvGlmnet with the multinomial family sorted the classes of a numeric y as text (1, 10, 2), where glmnet orders them as numbers (1, 2, 10): the classes and the rows of the intercepts and the degrees of freedom were in another order than R's | low | 1.8.0 | 1.45.1 | machine check |
| OR2 | naiveBayes sorted numeric classes as text (1, 10, 2), where e1071 orders them as numbers (1, 2, 10): the levels, the prior counts, the tables and the columns of the raw predictions were in another order than R's (the values of each class right) | low | 1.38.0 | 1.45.1 | machine check |
| OR1 | lda with groupLevels that left out an observed class kept those rows: out of the class means but counted in n, so the within-class covariance and the discriminants were wrong (silently); such a row is now missing, dropped as R's lda with factor(g, levels =) in a formula drops it (an error with naAction "fail"; D1484) | medium | 1.9.0 | 1.45.1 | machine check |
| EV7 | survreg's array form read the event with Number(): a string "dead" was silently missing, and the 1/2 coding was chosen whenever a 2 was present (R: when the largest value is 2); right and left censoring now read Surv()'s codings, other values an error (the interval codes 0-3 are unchanged) | low | 1.4.0 | 1.45.1 | machine check |
| EV6 | Surv() in the formulas (survfit, coxph, survreg, coxme) chose the 1/2 coding only when every value was 1 or 2, where R's Surv() chooses it when the largest value is 2: with a status of 0, 1 and 2 rStats.js kept 0/1 and made the 2s missing, R reads 1/2 and makes the 0s missing (other estimates, with the same warning); found by the R comparisons of 1.45.1 (experiments/levels/02-surv-rule.txt) | medium | 1.22.0 | 1.45.1 | machine check |
| EV5 | rmst2's default tau counted a raw 1 as an event also in a 1/2-coded arm, where 1 is a censoring (as survRM2): when both arms end with a censoring the default tau was the larger largest time, beyond the other arm's follow-up; it now reads the arm's coding (D1482). The arm's 1/2 coding is now chosen as Surv() chooses it (the largest value 2, not any 2) | medium | 1.4.0 | 1.45.1 | machine check |
| EV4 | trimWeights took any treat value other than 1 and true as a control (2 or a missing value too), which changed its warning for weights equal within the groups; treat is now 0/1 or booleans, other values an error as weightit's tr | low | 1.35.1 | 1.45.1 | machine check |
| EV3 | btm read an outcome column of strings with Number(): "1" and "0" were taken as numbers and any other text silently made the contest missing; an outcome must now be numbers or booleans (TypeError naming the values; R's BTm stops too) | medium | 1.18.0 | 1.45.1 | machine check |
| EV2 | survSplit made a status of strings silently missing ("1" read as 1, "dead" as NaN) and copied numbers no coding defines (a 3; with 0, 1 and 2 it kept 0/1 and copied the 2s): a status of strings is now Surv()'s TypeError, and the status is read as R's Surv() (the 1/2 coding when the largest value is 2; other values NaN with R's warning) | medium | 1.26.0 | 1.45.1 | machine check |
| EV1 | coxph's array form with start (counting-process data) took a 1/2-coded status as 0/1: the 2s (events) were dropped with a warning and the 1s (censorings) counted as events (wrong coefficients, silently but for the warning); it now reads Surv()'s codings 0/1, 1/2 and logical, as the right-censored form and R | high | 1.4.0 | 1.45.1 | machine check |
| LB18 | ppr rounded a fractional optlevel (0.5 to 1, 2.5 to 3) where R truncates it (0.5 is 0), so 0.5 and 1.5 fitted another backfitting level than R; it is now truncated | low | 1.33.0 | 1.45.0 | machine check |
| LB17 | monthdays, bizdays and easter took a fractional startYear, startPeriod or n: a year 2000.5 was a leap year for February and a period 1.5 a month of its own (wrong day counts, silently); they must now be integers | medium | 1.20.0 | 1.45.0 | machine check |
| LB16 | ocsbTest took a negative maxlag (-1 gave a statistic of its own, -0.301 where maxlag 0 gives -2.099) and failed on a fractional one with "0 (non-NA) cases"; it is now the error "'maxlag' must be a non-negative integer", as forecast's | medium | 1.20.0 | 1.45.0 | machine check |
| LB15 | powerRocTest took an unknown focus silently for one curve and for binormal parameters (two curves refused it); it is now an error in every form (pROC ignores it there; D1477) | low | 1.28.0 | 1.45.0 | machine check |
| LB14 | funnelPlotData took an unknown reference silently (the common effect, or an rma fit's estimate); it is now an error naming the choices | low | 1.21.0 | 1.45.0 | machine check |
| LB13 | lmDiagnosticsData took a negative idN or one above the number of points; idN is now truncated and must be from 0 to n, as plot.lm's id.n ("'id.n' must be in {1,..,n}") | low | 1.21.0 | 1.45.0 | machine check |
| LB12 | the formula models (lm, glm, multinom, polr, ...) took contrasts that were not an object and read the characters of a string as variable names; it is now a TypeError (R's lm and multinom ignore it with a warning, polr fails; D1477) | low | 0.12.0 | 1.45.0 | machine check |
| LB11 | mleProfile with alpha in (1, 2) and no zmax returned the estimate alone; it is now an error, as R's profile ("missing value where TRUE/FALSE needed"); alpha 1 still gives the estimate alone, as R | low | 1.35.1 | 1.45.0 | machine check |
| LB10 | loglin and loglm took a negative start and fitted it, with a negative deviance (-12.07); it is now the error "'start' must be non-negative" (R: "incorrect specification of 'table' or 'start'"; a zero start is still accepted, as R) | medium | 1.17.0 | 1.45.0 | machine check |
| LB9 | rmaMv took an unknown Rscale silently when R was not given; it is now checked always, as metafor's ("'arg' should be one of ...") | low | 1.35.0 | 1.45.0 | machine check |
| LB8 | confintRma, predictRma, regtest, predictRmaMv, confintRmaMv and rmaGlmm took a level below 0 (an interval with its ends swapped) or above 100 (NaN); it is now the error "level must be between 0 and 100", as metafor's | medium | 1.35.1 | 1.45.0 | machine check |
| LB7 | the epiR sample sizes and powers (epiSsequb, epiSssupb, ...) took alpha 0 or 1, against D1314 (epiSssupb's power was 2 at alpha 1, as epiR's); alpha must now be strictly between 0 and 1 | medium | 1.5.0 | 1.45.0 | machine check |
| LB6 | epiSsninfb, epiSsninfc, epiSssupb and epiSssupc took an unknown type silently (epiR has no type there: "unused argument"); type is now checked in every design, as sidedTest | low | 1.5.0 | 1.45.0 | machine check |
| LB5 | contrast with method trt.vs.ctrl or dunnett and a fractional ref (1.5) returned contrasts against an undefined level ("a - undefined" with wrong estimates); it is now the error "invalid 'ref'", as emmeans' "'ref' levels are out of range" | medium | 1.23.0 | 1.45.0 | machine check |
| LB4 | diffinv with a fractional lag or differences (1.5, 2.5) failed with the engine's "Invalid array length"; they are now truncated, as R, with R's values | low | 1.20.0 | 1.45.0 | machine check |
| LB3 | smoothSpline with a fractional nknots (4.5) failed with the engine's "Invalid array length"; it is now the error "'nknots' must be an integer" (R fits nonsense with the warning "should never happen!"; D1476) | low | 1.30.0 | 1.45.0 | machine check |
| LB2 | tabulate with nbins (or a largest bin) near 2^31 killed the whole process (heap out of memory); a table of more than 2^27 bins is now a RangeError before it is allocated (R: "cannot allocate vector of size 8.0 Gb"; D1475) | high | 0.6.1 | 1.45.0 | machine check |
| LB1 | pretty with an n near 2^31 (inside its documented range) killed the whole process (V8's "invalid table size"); a result of more than 2^27 values is now a RangeError before it is allocated (R stops on its memory: "cannot allocate vector of size 13.9 Gb"; D1475) | high | 0.6.1 | 1.45.0 | machine check |
| SI1 | sampleInt without weights and without replacement allocated its output before the check of n < 2^31, so a size of 2^32 or more failed with the engine's "Invalid array length" instead of rStats.js's message; the error is now the documented one (no draws, no other change) | low | 0.8.0 | 1.45.0 | user |
| OB1 | varRoc's Obuchowski variance and powerRocTest's Obuchowski variances added the A-B covariance term that Obuchowski and McClish's equation 4 leaves out on purpose (for conservative sample sizes), so they differed from the paper and pROC (powers too high, sample sizes too small for a full AUC); now equation 4, as R | medium | 1.28.0 | 1.44.7 | user |
| PA3 | kmeans with centers NaN (R's NA) stopped with the message of an inner function's option (sampleInt's size); now an error naming centers | low | ? | 1.44.6 | machine check |
| PA2 | powerFree1wayTest with n NaN (R's NA) or not a positive whole number failed with an invalid array length; now an error (R stops for NA and takes 10.5, D1474) | low | ? | 1.44.6 | machine check |
| PA1 | kpssStatistic with a NaN (R's NA), negative or fractional lag below 1 gave the statistic of lag 0, and ma with an order NaN, below 1 or not whole failed with an invalid array length (forecast's ma stops); now an error | medium | ? | 1.44.6 | machine check |
| NA1 | Options given as NaN (a missing number, R's NA) became their defaults in 65 pairs of a function and an option (naiveBayesPredict's eps and threshold, the meta-analyses' levels, boxTest's fitdf, ppoints' a, ksmooth's bandwidth, qmvt's maxpts, the control charts' centres and standard deviations, and others; found by the contract audit's property option-nan) and failed inside in 3 (kmeans' nstart, specPgram's pad, ar's orderMax); now an error in checkOptions, as null since 1.44.3, unless a distribution's parameter, a NaN of its own meaning or the function's own check | medium | ? | 1.44.5 | contract audit |
| GD2 | cpgram followed R in dropping the last ordinate when their number is even, which drops a Fourier frequency for n = 3 (mod 4) and keeps the Nyquist for n = 0 (mod 4); now only the Nyquist is left out for an even n (the user's decision, D1472) | medium | 1.32.0 | 1.44.4 | independent review |
| GD1 | supsmu with weights did not scale x as the unweighted fit, so unit weights changed the fit at x near 1e300 (1 2 3 4 against 2.5) | low | 1.30.0 | 1.44.4 | independent review |
| PN1 | A null positional argument became the default (cohenES("r", null), glmResiduals(fit, null): optionalArgs; seq(null, 5) was 1:5) or gave a wrong answer (predictAr and predictArima with a null horizon: no predictions; solve(a, null): a TypeError); now an error | medium | ? | 1.44.4 | contract audit |
| HL5 | tukeySmooth kind "3" on three values left the ends, not Tukey's end-point rule (R's answer does not shift with the data; the user's decision: Tukey's rule, D1219) | low | 1.30.0 | 1.44.4 | independent review |
| HL4 | naiveBayesPredict without a fitted predictor in newdata predicted from the others without R's warning | low | 1.38.0 | 1.44.4 | independent review |
| HL3 | nlminb with an objective NaN during the run gave no warning and reported X-convergence (convergence 0) where the line search had failed; now R's warning "NA/NaN function evaluation" and false convergence (8) | medium | 1.31.0 | 1.44.4 | independent review |
| HL2 | caSummary with nd below the rank divided qlt and cor by the kept axes only, so every active point had 1000 (R's summary of the full fit: 832 and so on; R stops for an explicit nd) | medium | 1.11.0 | 1.44.4 | independent review |
| HL1 | constrOptim's value was not f at par and its barrierValue was measured with the slacks of the end, not of the last inner run (R: value = f(par)); one outer iteration gave 0.85102 for 0.85010 | medium | 1.31.0 | 1.44.4 | independent review |
| GL12 | Options given as null became their defaults in about 580 pairs of a function and an option (found by the contract audit's property option-null); now an error in checkOptions unless the type allows null, the function deals with null itself, or it is a distribution's parameter (NaN) | medium | 0.5.0 | 1.44.3 | independent review |
| GL11 | `naiveBayes` ignored `naAction` on the (x, y) form (honoured for the formula only), and `caCoord` read past the retained dimensions for a dim beyond nd (R: subscript out of bounds); `distSummary("nbinom")` silently used mu when prob was given too (found by GLM-5.3 Flash, checked by Claude) | medium | 1.20.0 | 1.44.3 | independent review |
| GL10 | `dhyper` in its binomial limit gave an x outside the support (x > m) a small positive density (1e-89) where it is 0 (found by GLM-5.3 Flash, checked by Claude) | high | 0.5.0 | 1.44.3 | independent review |
| GL9 | Element-wise operations of a matrix with a zero-length vector returned a matrix of NaN (R: a zero-length result), and `outer` accepted names such as "constructor" as its function (found by GLM-5.3 Flash, checked by Claude) | low | 0.5.0 | 1.44.3 | independent review |
| GL8 | `sample` with a null or NaN `replace` sampled without replacement, and `mvrnorm` with a null tol used the default; now errors as R's NA (found by GLM-5.3 Flash, checked by Claude) | medium | 0.5.0 | 1.44.3 | independent review |
| GL7 | A null `log`, `lowerTail` or `logP` in the Wilcoxon, uniform and Weibull distribution functions was taken as false (the plain density or the lower tail); now an error as R's NA (found by GLM-5.3 Flash, checked by Claude) | high | 0.5.0 | 1.44.3 | independent review |
| GL6 | Null options taken as defaults: `uniroot`'s fLower/fUpper, `approx`'s yleft/yright (now NA outside the data), the method of `grad`, `jacobian`, `hessian` and `ode`, `optim`'s control (fnscale, maxit, abstol); `spline` and `splinefun` did not take an abbreviated method as R's match.arg (found by GLM-5.3 Flash, checked by Claude) | medium | 0.5.0 | 1.44.3 | independent review |
| GL5 | `qqPlotData`'s axis labels were "Theoretical quantiles" and "Sample quantiles"; R's qqnorm uses "Theoretical Quantiles" and "Sample Quantiles" (found by GLM-5.3 Flash, checked by Claude) | low | 1.21.0 | 1.44.3 | independent review |
| GL4 | Unknown choices fitted silently: `arima`'s method ("css"), `croston`'s type, `dmTest`'s alternative, `ndiffs`' test, `ets`' ic; `arima` accepted xreg columns of another length than the series (found by GLM-5.3 Flash, checked by Claude) | medium | 1.5.0 | 1.44.3 | independent review |
| GL3 | `loess` with a formula kept the rows with a missing weight (NaN s), accepted unknown `surface` and `statistics` values, and fitted a span too small for any point where R stops with "span is too small" (found by GLM-5.3 Flash, checked by Claude) | high | 0.10.0 | 1.44.3 | independent review |
| GL2 | `dist` coerced "" to 0 (R: NA) and warned "NAs introduced by coercion" for numeric strings too; `lda` with CV and a class of one observation threw an error where R gives that observation an NA class (found by GLM-5.3 Flash, checked by Claude) | medium | 0.10.0 | 1.44.3 | independent review |
| GL1 | Unknown or null choices taken as defaults: `hist`'s breaks rule, `rank`'s tiesMethod (abbreviations now as R's match.arg) and naLast (null is na.last = NA, which removes the missing values), `table`'s useNA, `tabulate`'s nbins, `mad`'s center and constant; `cut` with a one-element breaks now takes it as the number of intervals (found by GLM-5.3 Flash, checked by Claude) | medium | 0.5.0 | 1.44.3 | independent review |
| TS24 | Options given as null in the agreement, ICC, Bland-Altman, method comparison, equivalence and polychoric functions (`exact`, `r0`, `confLevel`, `errorRatio`, `nsamples`, `alpha`, `mu`, `ML`, `stdErr` and others) became their defaults; now errors as R's NA | medium | 0.10.0 | 1.44.3 | independent review |
| TS23 | `tTOST` (paired or one sample) with constant differences: the root finder's raw error with rmCorrection, and NaN standard errors and intervals of the SMD without a warning; now TOSTER's "the standard deviation is zero" and errors that say why (D1470). `logTOST` with an abbreviated hypothesis ("ME") left out the MET note | medium | 1.3.0 | 1.44.3 | independent review |
| TS22 | `polyserial` with a constant or infinite x returned rho NaN without a word (with stdErr, an unrelated error); now an error, as polycor (D1318 updated). `polychor(table, undefined, options)` ignored its options | medium | 0.10.0 | 1.44.3 | independent review |
| TS21 | `cronbachAlpha` warned that a constant item "was deleted" but kept it: raw alpha 0.689 where psych gives 0.919, and stdAlpha, G6 and averageR were NaN; now the constant items are deleted before every quantity (alpha of the one item left by alphaDrop with two items stays NaN, D1469) | high | 0.10.0 | 1.44.3 | independent review |
| TS20 | Options of the sample size and power functions that are never solved for (`strict`, `tol`, `alpha`, `r`, `sidedTest`, `nfractional`, `sigLevel` of powerPaired2x2, gsdesign's `r` and `sd`, `probability` and others) became their defaults when given as null, and `wpRmanova`'s null alpha gave a power of NaN; now errors. `sidedTest` other than 1 or 2 is an error, and the TSDoc of `nfractional` said the opposite of what it does | medium | 0.10.0 | 1.44.3 | independent review |
| TS19 | `powerTTest` solving sigLevel returned a value above 1 with no warning; now power.prop.test's warning (D1467). `gsdesign` with a power at or below the one-sided level returned a tiny sample size; now an error (D1468) | medium | 0.10.0 | 1.44.3 | independent review |
| TS18 | `epiSsninfb` and `epiSsninfc` with `n` given (the power computed) threw "Target power is not reachable" when the true difference was on the null side; epiR returns the power | medium | 1.5.0 | 1.44.3 | independent review |
| TS17 | `wpRmanova` solving n for a power at or below alpha returned n = 2.008, where the power is 0.05 (the jump of the power to 0 just above ng was taken for a root); now an error, as WebPower | high | 1.44.0 | 1.44.3 | independent review |
| TS16 | `pwrAnovaTest` (solving n or k) and `pwrF2Test` (solving u or v) with an effect of 0 and the power equal to the level returned an end of the search interval (n = 1e9, k = 93.4, u = v = 1); now an error, as the other pwr functions (D1466) | high | 0.10.0 | 1.44.3 | independent review |
| TS15 | Options given as null in the ROC functions (`correct`, `confLevel`, `bootN`, `bootStratified`, `bestWeights`, `n` of `smoothRoc`, `iid`, `cause`, `level` of timeROC and others) became their defaults silently; a null choice (`method`, `alternative`, `focus`) failed with a raw TypeError in the shared helpers; now each is an error naming the option | medium | 1.19.0 | 1.44.3 | independent review |
| TS14 | `timeROCCompare` and `timeROCAucDiff` took two fits as of the same subjects when the rows they dropped for a missing marker had the same time and status, and subtracted the iid terms of different subjects; now different kept rows are an error (D1465) | high | 1.19.0 | 1.44.3 | independent review |
| TS13 | `multiclassRoc` with a score column per class: a null score became 0, and a row with a missing score in any column was dropped from every pair (pROC drops it only from the curves of that column) | high | 1.35.0 | 1.44.3 | independent review |
| TS12 | `rocTest` (paired DeLong and bootstrap), `covRoc` and `powerRocTest` of two curves of one response used the curves as they were when the labels of their kept rows formed the same sequence, even if different rows were missing (one missing value in each predictor within a run of one class): different subjects were paired; now the curves are rebuilt on the common rows, as R's roc.test (D1464 for powerRocTest) | high | 1.28.0 | 1.44.3 | independent review |
| TS11 | Options given as null in the post hoc tests, `pAdjust`, `free1way`, `grubbsTest` and the effect sizes (`n`, `mu`, `B`, `nperm`, `type`, logical options such as `poolSd` and `paired`, `pAdjustMethod`) became their defaults silently; null is now an error as R's NA | medium | 0.5.0 | 1.44.3 | independent review |
| TS10 | `free1way` did not drop the rows with a missing value consistently: a NaN group label or a missing block became a level of its own, a missing `event` was taken as a censoring, a missing weight was an error, and `nbins` took its quantiles also from rows dropped afterwards; now such rows are dropped once, before the classes, as R does | high | 1.33.0 | 1.44.3 | independent review |
| TS9 | `fisherTest` with a vector (not a table) failed with "all entries of the table are zero"; now R's "if 'x' is not a matrix, 'y' must be given" | low | 0.5.0 | 1.44.3 | independent review |
| TS8 | `jonckheereTest` with a repeated entry in `levels` reordered the groups silently (JT 4 for 12); now R's "factor level [k] is duplicated" | medium | 0.10.0 | 1.44.3 | independent review |
| TS7 | A number option given as null (`p` and `confLevel` of `binomTest`, `r` and `T` of `poissonTest`, `or` of `fisherTest`, `confLevel` of the proportion, table and interval functions) became its default silently; null is now an error as NaN (D1463) | medium | 0.5.0 | 1.44.3 | independent review |
| TS6 | `fisherTest`'s exact test of a table larger than 2 x 2 had no limit: a 5 x 5 table of n = 250 ran out of memory after about 90 s and crashed the process (it cannot be caught); it now stops with an error that suggests simulatePValue at 1e8 steps (about 1.5 GB, D1462) | medium | 0.5.0 | 1.44.3 | independent review |
| TS5 | `chisqTest` (and `propTest`, `propTrendTest`) with counts given as strings (cells read from a file) joined them as text and returned a wrong statistic (X-squared 328 for 1.456); now R's "invalid 'type' (character) of argument"; `fisherTest` and `binomTest` gave misleading errors | high | 0.5.0 | 1.44.3 | independent review |
| TS4 | A number option given as null (`mu`, `ratio`, `confLevel`, `tolRoot` of the t, Wilcoxon, F, z, correlation, Ansari, Brunner-Munzel tests and `TukeyHSD`) became its default silently; null is a missing value (R's NA) and is now an error as NaN | medium | 0.5.0 | 1.44.3 | independent review |
| TS3 | `friedmanTest`, `quadeTest` and `pageTest` stopped on a transformed response (`"log(y) ~ w | b"`) with "object 'log(y)' not found"; `tTest` and `wilcoxTest` did not take expressions inside `Pair()` | medium | 0.11.0 | 1.44.3 | independent review |
| TS2 | `aov` with an `Error()` term ignored `naAction: "fail"` and left out the rows with missing values; R stops with "missing values in object" | medium | 1.43.0 | 1.44.3 | independent review |
| TS1 | `aov(x, g)` (one sample with group labels) returned the residuals, fitted values and y sorted by group while `rows` gave the input order, so `residuals[i]` was not the residual of `x[i]`; a missing value left no trace in `rows`, `inputRowCount` and `naAction` | high | 0.6.1 | 1.44.3 | independent review |
| MT9 | `baujat` returned x and y only for the studies with weight, without saying which; after a study without weight they no longer lined up with the studies by position (now `studlab` too) | low | 1.20.0 | 1.44.3 | independent review |
| MT8 | `rmaMv` and `rmaGlmm`: a `btt` out of range gave a raw TypeError instead of metafor's message | low | 1.27.0 | 1.44.3 | independent review |
| MT7 | Lengths not checked: `metabias`' `counts` (Harbord, Peters; short ones tested fewer studies, long ones were cut), `metareg`'s rows of `mods` (extra rows ignored, too few a TypeError) and `rmaMv`'s `slab` (null labels) | medium | 1.20.0 | 1.44.3 | independent review |
| MT6 | `netmeta` stored an unknown `referenceGroup`, and `netsplit` then changed its comparison labels silently; now it is matched to a treatment as netmeta does (exactly, ignoring case, a unique start) or an error | medium | 1.20.0 | 1.44.3 | independent review |
| MT5 | `regtest` on an `rma` fit with moderators left the moderators out of the test, and an unknown `predictor` (e.g. metafor's "ni") was taken as "vi" silently; now the moderators stay and "ni", "sqrtni" and "sqrtninv" are supported, others are an error | high | 1.5.0 | 1.44.3 | independent review |
| MT4 | `metaSubgroup(..., {tauCommon: true})` estimated the common tau² by REML whatever estimator the overall fit used, which changed the subgroup random effects and Q.b | high | 1.20.0 | 1.44.3 | independent review |
| MT3 | `trimfill`, `metainf` and `metacum` ignored the fit's `levelMa` (95 % intervals), and `trimfill` also its Hartung-Knapp interval; meta uses both | high | 1.20.0 | 1.44.3 | independent review |
| MT2 | A missing or infinite moderator (NaN, null, ±Inf, also through a formula's data) dropped the whole moderator as "redundant" and kept every study in `rma`, `rmaMv`, `rmaGlmm` and `metareg` (a formula gave the wrong error "variable lengths differ"); now `rmaMv` and `metareg` leave the study out as R, `rma` and `rmaGlmm` stop (D1335, D1460) | high | 1.5.0 | 1.44.3 | independent review |
| MT1 | `predictRma` with a numeric vector `newmods` for a model of two or more moderators took each element as a prediction with the intercept added twice: wrong predictions, one per element; metafor takes the vector as one row | high | 1.5.0 | 1.44.3 | independent review |
| RG12 | `polrAnova`: runs of spaces stayed in the model labels (a pattern matched a backslash instead of white space) | low | 1.7.0 | 1.44.3 | independent review |
| RG11 | `btm`: a missing player became a player "null" with an ability of its own; R drops the contest | medium | 1.18.0 | 1.44.3 | independent review |
| RG10 | `clmPredict` without newdata, with `naAction: "exclude"` and a row of weight 0, returned values without the padding at the missing rows, later rows shifted | medium | 1.25.0 | 1.44.3 | independent review |
| RG9 | `dummyCoef` ignored the contrasts the fit records unless they were passed again: with `contr.sum` its values were wrong | high | 1.33.0 | 1.44.3 | independent review |
| RG8 | `loglm` on a data frame: NaN or undefined in a factor became a level whose empty cells counted as structural zeros (df 6 where R's is 7); a negative frequency was accepted (now an error, as `loglin`; D1459) | high | 1.17.0 | 1.44.3 | independent review |
| RG7 | `glmnet` and `cvGlmnet`: a missing lower or upper limit made every coefficient 0, a missing label in a string or multinomial y became a class of its own, a missing fold id made every cvm NaN (R stops in each case); a multinomial offset of zeros of the wrong length was accepted; an Infinity penalty factor and a lambda that is not decreasing were errors where R excludes the variable or sorts the lambdas | high | 1.8.0 | 1.44.3 | independent review |
| RG6 | `polr`: a missing value in the formula's `offset()` column was read as 0 and its row kept (R drops it); an `offset` option longer than the data was cut short without an error | high | 1.7.0 | 1.44.3 | independent review |
| RG5 | `nlsPredict` with newdata without a variable of the model returned NaN for every row instead of an error | low | 1.7.0 | 1.44.3 | independent review |
| RG4 | `multinom`: a response level whose rows all have weight 0 gave unbounded coefficients without a warning (nnet too); `multinomSummary`'s pseudo R² counted the rows of weight 0 in n | low | 1.14.0 | 1.44.3 | independent review |
| RG3 | `multinomPredict` with newdata after a factor made in the formula (`y ~ factor(g)`) failed with "object 'factor(g)' not found" | medium | 1.14.0 | 1.44.3 | independent review |
| RG2 | `nls`: a missing (NaN, null) weight was an error; R drops the row as a missing value | medium | ? | 1.44.3 | independent review |
| RG1 | `nls` with a self-starting model looked its starting values up by the parameters' names, not their position in the call (`SSlogis(x, a, m, s)` at another scale, `SSmicmen(conc, K, Vm)`, `SSasymp(t, a, b, c)`), and SSfol took Dose as its time with a fixed start for lCl: the fit failed where R fits | medium | 1.31.0 | 1.44.3 | independent review |
| MX7 | `lmerAnova` and `clmAnova` (Types II and III) used another rule than lmerTest for which terms contain a term, so a model whose larger term held a variable without its own margin (`y ~ x + f:x`, `y ~ h + h:f`, `y ~ h + h:x:f`) silently got other F or Chisq values; lmerTest counts only the variables coded by contrasts | high | 0.14.0 | 1.44.3 | independent review |
| MX6 | `kenwardRoger(fit).ddf(L)` with an L of the wrong width returned NaN (pbkrtest: an error); the result was the cached object itself, so that changing it changed later calls and emmeans | medium | 1.23.0 | 1.44.3 | independent review |
| MX5 | `confintLmer` and `confintGlmer` read a `level` that is not a number ("0.9") silently: NaN for Wald and profile, 0.9 for the bootstrap; the rows of a `parm` given out of order came back sorted | medium | 1.10.0 | 1.44.3 | independent review |
| MX4 | glmerPredict checked `newoffset`'s length against newdata's first column (a column the model does not use); `undefined` in newdata was not missing | medium | 1.0.0 | 1.44.3 | independent review |
| MX3 | glmer dropped the rows with a missing weight or offset before evaluating the formula's calls (`scale(x)`, `poly`, `ns`), so that they were formed on fewer rows than R's (other estimates), and glmerPredict's predictions disagreed with the fit | high | 1.0.0 | 1.44.3 | independent review |
| MX2 | `simulate`'s `reForm` matched a column by a part of its name (`(0 + x2 | g)` took `x` too) and refused `"~ 0"` with a space and a factor's columns | high | 1.6.0 | 1.44.3 | independent review |
| MX1 | `simulate` with `useU: true` or `reForm: null` and `newparams` without `theta` added the random effects twice (centred on Xβ̂ + 2Zb̂ instead of the fitted values) | high | 1.6.0 | 1.44.3 | independent review |
| CS7 | trimming a long run of blanks took time growing with its square (80 000 blanks: 10 s) | low | 1.36.0 | 1.44.3 | independent review |
| CS6 | the warning of a text read as EUC-JP said "neither valid UTF-8 nor valid Shift_JIS" also for bytes valid in Shift_JIS; the strict error counted the header and blank lines (line 3 where R says line 2); a short UTF-8 file with one broken byte was read whole as windows-1252 | medium | 1.36.0 | 1.44.3 | independent review |
| CS5 | `encoding: "UTF-16"` always read little-endian (a big-endian file was garbage without a warning); UTF-16 with a byte-order mark (Excel's Unicode text) was read as windows-1252 without `encoding`; ISO-2022-JP was read as UTF-8 with its escape sequences | high | 1.36.0 | 1.44.3 | independent review |
| CS4 | make.names did not put X in front of a name starting with an invalid character: `#` gave `.` (R `X.`), `(円)` gave `.円.` (R `X.円.`), a full-width space before 氏名 gave `.氏名` | high | 1.36.0 | 1.44.3 | independent review |
| CS3 | a leading blank (` 1`, a tab in TSV) made an integer column numeric; R keeps it integer (only a trailing blank makes it numeric); an integer `-0` was -0 | high | 1.36.0 | 1.44.3 | independent review |
| CS2 | readCsv dropped blanks after a closing quote (`"x" ,1` gave `x`); R 4.6.2 keeps `"x "` unless strip.white | high | 1.36.0 | 1.44.3 | independent review |
| CS1 | readCsv kept a line break inside quotes as written (`"x\r\ny"`, `"x\ry"`); R reads `"x\ny"` | high | 1.36.0 | 1.44.3 | independent review |
| FM15 | `rma` with a moderator given as a vector named its coefficient "" (metafor: "mods") | low | 1.20.0 | 1.44.2 | independent review |
| FM14 | 9999.7 was printed as `1.000e+4`; CJK extension characters, emoji and combining marks misaligned tables; a line break in a cell broke the table (Markdown too); aliased coefficients showed NaN where R prints NA; `prop 3` and the fallback word `parameter` were not translated; a one-column data frame named `warnings` was shown twice | low | 1.39.0 | 1.44.2 | independent review |
| FM13 | a locale of one's own without `labels`, `messages` or `terms` failed with a TypeError; `localeEn()` and the other locales returned the library's own dictionaries, so that editing one changed every later output; `resolveText({ msg: "toString" })` threw | medium | 1.39.0 | 1.44.2 | independent review |
| FM12 | an alternative other than two.sided, less and greater (jonckheereTest's increasing) was printed as the dictionary key `alternative.increasing.plain` | medium | 1.39.0 | 1.44.2 | independent review |
| FM11 | contingency tables (`xtabs`, `propTable`, `addmargins`, `marginTable`) were shown as a flat list of counts without level names (`addmargins` with no count at all); medpolish's row effects, column effects and trace joined in one table when they had one length | medium | 1.39.0 | 1.44.2 | independent review |
| FM10 | `emmSummary` with a model variable named as one of its columns (`df`, `SE`, `p.value`, ...) overwrote the variable with that column (the degrees of freedom shown as the levels); now an error that asks to rename the variable | high | 1.23.0 | 1.44.2 | independent review |
| FM9 | `split()`'s groups (the data's levels) were shown as labels: a level `df`, `estimate`, `se` or `aic` became the degrees of freedom, the estimate, the standard error or AIC | high | 1.39.0 | 1.44.2 | independent review |
| FM8 | a column of the user's data named `names`, `labels`, `levels`, `groups`, `values` or `strata` became the row names (its header and the row numbers lost); a column named like an internal field (`standardErrors`, `usedRows`) was dropped silently | high | 1.39.0 | 1.44.2 | independent review |
| FM7 | tapply's result `{ dim, dimnames, values }` was shown without its names, and without its values when there were more than four ("dimensions 12" alone) | medium | 1.39.0 | 1.44.2 | Jev (judging model) |
| FM6 | a matrix named `P` that is not p-values (kalmanLike's covariance) was labelled "p-value" and could be printed as "< 0.0001" | medium | 1.39.0 | 1.44.2 | Jev (judging model) |
| FM5 | `emmeans(fit, "pairwise ~ g")` (a list of the means and the contrasts) was formatted as an empty string | medium | 1.39.0 | 1.44.2 | Jev (judging model) |
| FM4 | matrices given as `{ rows, columns, values }` (rlmSummary, rlmVcov, the confint of polr and nls) were shown without their row and column names (numbered [1,], [,1]); a result shown as a table alone lost its warnings | medium | 1.39.0 | 1.44.2 | machine check |
| FM3 | a test with two parameters printed them as `num df,denom df = 4, 4` (R: `num df = 4, denom df = 4`; var.test, oneway.test); worded names of statistics (number of successes) were not translated | medium | 1.39.0 | 1.44.2 | machine check |
| FM2 | about 470 names of result properties and of R's table columns (glmAnova's Deviance and Resid. Df, polrAnova's padded `   Df`) had no dictionary entry and were shown in English, split into words, in every language | low | 1.40.0 | 1.44.2 | machine check |
| FM1 | format translated or rewrote the column names of the user's data: a column `df`, `mean` or `p` of `fromRows`, `readCsv` and the other data functions was shown as the degrees of freedom, the mean or a p-value (自由度 in Japanese), and `Sepal.Length` as "sepal length" | medium | 1.39.0 | 1.44.2 | machine check |
| Q1 | `qccGroups` put the value of a row with a missing label into a group "null"; R leaves the row out (and a NaN label is a group of its own) | medium | ? | 1.44.1 | independent review |
| M10 | `lmerPredict` and `glmerPredict` took the number of rows of `newdata` from its first column even when the model does not use it ("variable lengths differ" where `lm` predicts) | medium | ? | 1.44.1 | independent review |
| F8 | A distribution parameter given as `null` in the options was the default (`dnorm(1, { mean: null })` used mean 0); R's `NA` gives NA | medium | ? | 1.44.1 | contract audit |
| F7 | A missing value given as `null` in numeric input was counted as 0 by about 330 functions (`mean([1, null, 3])` was 4/3), though the documentation and the data-file readers give missing values as `null` | high | ? | 1.44.1 | contract audit |
| F6 | Calls that spread a data-length array into arguments (`Math.max(...x)`) failed with "Maximum call stack size exceeded" beyond about 100,000 values (`survfit` and `survreg` of 300,000 rows, `rbind`, `cbind`, `lda`) | medium | ? | 1.44.1 | independent review |
| F5 | `arima` fitted a negative order such as (-1, 0, 0) without error, and failed with the engine's error on an empty, short or fractional order (R: an error, and 1.5 is 1) | high | ? | 1.44.1 | contract audit |
| F4 | Empty input failed with the engine's error ("Cannot read properties of undefined") in `cov`/`cor` of a matrix without columns, `netmeta`, `discomb`, `betareg`, `rq`, `rma.mv`, `rma.glmm`, `manova`, `terasvirtaTest`, and in `predictSpline` and `polySpline` with a malformed spline object | low | ? | 1.44.1 | contract audit |
| S13 | `survfit`'s robust variance of more than 300 subjects (right-censored, no id) was NaN for weights near 1e200 or 1e-200 | high | ? | 1.44.1 | tests |
| S12 | `survSplit` wrote a 1/2 status as it was on the last piece and 0 on the others (mixing 0/1/2), TRUE/FALSE as booleans, and did not split a row with only its status missing; R writes the status as Surv reads it | low | ? | 1.44.1 | independent review |
| E13 | The note "Results may be misleading due to involvement in interactions" was missing for a `nuisance` factor (or a factor averaged by an earlier `emmeans`) that interacts with the means' variables | low | ? | 1.44.1 | independent review |
| S11 | `survreg` ordered numeric strata as text (1, 10, 11, 2) | low | ? | 1.44.1 | independent review |
| S10 | `survfitCoxph` `times` with NaN returned a row instead of an error | low | ? | 1.44.1 | independent review |
| S9 | `survfit`'s restricted-mean variance, counting-process risk sets and robust variance took cubic or quadratic time | medium | ? | 1.44.1 | independent review |
| S8 | `survfit` with an observation censored at Infinity failed in the default restricted mean | medium | ? | 1.44.1 | independent review |
| S7 | `survfit` with a formula did not record rows dropped for a missing weight or id | medium | ? | 1.44.1 | independent review |
| S6 | `survfitCoxph` merged tied times over rows the fit had dropped | high | ? | 1.44.1 | independent review |
| S5 | `survregPredict` without `seFit` did not pad excluded rows with NaN | high | ? | 1.44.1 | independent review |
| S4 | `survreg` formed strata from rows it had dropped (a stratum without data got a scale) | high | ? | 1.44.1 | independent review |
| S3 | `survreg` (vector form) read a null status as censored and made a stratum "null" | high | ? | 1.44.1 | independent review |
| S2 | `coxph` and `survfitCoxph` (vector forms) read null or undefined times and covariates as 0 | high | ? | 1.44.1 | independent review |
| S1 | `survdiff` counted a row with a null or undefined time as time 0 | high | ? | 1.44.1 | independent review |
| E14 | `emtrends` with `regrid: "response"` ignored a transformed `var` such as `log(x)` (it gave dμ/dx) | high | ? | 1.44.1 | independent review |
| E12 | `emtrends` with `counterfactuals` gave a misleading error | low | ? | 1.44.1 | independent review |
| E11 | `emtrends` on a constant covariate gave a misleading error about `deltaVar` (R also stops; the error now says why) | low | ? | 1.44.1 | independent review |
| E10 | `pairs` with many `by` groups re-inferred the whole grid per group | low | ? | 1.44.1 | independent review |
| E9 | `jointTests` took exponential time in the number of factors (6 factors over 4 minutes) | low | ? | 1.44.1 | independent review |
| E8 | Pairwise contrasts took cubic time in the number of levels (400 levels did not finish) | low | ? | 1.44.1 | independent review |
| E7 | `emmeans` on a grid ignored options that belong to `refGrid` | medium | ? | 1.44.1 | independent review |
| E6 | `emmConfint` with an unknown `adjust` (such as "Tukey") gave unadjusted intervals labelled as adjusted | high | ? | 1.44.1 | independent review |
| E5 | `emtrends` with `regrid: "response"` and `maxDegree` above 1 returned NaN without error | medium | ? | 1.44.1 | independent review |
| E4 | `emtrends` ignored `regrid` values other than "response" (the link-scale trend was returned) | high | ? | 1.44.1 | independent review |
| E3 | A `glmer` offset given as a column name made the grid fail | medium | ? | 1.44.1 | independent review |
| E2 | A `glmer` offset given as an array was 0 in the grid (the mean offset is used for glm and for `offset()`) | high | ? | 1.44.1 | independent review |
| E1 | The reference grid of `emmeans` ignored the fit's `levels` order (poly, consec, trt.vs.ctrl contrasts and row order wrong) | high | ? | 1.44.1 | independent review |
| I13 | Compressed streams allocated their declared size before decoding (up to 512 MiB) | low | 1.36.0 | 1.44.1 | independent review |
| I12 | A .dta (format 117 or later) cut in its closing tag was read without error | low | 1.37.0 | 1.44.1 | independent review |
| I11 | An unknown character set in a .sas7bdat gave a TypeError | low | 1.36.0 | 1.44.1 | independent review |
| I10 | The East Asian built-in date formats of Excel (27-36, 50-58) were read as numbers | medium | 1.36.0 | 1.44.1 | independent review |
| I9 | Dates outside the range of JavaScript's Date became "0NaN-NaN-NaN" with `dates: "iso"` | high | 1.36.0 | 1.44.1 | independent review |
| I8 | Value labels of .sav and .por were merged in quadratic time | medium | 1.36.0 | 1.44.1 | independent review |
| I7 | A tiny .xlsx with a huge used range exhausted memory | high | 1.36.0 | 1.44.1 | independent review |
| I6 | Rows and cells of .xlsx without closing tags took quadratic time and were dropped silently | high | 1.36.0 | 1.44.1 | independent review |
| I5 | An empty `<t/>` in .xlsx strings gave raw XML as the value | high | 1.36.0 | 1.44.1 | independent review |
| I4 | Phonetic readings (`<rPh>`) of Japanese text in .xlsx were joined to the strings (山田 read as 山田ヤマダ) | high | 1.36.0 | 1.44.1 | independent review |
| I3 | A .dta whose rows take 0 bytes looped over the declared row count (2^53 - 1 never returned) | high | 1.37.0 | 1.44.1 | independent review |
| I2 | XPORT V8 files cut at a record boundary were read with fewer rows and no error (the declared row count was not used) | high | 1.36.0 | 1.44.1 | independent review |
| I1 | A truncated .sav ended in a TypeError instead of the reader's error | medium | 1.36.0 | 1.44.1 | independent review |
| M9 | `glm` with a missing weight or offset failed with a TypeError when the data had a key whose value is `undefined` | low | ? | 1.44.1 | independent review |
| M8 | `undefined` in the weights was an error while `undefined` in a data column counts as missing | low | ? | 1.44.1 | independent review |
| M7 | An unrelated column of another length gave a "variable lengths differ" error that named the wrong variable | low | ? | 1.44.1 | independent review |
| M6 | `factor(g)` in a formula ordered string levels by UTF-16 code unit, a plain string column by code point (different baselines for characters beyond the BMP) | low | ? | 1.44.1 | independent review |
| M5 | `glm` with a formula ignored `intercept: false` (as `lm` applies it) | medium | ? | 1.44.1 | independent review |
| M4 | The check for new factor levels in `newdata` labelled numbers differently from the model frame (Inf rejected; 1 against the level "1.0" passed and predicted NaN) | medium | ? | 1.44.1 | independent review |
| M3 | `predict` with a matrix `newdata` for a formula fit with `offset()` terms dropped the offset silently | medium | ? | 1.44.1 | independent review |
| M2 | `predict` and `glmPredict` took the number of rows of `newdata` from its first column even when the model does not use it (valid predictions became NaN); the fit's offset column was not checked for length | high | ? | 1.44.1 | independent review |
| M1 | `glm` with a formula dropped the rows with a missing weight or offset before evaluating `scale()`, `poly()`, `ns()` or `bs()`, which then learned from fewer rows than in `lm` | high | ? | 1.44.1 | independent review |
| F3 | `coxme` fitted silently when a time, status, covariate or grouping column was shorter than the others (the other models give "variable lengths differ") | high | 1.26.0 | 1.44.1 | contract audit |
| F2 | `regtest` with `model: "lm"` counted a study with a missing estimate or variance (dfs one more, NaN statistic) instead of the error of `rma` | medium | ? | 1.44.1 | contract audit |
| F1 | `anova` of an `lm` fit and `aovSummary`: sums of squares 0 and F NaN for data near 1e12 with small differences (NIST SmLs07-09): a residual sum of squares below 1e-24 of the uncentred sum of squares was taken as rounding | high | ? | 1.44.1 | NIST StRD |
<!-- /reliability:bugs -->

Earlier releases list their fixes in [CHANGELOG.md](../CHANGELOG.md).
