# coxmeglmnet: coxme.ts, glmnet.ts, aovEz.ts, aovStrata.ts, aovStrataTables.ts, mauchly.ts, tukeyEda.ts

| id | file:line | fault | status | severity | new? |
|---|---|---|---|---|---|
| CG1 | coxme.ts:931 (step `1e-4*max(abs(x),0.05)`), 945, 972; mixedMinimiser.ts scales `max(1, max abs x)`, BOUNDARY_CANDIDATE | Random slope on a covariate with SD of about 3000 or more: variance returned as exactly 0, `converged: true`, no warning, though its maximum is elsewhere | confirmed | high | older (same in 1.49.1) |
| CG2 | same | Same cause, other outcomes: `(1+x\|g)` with x = calendar year, or SD >= about 3000: far from the maximum with a non-convergence warning, or an error | confirmed | medium | older |
| CG3 | aovStrata.ts:72, 92 (STRATUM_TOL), aovStrataTables.ts:84 (`1e-14 * colSS`) | A covariate with a large origin (epoch seconds or ms) silently loses its within-stratum row; its SS goes to Residuals and the other F tests change | confirmed | medium | older |
| CG4 | glmnet.ts:703 (`nullDev = deviance(y, eta0)`) | With a `penaltyFactor` of 0, gaussian/binomial/poisson `nullDev` and `devRatio` are relative to the fit with the unpenalised columns, not the intercept model; the multinomial is relative to the intercept model | confirmed | medium | nullDev older (1.49.1 checked, gaussian) |
| CG5 | glmnet.ts:1085-1096 | Multinomial automatic path with a `penaltyFactor` of 0: lambda max taken from the gradient at the intercept-only model, so the path does not start at the null fit of the penalised columns | confirmed | low | older (code not in the diff) |
| CG6 | coxme.ts:85-88 (doc of `vfixed`) against thetaFromSpec :811 | Doc says "the variances followed by the correlations"; the code reads (v1, r21, v2). `[0.5, 0.3, 0.2]` is taken as variances 0.5 and 0.2, correlation 0.3, without an error | confirmed | medium | older |
| CG7 | coxme.ts:488 (`join("/")`) | Nested `(1\|a/b)`: levels containing "/" can merge two different cells | confirmed | low | older |
| CG8 | glmnet.ts cvGlmnet and cvGlmnetMultinomial, `weightedMean` | A fold whose weights are all 0 makes every cvm NaN and lambdaMin = the first lambda, without a warning | confirmed (gaussian) | low | grouped mean older |
| CG9 | mauchly.ts:82 (`3 * k`) | p-value uses the number of measurements where the dimension tested belongs: the same test on the contrasts gives another p (differences 1e-5 to 4e-4) | confirmed inconsistency | low | older |
| CG10 | glmnet.ts:1377, 1603 (`>= 0.5`) | Binomial tie at exactly 0.5 goes to class 1; the multinomial fit of the same data gives class 0 | confirmed inconsistency | low | older |
| CG11 | coxme.ts:1022 | Collinear or constant fixed covariates, and `- 1` with a factor: the error blames "case weights too large" | confirmed | low | older |
| CG12 | coxme.ts:1299 (several fits) | Larger model first: chisq and df negative, p NaN, no warning | confirmed | low | older |

No fault was found in the hunks of 1.49.2 themselves.

"Older" means the code is not in the diff; CG1, CG3 and CG4 were also run on old.mjs. Scripts are in this folder (`u.mjs` has the generator).

## CG1 (c7.mjs, c6.mjs, c4.mjs, c2.mjs)
Data `mk(115,120,10,.25)` of c7.mjs, `coxme("Surv(time,status)~x+z+(x|g)")`.
- x with SD 1: IPL -372.03975, slope variance 0.078533, p of x 0.2392.
- x times 1e4 (all else equal): IPL -372.48985, variance 0, p 0.1074, converged true, warnings [].
- x times 1e4 with `vfixed` = 0.078533/1e8: IPL -372.03975, p 0.2392.
Why right: x -> cx, variance -> variance/c^2, beta -> beta/c leaves the model unchanged. The library's own likelihood at that point is higher by 0.45 than the maximum it reports, so the reported point is not the maximum.
Also c3.mjs seed 3, x times 1e4: variance 0 and IPL -246.48987, against -246.38226 (z of x 5.263 against 4.612).
Frequency, 30 data sets (120 rows, 10 groups, slope SD 0.25), counted when 2*(IPL difference) > 1e-3: x times 100 and 1000: 0 wrong; times 3000: 4 wrong silently; times 10000: 7 wrong silently, 12 with the warning, 1 error. Covariates of that size: steps per day, income, cell counts.
Likely cause (from reading): theta is about SD/unit = 1e-5, below the difference step (5e-6 at least), the Hessian step (1e-4) and the boundary threshold (1e-4), which are all relative to max(1, ..). The fixed covariates are scaled before the fit (`scales`), the random slopes and shrinkage columns are not.

## CG2 (c6.mjs, c3.mjs)
c6.mjs: x = round(2010 + 5 v), `(1+x|g)`: IPL -300.16316, variance of the slope 0.180, not converged (warning). x - 2010: IPL -298.91293, variance 0.743, converged. The two are the same model (T unrestricted), so the maxima must agree. c2.mjs: x times 1e5 with `(x|g)` or `(1+x|g)`: error "did not converge". Shifts of +2000 for a covariate used only in the fixed part are harmless.

