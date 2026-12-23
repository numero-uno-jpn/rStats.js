# Follow-up: entries the earlier reviewers had not run or not verified

## Findings
| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F1 | descriptive/qcc.ts:470,485 | shewhartRules: a center given as a one-element array (or any array shorter than the data) finds no runs, silently | confirmed | medium |
| F2 | numerics/interp.ts:1083 | barylag: large nodes with tiny values return 0 (t*y underflows) | confirmed | medium (extreme input) |
| F3 | internal/checkOptions.ts:23 | a string or boolean given in place of the options object is ignored silently (plain JS only; TypeScript rejects it) | confirmed | low |
| S1 | descriptive/qccTools.ts:237 | processCapability: Cpm limits use df n(1+d^2)/(1+2d^2) (for abs(d)<=1); Satterthwaite on the noncentral chi-square gives n(1+d^2)^2/(1+2d^2) | suspected (the doc comment states the library's formula, attributed to qcc) | low |

F1. `shewhartRules(Array(9).fill(6), [5], {lcl:[0], ucl:[10]})` -> violatingRuns []; with center 5 -> [7,8,9]. The signature and the doc ("one value or one value per statistic") allow [5], and one-element limits are recycled. Cause: center[i] is undefined for i>0, so the side is NaN. A center of 2 values for 9 statistics is accepted too.

F2. `barylag([0,1e20,2e20], [1e-300,3e-300,2e-300], [0.5e20])` -> [0]; expected 2.375e-300 (the interpolant does not depend on the scale of x, and the same call with x = 0,1,2 gives it). Cause: the weights are scaled to about 1, t = w/diff is about 1/scale, and t*Y underflows.

F3. `RNGkind("L'Ecuyer-CMRG")` returns and changes nothing (the kind stays Mersenne-Twister); `besselI(1, 0, true)` gives the unscaled 1.2660658777520086, not 0.4657596. Cause: checkOptions returns for a non-object.

Note, not counted: factanal's regression scores with promax omit the factor covariance (z S^-1 L). The code comment says this is intended; it is not the Thomson estimate for correlated factors.

## Every entry of the coverage notes
| entry | result |
|---|---|
| factanal | verified: ML stationarity (gradient <= 1.5e-5), statistic 6e-13, p 2e-14, uniquenesses + communalities 5e-6, scores against the formulas 2e-15 (6x1, 6x2, 9x3; none, varimax, promax) |
| omega | verified: omegaTot, omegaH, alpha from the returned u2 and g, 4e-16. omegaLim, G6, ECV still open (not computed independently) |
| shewhartRules | fault F1; otherwise 2000 random cases equal |
| ewmaSmooth, ewma | verified against the recursion (1e-10; 3e-17). ewma limits matched by formula for the first 2 points (by eye) |
| paretoChart | verified, 2000 cases |
| qccGroups | verified on one hand case (missing label left out, padding) |
| processCapability | verified: indices, limits, expected fractions 2e-16 at scales 1e-8..1e100, against the documented formulas; see S1 |
| pivotLonger, pivotWider, fromRows, toRows, subset, rbind, cbind (frames and matrices), add, subtract, multiply, divide | verified exactly, 1500 random cases |
| table | verified on one case with useNA |
| cut, findInterval, tabulate | verified exactly, 1500 cases over right, includeLowest, rightmostClosed, allInside, leftOpen |
| ftable, addmargins, propTable, marginTable, xtabs layout | verified by hand on one 3-way table |
| rank (average, min, first), scale, cumsum/prod/min/max, prod, diff, completeCases, ecdf | verified, 1500 cases |
| naOmit | verified on two cases (vector, frame) |
| pretty | verified: covers the range with steps of 1, 2 or 5 times 10^k |
| qqnorm, qqline | verified, 2e-15 |
| helpers summary, sortNumbers, levels, seq | sortNumbers, summary were tested by the internal/plot reviewer; seq: 8 hand cases; levels only through the callers |
| descriptive doc examples | run: 60 blocks, 72 values compared, no difference; one block in dataFrames.ts has TS syntax and was not run |
| qmvt in 3+ dimensions | verified by 400,000 draws (d = 3,4,5,8; both tails): all abs(z) <= 2.4 |
| pbvnorm near abs(rho) = 1 | verified against quadrature, 600 cases, 3e-13 |
| dnt, dnbeta beyond 1e20 | verified against the limiting forms: dnt 3e-14 (ncp 1e8..1e100), dnbeta 4e-15 |
| deep tails (dist-2) | verified: discrete by log sums 2e-13; continuous by quadrature of the density (quadrature accuracy 2e-6; t, chisq, F, normal, logistic, Weibull, lognormal, Cauchy) |
| psmirnov simulate, exact=false; rsmirnov | verified: own permutation simulation and the Kolmogorov limit formulas; abs(z) <= 1.5 |
| special functions behind the families | covered by the special reviewer and the tails above |
| r* generators | covered by the random reviewer |
| values from the file readers against R/haven/readxl | still open against R (no R); my own files read back exactly |
| Stata strL, formats 117/118/119/121, both byte orders | verified, own writer, 0 wrong (labels, .a, missing, limits of the integer types) |
| VAX and IBM floats in SAV | verified, IEEE and IBM both orders, VAX little-endian, 0 error (VAX big-endian is refused with a clear message) |
| excelSheets | verified, own zip/xlsx (entities, hidden sheet, selection by number and name) |
| SAS compressed, 32/64-bit big-endian layouts, RLE/RDC against SAS-made streams | still open: no SAS-made files and no format description precise enough to write an independent stream; test/io/sas7bdat.test.ts builds synthetic ones |
| balance.ts | verified: A V = V B after gebal/gebak, 60,000 matrices, exact |
| lanv2 | only through eigen/schur (150,000 matrices by the linalg reviewer) |
| speed (linalg) | still open (not a correctness item, not measured) |
| splinefunH | verified against the Hermite basis, 2000 cases, value 5e-14, derivative 1e-13 |
| optimHess | verified on 500 quadratics x 3 controls (1.5e-9). With parscale 1e100 it returns 0: the step is ndeps/parscale, as R's (not reported) |
| interp.ts at extreme scales | verified at x, y scales 1e±200 (scaling identity); at slopes that are not representable (1e±600) the Hermite forms lose them; barylag fault F2 |
| dqagie/dqelg | verified on 14 integrals with known values, relTol 1e-10, errors <= 3e-13 |
| nlm hessian at extreme scales | verified with typsize at 1e±8, 1e±100 (6e-12) |
| besselI/K Debye (nu > 2^28) | verified: exponentially scaled against the leading Debye terms (< 1e-7); unscaled gives 0/Inf, or a clear error where the exponent is not resolved |
| shapes above 1e6 (pgamma, qgamma, pbeta, qbeta) | verified against own quadrature to 1e15 (1e-9, the quadrature's accuracy) |
| findInverseGamma | through qgamma round trips only |
| get/setRandomSeed, nextRNGStream/SubStream | verified: exact BigInt jump matrices (200 steps), the recurrence over 1000 draws (difference 0), round trips |
| rnegbin | verified, chi-square abs(z) < 1 |
| rinvgauss (internal) | verified, KS sqrt(n)D <= 1.52 against the CDF |
| anovaLoess | verified: deltas from the hat matrix, F and p 6e-15 |
| ksmooth | verified, 1500 cases, 2e-15 |
| smoothEnds | verified, 3000 cases, exact |
| nknotsSmspl | verified, n = 1..19999, exact |
| helpers supsmu, bsplineValues, localMin, chol, qbinom | supsmu: invariance (order, scale, linear data) 2e-12; splineDesign against Cox-de Boor: 0; smoothSpline criterion is a minimum in spar (40 data sets, cv and gcv); chol through mvrnorm/rWishart (random reviewer); qbinom inverts pbinom |
| Walker threshold nc > 200 | still open: ?sample as I remember it says "200 or more", but I cannot check the text or the behaviour here. Worth checking against ?sample (boundary nc = 200) |
| plot data: ewma, acf, forecast, roc, cuminc, dendrogram, qq, density, ecdf, hist | verified against the underlying functions or hand values |
| baujatPlotData of rma | verified (FE, REML, DL; 4e-16), with tau^2 re-estimated as documented |
| poissonMixture, invert, ddexp, scaled | scaled: 1e-32 against BigInt; ddExp/expSc: 3e-25 (enough for double); invert: 3e-16 (logistic, p to 1e-300); poissonMixture through the noncentral checks of the dist reviewer |
| fft, nextn | verified against the direct DFT (1e-13) and by search |
| dataUsage of mixed models, meta two-arm, time series | lmer, glmer, clmm, metabin, metacont, metaprop, metainc, boxTest: counts and rows agree with the input. acf, arima, ets, autoArima, ses, naive return none |
| comparison arrows with by groups | verified: arrows overlap iff abs(difference) < half width of the Tukey interval, 1080 pairs |
| warning placeholder samples that matched nothing | verified: with fitting values all match; the rest are identical in both languages |
| format of forecast, arima, prcomp, medpolish, markdown, wide characters, print, xtabs/ftable | run and read against the objects: no difference. Terminal column widths of combining marks and emoji not measured |
| text of the language and warning files (translation review) | still open (not a numeric check) |

Scripts are in this folder. Confirmed: high 0, medium 2, low 1; suspected 1.
