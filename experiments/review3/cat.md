# Part "cat": polr, clm, clmCore, clmm, multinom, loglin, betareg, tobit, bradleyterry, emmOrdinal

Lines are of lib/src/models. Scripts t1..t15.mjs and h.mjs (data) are in this folder. All "older" labels of C1-C5, C7, C9 were run on old.mjs too (t15.mjs): same output.

| id | file:line | what | status | severity | new? |
|---|---|---|---|---|---|
| C1 | clmm.ts:620-714 (hStep 620, atBound 644, nearZero 655, Hessian steps 676 and 714) | random slope on an uncentred or large covariate (`(year \| s)`): wrong maximum, slope and SE, often code 0; from values of about 200 code 1 with SE NaN and no warning | confirmed | high | older |
| C2 | polr.ts:836 (and 931, 973), multinom.ts:638, clm.ts `beta: Object.fromEntries` + clmAnova, betareg.ts `build` | factor `g` with level "2" and a column `g2`: two coefficients of one name; one is overwritten or the first is used twice | confirmed | medium | older |
| C3 | clmm.ts:556 (hasInt / xIdx) | `y ~ 0 + g + (1 \| s)`: not identified, one parameter too many (edf, AIC + 2), SE about 1356, no warning; clm and polr drop the column | confirmed | medium | older |
| C4 | clm.ts:509-512 (S scaled, not centred) | scale covariate with a large mean (`scale: "~ year"`): stops short of the maximum, zeta wrong, SE NaN; warns "Hessian is numerically singular" | confirmed | medium | older |
| C5 | polr.ts:1058-1135 (profileConstrainedFit, tolerance at 1078, unscaled columns) | profile limits of the OTHER slopes are NaN when a covariate is about 1e6-1e7 (income in yen); warns | confirmed | medium | older |
| C6 | clmm.ts optimiser start theta = 1 | local optimum for a slope covariate of small size (0-0.05): logLik 0.87-1.8 too low, code 1, no warning | confirmed | medium | older |
| C7 | clm.ts:656-679 (Theta at numeric nominal variables = 0) | valid fit called "invalid", code -3, when a numeric nominal covariate is far from 0 | confirmed | low | older |
| C8 | multinom.ts:382 | finite maximum with one outlying x: "the maximum of the likelihood does not exist (separated data)", converged false | confirmed | low | older |
| C9 | multinom.ts:489 (n = number of rows) | Cox-Snell and Nagelkerke R2 with frequency weights use the number of rows, not of cases; D0744 says rows | confirmed | low (documented) | older |
| C10 | polr.ts:949, multinom.ts:634 | `undefined` in a factor of newdata: "new level undefined"; clm and betareg take it as missing | confirmed | low | older |
| C11 | clmm.ts:971 | `conditional: true` with newdata without the group column gives population predictions without a word | confirmed | low | older |

No fault found that is new in 1.49.2.

## C1 (t4.mjs, t14.mjs, t15.mjs)
15 subjects, t = 0..7, 3 categories, `clmm("y ~ t + (t | s)")`. An unstructured random intercept and slope with free thresholds is the same model for t and t + c: (b0 + b1 t) = (b0 - c b1) + b1 (t + c), and the thresholds take c beta. So logLik, beta_t and its SE cannot change with c.

| t | logLik | beta | SE | code | warning |
|---|---|---|---|---|---|
| 0..7 | -118.64053 | 0.39227 | 0.13943 | 0 | - |
| +10, +60 | same | same | 0.1394 | 0 | - |
| +200 | -118.6405 | 0.3923 | 0.1365 | 1 | none |
| +500 | -118.6405 | 0.3924 | NaN | 1 | none |
| +2015 | -121.70569 | 0.32647 | 0.08472 (z 3.85, p 1.2e-4 for 2.81, 0.0049) | 0 | only "a variance parameter is at its bound 0" |

sd of the slope 0.0011 for 0.384; maxGradient 0.42 with code 0. Three more data sets (seeds 11, 17, 23): at +2015 logLik lower by 0.35, 0.79, 0.09. At +200 all four give code 1 without a convergence warning, three with SE NaN.
`(0 + t | s)` with t times m (sd times 1/m, same model), seed 5: logLik -120.43282 (m = 1), -120.60351 (3650), -120.63865 (1e4), -122.00486 with sd 0 (1e5); code 0 in all, though maxGradient is 25331 and 56428 for the middle two; from 3650 the warning "very different scales".
Why: theta is searched in the covariate's own units with absolute steps (1e-5 and 1e-3 times max(1, |theta|)) and absolute bounds (1e-4, 1e-8), but the sd of a slope is of order 1/|x|; and an uncentred x makes intercept and slope nearly collinear. The fixed columns are centred and scaled, the random ones are not. A cure: centre and scale the columns of Z with the inverse map on Lambda (an unstructured term with an intercept), only scale otherwise. A code 1 should also be put in `warnings`.

## C2 (t3.mjs, t13.mjs)
`g` = "1","2","3", `g2` numeric; the same data with the names `gg` and `x` is the right answer (names do not enter the likelihood). Both logLik are equal, -190.84189.
- polr: coefficients {g2: 0.70376, g3: 0.34377}; right {ggb: 1.08063, ggc: 0.34377, x: 0.70376}: one is lost. polrPredict, row 1: 0.6692 0.0523 0.1817 0.0968, right 0.5183 0.2765 0.1453 0.0598. polrSummary puts 0.70376 with the SE of the factor's coefficient and shifts the cut-points against their SE; polrConfint has 2 rows for 3 and the level's limits are those of a coefficient that is not its own.
- multinomPredict with newdata: 0.2578 0.2410 0.2433 0.2579, right (and without newdata) 0.5980 0.2364 0.1013 0.0642.
- clmAnova: chisq 0.872 (1 df) and 17.446, right 8.669 (2 df) and 26.298. `fit.beta` loses one; `fit.coefficients` is right. clmPredict and clmmPredict with newdata: a wrong error.
- betaregPredict with the fit's own data as newdata: 0.5488 0.3959 0.5488, `fit.fitted` 0.6407 0.3480 0.6041.