## CG3 (s3.mjs)
`aov("y~a+t+Error(id)")`, 8 subjects, 6 trials 10 s apart, t in seconds.
- t from 0, or + 1e6, or + 1e8: Within: a F 7.9058, t df 1 SS 29.0924 F 32.21, Residuals df 38 SS 34.3215.
- t + 1.7e9 (epoch seconds), and the same in ms: Within: a F 4.3914, Residuals df 39 SS 63.4139; no t row, no warning.
Why right: the intercept is in the model, so adding a constant to t cannot change the strata; the values t + 1.7e9 are exact integers. The threshold compares the squared projection with the column's own squared length including its mean ((10/1.7e9)^2 = 3e-17 < 1e-14). `lm("y~id+a+t")` also loses t at that origin.

## CG4, CG5 (g2.mjs, g1.mjs, g3.mjs)
gaussian, `penaltyFactor: [0,1,1,1]`, lambda 100: coefficients (0.948, 0, 0, 0); nullDev 89.04, devRatio 0. The total sum of squares about the mean is 179.89 and 1 - RSS/TSS of the fit's own predictions is 0.505. The multinomial with the same option gives devRatio 0.085, not 0. nullDev is documented as the null-model deviance, as R's; as I remember glmnet's help page, that null model is the intercept model (not checked here: no R). devRatio also decides where an automatic path ends (fdev, devmax). Coefficients and predictions at a given lambda are right.
CG5: multinomial, same option, automatic path: at the first lambda a penalised column is already nonzero (g1.mjs, grouped: columns 1 and 4), while for the other three families only column 1 is.

## CG6 (c6.mjs)
`vfixed: [[.5,.3,.2]]` with `(1+x|g)`: varCorr variances 0.5 and 0.2, correlation 0.3. By the doc's first words: variances 0.5 and 0.3, correlation 0.2. (The same sentence then says "by column of the lower triangle", which is what the code does; the text contradicts itself.)

## CG7 (c6.mjs)
a in {1, 1/2, 3}, b in {2/5, 5, 6, 7, 8, 9}: (1, 2/5) and (1/2, 5) both become "1/2/5". 8 levels and IPL -319.0812 at fixed variances; with "_" instead of "/" 9 levels and -318.8717. Names of levels must not matter.

## CG8 (m1.mjs)
4 folds, weight 0 on fold 3: cvm all NaN, lambdaMin = lambda1se = lambda[0], no warning. Without the rows cvm is 2.124, 1.008, ... with its minimum at the second lambda.

## CG9 (m1.mjs)
`mauchlyTest(Y, {X:"~1"})` against `mauchlyTest(Y C)`, C orthonormal Helmert contrasts: same W to 1e-15 and the same hypothesis, but p 0.642954 / 0.642737 (n 8, k 5), 0.196040 / 0.195610 (n 7, k 6). By the expansion as I know it the term is 3p with p the dimension tested. I believe R has the same (from memory, not checked).

## CG10 (g2.mjs)
Balanced 0/1 y, first lambda: a0 = 0, all probabilities 0.5: binomial gives 1, multinomial gives "0". I believe R's binomial gives the first class at a tie (from memory).

## CG11, CG12 (c5.mjs)
`x + x2` with x2 = 2x+1, a constant column, `x+f-1`: "the penalized information is numerically singular (case weights too large for the penalty?)". `coxmeAnova(larger, smaller)`: chisq -7.62, df -1, p NaN.

## Read and tested without a fault
All seven files were read completely, and the diff.
- coxme: IPL, PPL, PL, beta and ranef against an independent dense Laplace computation (Breslow, (start, stop], strata, weights, offset, correlated slope at fixed variances): equal to 1e-13. Variance 0 against coxph (offset; strata, weights and (start, stop]). Weights against repeated rows (Breslow). Row order, time unit, unit and origin of a fixed covariate, with random intercepts, nested, crossed, shrinkage and strata terms, Efron and Breslow. Offset: constant, linear in x. Missing values in x, factor, group, offset, weights against rows removed. coxmeAnova with offset, strata, interactions, missing rows, contrasts and levels.
- glmnet: all four families, alpha 1, 0.4, 0: units and origin of columns, row and column order, weights against repeated rows, zero weights against rows removed, automatic paths. Limits, penalty factors, weights and offset together against random search on the objective. Two-class multinomial against binomial (ridge). Collinear columns, large and rare counts, p > n.
- cvGlmnet: every measure of every family recomputed independently at one lambda (0 difference), including the new weighted AUC; row order, repeated rows, units.
- aovEz: types 2 and 3, GG/HF/none, unbalanced: order, names, unit, origin, order of within factors, missing response against subject removed, repeated rows; paired t; against aov with Error(); generalized eta squared by hand; between-only against car's Anova.
- aov with Error(): order, names, units, offset, unbalanced data, sums of squares adding up, modelTables effects, seContrast.
- mauchlyTest: column order, unit, origin. medpolish and line: identities, units, order, a missing value.

## Not reached
- coxme: the sparse approximation (50 groups or more), `control.iterMax`, monotone likelihood, the accuracy of `(1|g)+(x|g)` over many data sets.
- glmnet: dfmax/pmax/devmax, standardize false with limits for the multinomial, tolerance at default `thresh` for collinear multinomial fits (probabilities up to 1.5e-3 off at the smallest lambda, reported converged; I did not judge it a fault).
- aovStrata: numeric variables inside Error(), user contrasts, seContrast on unbalanced data.
- The minimiser's other users (lmer, glmer, clmm) may share CG1; not in my part.
- No comparison with R was possible.
