# Block K: findings of the mechanical search (units, ties, rows, names)

Library: commit 57968ee7a (blocks J1 to J6 merged, J7 to J10 not). Control: commit 206ec9377 (before the repairs of the third review).
Every "confirmed" row has its smallest call in `repro.mjs` (`node repro.mjs K2`), which prints WRONG or ok.
"R" = checked with R in the container. G, g: a factor; `G2`: a numeric variable. None of them stands in `docs/differences-from-r.md` or in experiments/review3 except where said.

## Confirmed

| id | functions | call | output | right value and why | kind | severity | cause |
|---|---|---|---|---|---|---|---|
| K1 | lmer and glmer fits: `emmeans`, `lsMeans`, `pairs`, `jointTests`, `lmerPredict`, `glmerPredict` | `emmeans(lmer("y ~ G2 + G + (1\|s)"), "G")`, G with levels 1, 2, 3 beside a numeric `G2` | means 117.1, 117.1, 116.9; predictions 124.7, 91.3; glmer means 115 (log odds) | 32.48, 35.56, 32.20; 32.19, 32.70; -0.86, 3.37, -5.65: the same data with `G2` renamed `X`. No warning | D | high | the column of the level "2" and the variable have one name, `G2`, and columns are looked up by name (`mixedPredict.ts:352`, `colNames.indexOf`). The fit itself is right. 1.49.1 the same |
| K1b | `coeftest`, `coefci` of every fit with coefficients (lm, glm, all families) | `coeftest(lm("y ~ G2 + G"))` | p of G2 0.814, its interval -4.1 to 5.1 | p 0.000047 (summary of the same fit, and with `X`): the standard error is that of the level "2" | D | high | `coeftest.ts:182`, a Map from names to positions keeps the last one. With `vcov: vcovHC(fit)` given, the values are right |
| K1c | `emmeans`, `jointTests` of polr; `emmeans` of clmm | the same with `polr("o ~ G2 + G")`, `clmm("o ~ G2 + G + (1\|s)")` | polr: 0.354, 0.354, 0.247; clmm: NaN | polr -0.474, 0.354, -0.581; clmm -1.41, 1.64, -1.75. polr warns that a column is now called `G2.1`, the means do not follow it | D | high (polr), medium (clmm) | rest of review3 cat C2: the fits and predictions are repaired, the grid is not |
| K2 | `rq` (method "br", the default), `rqSummary` "nid", `rqPredict`, `rqAnova` | `rq("y ~ x + w", tau 0.25)` with x + 2000 (calendar years) | sum of the check losses 152.1; in another data set a slope with p 0.18 for 0.0007 | 135.6: the same model in another origin has the same minimum; method "fn" and R give it. x + 100 and x + 45000 are right | A | high | the simplex stops at a vertex that is not the minimum; no warning. "nid" is wrong even where the fit is right (p 0.000015 for 0.0042), as it uses two more fits. 1.49.1 the same. D1608 says that the loss is never larger than that of R's vertex: not true here |
| K3 | 28 functions with the groups or states in a vector: `kruskalTest`, `leveneTest`, `flignerTest`, `tukeyTest`, `TukeyHSD`, `dunnTest`, `dunnettTest`, `gamesHowellTest`, `scheffeTest`, `tamhaneT2Test`, `pairwiseTTest`, `pairwiseWilcoxTest`, `jonckheereTest`, `dscfAllPairsTest`, `manyOneUTest`, `kwAllPairsNemenyiTest`, `kwManyOneDunnTest`, `williamsTest`, `free1way`, `aov`, `survdiff`, `survfit`, `cuminc`, `crr`, `lda`, `naiveBayes`, `qccGroups`, `vcovCL` | `kruskalTest(y, [1, 1, 1, 1, 2, "", 2, ...])` | the row is a fourth group "": p 0.070; `dunnettTest` takes "" as the control; `cuminc` with "" in the status: a third event, 0.107, 0.464, 0.429 | p 0.040; 0.515, 0.485: D1627 says that "" among numbers is a missing value; null and NaN, and "" in the formula forms, are left out | C | high | the labels are read before the type of the vector is looked at. `onewayTest` stops ("not enough observations"); `split`, `tapply`, `aggregate`, `xtabs` stop ("mixes number and string labels"): safe, but not D1627 either. review3 htest6 H6 is the form with `levels` |
| K4 | `loess` (formula), `predictLoess` | `loess("y ~ x", data)` with "" in any numeric column | the row stays with the value 0: fit 109.8 for 102.9 | the row left out, as for null and NaN and as in lm | C | high | `loess.ts:389`, `Number("")` is 0 |
| K5 | `survfit` / `survfitCoxph` with newdata, `survPlotData`, for `x * z`; `predictCrr`; `clmPredict` and `emmeans` of a clm with a scale model | x + 45000 (dates) | survival curve 1, 1, 1, ... or NaN; `predictCrr` 1 (another data set: 0) for 0.312; clm probabilities 0, 0, 0 and NaN standard errors | the coefficients are right (the slope is the same), so the curve is that of x: 0.873 ... 0.059; 0.312; 0.408, 0.198, 0.394 (their sum is 1). R stops for the Cox model ("NA/NaN/Inf in foreign function call") and its crr does not converge there | A | high: plausible numbers without a warning | exp() of a linear predictor that is not centred: a 0/1 column is centred at 0 but its product with x at the mean (`survfitCoxph.ts:315`); baseline at x = 0 (`competingRisks.ts:958`; D0641 says that logarithms prevent this, here they do not); exp(z zeta) at the raw z (`clm.ts`). The fit of the scale model was repaired (cat C4), what comes after it was not |
| K6 | `wilcoxTest` with confInt (normal approximation), `wilcoxTOST` | values in 1e-6 (mol/L) | limits -24 to 12, estimate 12 (in 1e-6): the whole range | -14 to -1, estimate -7.5: the same data in micromol; `tolRoot: 1e-10` gives it. x 0.001: estimate -7.84 for -7.52 | A | medium-high | `tolRoot` is absolute, 1e-4. **R does the same** (run); not in the list of differences. p is right |
| K7 | `lmerAnova` type 1 (weighted fit) | a weight NaN, null or "" | SS 2205.1 | 2180.6: the data without the row, and the same row with weight 0 | C | medium | rest of mixed2 X3: the cross product of all rows; repaired for weight 0 only. The two values differ little here, F and p with them |
| K8 | `arima`, seasonal; what is built on it | `arima(y + 2000, (0,1,1)(0,1,1)12)`, 72 months | error "non-finite value supplied by optim" at + 2000, 3000 and 5000 | coefficients -0.5517, -0.9994 (R), as at + 0, 100, 1000, 1500 and 45000 here | A | medium (false error) | the seasonal MA root is near 1: the transformed parameter overflows in a line search. At + 45000 the search stops 0.04 below R's log-likelihood. `autoArima` leaves out a model that fails, so its choice can change (not shown) |
| K9 | `nlsConfint` | `SSweibull(x, A, D, l, p)` with x * 1000 (g for kg) | limits of l and of p (lower): NaN, with a warning | l -24.09 to -14.19, p 1.687 to 2.845 (R, and the unit does not touch p) | A | medium | the profile's step is relative to a parameter that now is -18.6 and correlated 0.99. Also: `SSgompertz` with x * 0.001 (b3 = 1e-162): the limits of A and b2 are too narrow (96.6 to 100.3 for 94.6 to 103.0), the warning names only b3; R stops |
| K10 | `aggregate`, `manova`, `friedmanTest`, `quadeTest`, `pageTest` (formula) | `aggregate("血圧 ~ 群", data, f)` | "the left-hand side must be a variable ..."; "unsupported MANOVA response expression: 血圧"; "incorrect specification for 'formula'" | the result with `y ~ g`: lm, lmer, aov, kruskalTest, xtabs and the others take these names | D | medium (false error) | names tested with /^[A-Za-z.].../ (`data/grouping.ts:371`, `testFormula.ts` NAME, `manova.ts`) |
| K11 | `aggregate`, `manova` | "" in the response | "column 'y' to summarise must be numeric", "response must be numeric" | the row left out, as null and NaN (D1627) | C | low (error) | "" not read as missing |
| K12 | `coxph` with `frailty()`; `coxph`, `coxme`, `survreg` | weights with "" or 0 | with frailty: taken as weight 0, n counts the row (30 for 29; the estimates are right). Without: "Invalid weights, must be >0" also for "" | one rule: "" left out as NaN is; 0 refused, as in coxph | C | low | siblings of lm L11 |
| K13 | `forecastArima`, `autoArima` (d = 1) | y + 45000 | sigma2 50.1 for 20.7; the 95 % interval of the first forecast 1.5 times as wide | the origin of a differenced series has no information | A | medium, **R the same** (run) | the diffuse prior 1e6 leaves a first residual of 45: known as tsmodels T8 (which speaks of 1e5 times sigma; here 1e4 already doubles sigma2) |
| K14 | `clmConvergence`, `clmScaleTest` | x + 45000 or x * 1e6 | error "computationally singular"; `clmScaleTest` NaN at + 2.46e6 | the values of x: the fit itself is right there | A | low | Hessian in raw units |
| K15 | `glmer` | `glmer("b ~ x + (1\|s)")` with x + 2.46e6 (Julian day), binomial, poisson, Gamma | error "did not converge" | the fit of x; + 45000 is right | A | low (false error) | the origin is not taken out, as lmer now does (mixed1 M3) |
| K16 | `match` | covariate (v + 370) / 10, integers v | tied controls are not seen as tied: 1 match for 2 | the integer data have ties of the distance; / 100 again gives others | B | medium | distances compared exactly after rounding (D0713 states the rule: "exactly equal"; R's Match has `distance.tolerance` 1e-5. The consequence for decimals is not stated) |

## Suspected or a matter of choice

| id | functions | what | why not above |
|---|---|---|---|
| S1 | `emmeans`, `refGrid`, `pairs` of `x * G` | a row of weight 0 counts in the mean of a covariate (a wild x = 100 there: means 17.2, 17.7 for 5.75, 6.25) | **R's emmeans the same** (run); against the rule that such a row is left out (D0518, D0594); not in the list of differences |
| S2 | `rqSummary` "rank" | one of ten limits moves by 0.8 % with the unit of a covariate (-1.370, -1.359) | non-unique solution (integer data); R gives -1.355 in both units |
| S3 | `lmerContest`, joint F | denominator df 33.0, 40.1 and 38.7 with x in units, x 1000, x 1e6 | F the same; lmerTest's df use the eigenvectors of L V L', which depend on the unit |
| S4 | `vcovHC`, `vcovCL` | lose digits with an origin of 2.46e6: 1 to 5 % with `x * z` (HC p 0.104 to 0.135) | metaan M5, known; still there |
| S5 | `emmeans` of `x * z`, `smoothSpline` residuals | 0.5 % and 1.5 % at + 2.46e6 | digits; below what a user sees |
| S6 | `glm` inverse.gaussian, `geeglm` | y x 10 or x 0.001 changes results in the third or fourth digit (`drop1` p 0.2 to 2 %) | the stopping rule has a unit (0.1 in the deviance; geese's eps), as R |
| S7 | `drop1`, `extractAIC`, `step`, `stepAIC` | rows of weight 0 count in n; `extractAIC` of lm and glm gives one degree of freedom more for each such row (5 becomes 6), which with k other than 2 changes a glm's value too | lm L6, known, R the same; another model is chosen here too |
| S8 | summaries of weighted fits | weight 0 rows count in `residDf` of `multinomAnova` and in the quantiles of the residuals of `glmerSummary`, `betaregSummary`; `nObs` of glmer | small; one rule would be better |
| S9 | formula names with a space or a colon | `lm`'s data can hold them, the formula language has no backticks, so the message is "unexpected character" | a missing feature, not a wrong number |

The other lines of the output (known.txt) were looked through in the grouped view of `show.mjs`, not one by one, and mostly from a relative difference of 1e-4 up; smaller ones are taken as lost digits.

## Seen again, in the blocks that are still open

J7 (smoothing, foundations): `ksmooth` box edge (RS8), `loess` / `anovaLoess` with weight 0 (RS5), `supsmu` with weight 0 and with tied x in another order (0.1 %, new), `cut`, `hist` "FD" (D9, D11), `ckmeans` BIC and `classIntervals` "maximum" and "hclust" (MV9).
J8 (agreement): `mcreg` cusum, PBequi and PaBaLarge standard errors (H5-2, H5-3), `ICC` F Infinity or 6e30 (H5-13).
J9 (plot): `predictionBandData` x is the first letter of the level (P3).
J10 (rma, coxme): `rma` "not full rank" at x * 1e6 (metaan M1), tau2 of REML and ML at y * 0.001 (3.28 for 3.34, `rma` mods ML 0.54 for 0.26: the stopping rule 1e-5 is absolute, as metafor's), `coxme` with a random slope (CG1, CG2).
Time series left: `findfrequency` (tstools M5), `tukeySmooth` 3RSR at / 10 (not in review3 for this unit).

## What the search covers

291 cases, 939 public functions. "Compared" = at least one number of a result of the function was compared (a function called inside another case's helper is not counted).

| kind | called | compared | not reached, and why |
|---|---|---|---|
| any | 589 | | 350: the d/p/q/r functions of the distributions, special functions, linear algebra, random numbers, sample size and power, readers of files, languages of `format`, SS... models and psi functions (used only inside a fit): no data with a unit, rows or names. Data functions left out: `binomTest`, `binomCI` and the other one-sample counts, `kalman...`, `netcomb`, `baujatPlotData`, `profileRmaMv`, `bizdays`, `epi...` |
| A | 538 | 527 | tables of counts and labels |
| B | 378 | 370 | one-decimal data for models: only the response of lm, aov and glm, two-sample, k-sample, block and one-variable functions, times |
| C | 476 | 462 | weight 0 only where the function has weights; missing values inside a time series only as null or "" for NaN (removing the row is another series) |
| D | 320 | 312 | functions of vectors have no names |

## Does it find faults? The same search on commit 206ec9377

The third review has 123 faults of these four kinds. The search meets 39 of them again:

- A, 19 of 47: cat C1, C4, C5, C6; coxmeglmnet CG1, CG2; metaan M1, M5; mixed1 M3, M5; mixed2 X1, X5; numeric N2; robust R1; surv S1; tsmodels T1, T8; tstools M5; descriptive D11
- B, 9 of 26: htest2 H2-3, H2-7; htest5 H5-2, H5-3, H5-13; htest6 H2, H3; descriptive D9; rs RS8
- C, 6 of 38: lm L6, L11; mixed1 M7; mixed2 X3; robust R5; rs RS5
- D, 5 of 12: cat C2; causal C1; multivariate MV6; plot P3; format F5 (only for polr)

Missed, by reason:

- the data have to be special (a constant paired difference, a slope of exactly -1, a value on a fence or a class limit, equal deviations, a covariate constant in a level, n = 201 equally spaced, one gross outlier, group sd 300 times the residual sd): htest2 H2-4, H2-5, H2-10; htest5 H5-1, H5-7, H5-9, H5-10, H5-11; htest6 H1; descriptive D5, D7, D8, D10, D12, D14; multivariate MV4, MV7, MV10; mixed1 M4; mixed2 X6; rs RS2, RS3, RS6; tstools M3, L1, L3; numeric N3, N4, N7, N8; robust R9; linalg L1; cat C7
- larger units or origins than asked for (epoch seconds, n = 1e7): coxmeglmnet CG3, meta M7, tstools L4, htest2 H2-8
- the function or the option is not in a case: htest2 H2-6 (two-sided bootstrap p), htest4 H3, htest5 H5-6, htest6 H4, H6, H12, metaan M4, M6, M7, meta M4, M9, causal C2, C5, C9, plot P2, P8, format F11, F15, mixed2 X7, coxmeglmnet CG7, multivariate MV2, descriptive D2, D3, D15, lm L7, L10, surv S5, rs RS10, dist2 D6, htest1 H3
- a row of weight 0 or a missing value does not show it: the value is wrong for every weight or for a gap inside a series: emm E2, E3, surv S2, S4, rs RS1, RS4, tsmodels T3, T4, T10, T12, tstools M2, M4, L2, L5, mixed1 M8, multivariate MV1, MV11

So a clean run says that a function keeps these rules on ordinary data; it does not say that its value is right.