## C3 (t6.mjs, t7.mjs, t15.mjs)
The thresholds are the intercept, so g has 2 free coefficients of 3. clmm("y~0+g+(1|s)"): edf 7, AIC 399.248, warnings []; clmm("y~g+(1|s)"): same logLik, edf 6, AIC 397.248. SE of all fixed parameters 1355.6; convergence.code is 1 but nothing is in `warnings`. clm gives gc = NaN and edf 5 in both forms, polr warns.

## C4 (t11.mjs, t12.mjs)
exp((z + c) zeta) = exp(c zeta) exp(z zeta), and the constant goes into the thresholds and beta: same maximum for every c. `clm("y ~ x", d, {scale: "~z"})`, n = 200: zeta -0.032826, p 0.222; z + 100: same; z + 300: right estimate, code 1, SE NaN, 136 iterations; z + 1000: zeta -0.01465, logLik -0.230; z + 2000: zeta -0.00621, logLik -0.492, 200 iterations. Same with two more data sets. clmConfint is then NaN. D0854 says large common values give the same fit. Centring S (with exp(centre zeta) put back into alpha and beta) removes it.

## C5 (t1.mjs, t12.mjs, t15.mjs)
polr("y ~ x + z + g"), z times m: only z's limits may change (by 1/m). Right to m = 3e5 (z to 3e6, n = 150); at 1e6 one or two limits of x or gc are null, at 1e7 (x times 1e7, t1.mjs) all those of the other slopes. n = 1500, income 1e6-9e6: upper limit of gc null; clmConfint gives 0.20837 (as does polr with income rescaled). The score tolerance 2e-11 W is applied to the derivative in the raw units of the free slopes, below its rounding.

## C6 (t4.mjs, t5.mjs)
Same model with t times m. Seed 8 of t5 (10 subjects): logLik -61.7565 at m = 0.1, 1, 10, 30; at m = 0.01 -62.6225, beta m 0.3535 for 0.4300, SE 0.1636 for 0.2375, code 1, not in `warnings`. Seed 4, m = 0.1 and 0.01: 0.0058 lower. Seed 5 of t4, m = 0.001: -120.4328 for -118.6405.

## C7 (t11.mjs, t15.mjs)
nominal "~z" with z + 2000: same logLik (difference 2e-13), but code -3 and "Not all thresholds are increasing: fit is invalid", because Theta is evaluated at z = 0. The fit for the data's z is valid. What R does here I do not know.

## C8 (t13.mjs)
200 rows, one x = 60 in the top category, the others within 2: coefficients 0.48, 0.67, 1.08 with SE 0.18, 0.18, 0.21, gradient below the tolerance: the maximum exists. A fitted probability below 10 eps at the outlier is taken for separation.

## C9 (t7.mjs)
Weights 1-3 against the rows repeated: SE and McFadden equal; Cox-Snell 0.3724 against 0.2036, Nagelkerke 0.3738 against 0.2177. exp((2/n)(l0 - l)) needs n in the units of l, the cases. For a table with counts as weights the value goes to 1.

## C10, C11: t13.mjs and t6.mjs, as in the table.

## Read completely; tested without a fault
- clm: log-likelihood by hand for 5 links with weights, offset, scale, numeric nominal, scale offset; weights against repeated rows for 4 threshold structures with scale and nominal; vcov against a numerical Hessian; SE of the probabilities against the delta method; profile limits against refits with an offset; nominal and scale tests against direct fits; Types I-III; slice; aliased columns; no intercept; 25 cauchit data sets from several starts (polr too).
- 1.49.2 hunks: calls in `nominal` (factor(k), factor(k)*log(z), 0 + factor(k), poly); offset() terms of polr in every form, in the fit, newdata and emmeans, and the offset option; clmmPredict with a logical group; `(0 + x | s)` with quadrature; tobitSummary with an aliased column; btm with a missing outcome against the row removed; case weights of the emmeans grids (checked for prob); the long column in multinom (read only).
- polr: against clm for 5 links, profile limits by refit, weights, start and tolerance, newdata with factor(), poly, scale, log, offsets.
- clmm: quadrature against numerical integration for 5 links with weights and offset; weights against repeated rows; crossed terms with the rows permuted; nested; missing values; conditional predictions with slopes.
- multinom: penalised value by hand with decay and weights; weights against repeated rows; missing values; naAction "exclude" with weight 0 (clm, polr, multinom).
- loglin, loglm: against Poisson glm (deviance, df, fit), residuals, structural and repeated cells, numbered dimensions, nested arrays. The default eps = 0.1 is absolute, so a table of proportions stops after one cycle (LR 40.52 for 39.44): as R, documented (D0772).
- betareg: likelihood and gradient by hand for 6 x 2 links, ML/BC/BR with weights against repeated rows, BR under a change of units, predictions. tobit: likelihood, gradient, SE and Wald test by hand for 4 distributions; response times 1e12.
- btm: against glm, with home advantage and swapped players; random effects against an independent REML of the working model for 3 links.
- emmOrdinal: 6 of the 7 modes run; prob checked against predict for clm, clmm and polr.

## Not reached
symmetric thresholds with nominal effects in emmeans; mode "scale" (only an `at` error seen); emmeans of fits with aliased columns; numerical check of the BC/BR adjustment; betareg residual types beyond reading; tobit with positive-response distributions; qvcalc against an independent minimisation; format() of these fits; comparison with R (not available).
