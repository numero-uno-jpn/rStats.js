# htest: verification of what earlier reviews only read or did not run

## Findings
| id | file:line | summary | status | severity |
|---|---|---|---|---|
| U1 | htest/ksTest.ts:121-128 | `ksTest(x, "pnorm")` (R's usual idiom): the string is taken as a second sample of characters; a two-sample result is returned silently | confirmed | high |
| U2 | htest/polycor.ts:603 | `polyserial(..., {stdErr/ML})` chisq: rows are binned by comparing the standardised category CODES with the latent thresholds, so categories merge; chisq and its p are meaningless for skewed categories | confirmed (probably copies polycor) | high |
| U3 | htest/rocVar.ts:127 (used by varRoc, covRoc "obuchowski", powerRocTest) | binormalFit returns a = Δ/σ_controls, b = σ_cases/σ_controls; Obuchowski-McClish's variance needs A = Δ/σ_cases, B = σ_controls/σ_cases. AUC is the same, variances are wrong unless B = 1 and R = 1 | confirmed (documented as following pROC, D0890) | medium |
| U4 | htest/free1way.ts:1345-1351 | powerFree1wayTest solving for delta searches delta > 0 only: alternative "less" always says "cannot be reached"; a large mu gives a raw uniroot error | confirmed | medium |

### U1
Call: x=[0.61,-1.2,0.33,1.57,-0.42,0.08,-0.85,1.1]; ksTest(x,"pnorm").
Got: D = 1, p = 0.00155, "Exact two-sample Kolmogorov-Smirnov test", warnings []. Also "punif", "abc", ["a","b"].
Expected: an error (or the one-sample test: ksTest(x, q=>pnorm(q)).pValue = 0.9717).
Cause: anything that is not a function is treated as a sample; no check that y holds numbers. (TypeScript rejects it; JavaScript does not.)

### U2
2000 rows generated from the model itself (latent r = 0.6, y cut at the 0.7/0.8/0.9 normal quantiles; counts 1369/190/212/229; script t27.mjs).
Got: chisq 1021.6, df 11, p 4e-212. Recomputed with the rows of the table = the categories: chisq 13.96, p 0.235.
Why: standardised codes are -0.61, 0.33, 1.27, 2.21 and thresholds 0.48, 0.77, 1.20: codes 1 and 2 fall in one class, 3 and 4 in the last.

### U3
8000 controls N(0,3^2), 4000 cases N(1,1) (normal quantiles), covRoc(c, c, {method:"obuchowski"}).value*4000 = 0.1427.
Monte Carlo of the binormal estimator (3000 samples of 800 + 400): 0.0850; delta method with McClish's A, B: 0.0822.
B = 0.4, A = 2: library 0.00630, MC 0.01159, theory 0.01128. B = 1.3, A = 1: 0.0988, 0.0852, 0.0821.
varRoc (without the A-B covariance term) takes the same A, B, so sample sizes from powerRocTest are affected too. Decide: keep pROC's behaviour and document the parametrisation, or correct it.

### U4
powerFree1wayTest(20,{power:0.8,alternative:"less"}) -> "the power cannot be reached"; powerFree1wayTest(20,{delta:-1.8,alternative:"less"}).power = 0.905.
powerFree1wayTest(20,{power:0.8,mu:3}) -> "f() values at end points not of opposite sign". Cause: uniroot on (1e-8, hi).

## Notes (not counted; documented choices)
- dunnettTest two-sided is min(1, 2 P(max T >= |t|)) (TSDoc: as PMCMRplus). It differs from the two-sided probability: 1.000 / 0.869 / 0.619 where simulation and glhtDunnett give 0.953 / 0.79 / 0.596.
- coords(best) compares ties with the exact binary value of bestWeights, so ties that hold for the decimal weights (prevalence 0.3, cost 2) are not found: 1 of 4 tied thresholds returned.
- grubbsTest one-sided p (side chosen from the data) rejects at twice the nominal rate (as outliers); twoSided: true is exact.
- shirleyWilliamsTest boot: the first dose uses the normal p-value (documented).

## Every entry of the coverage notes
| entry | result (worst difference) |
|---|---|
| mantelhaenTest asymptotic, I x J x K | verified: hand formulas, 500 random tables (1.4e-15) |
| Wald, AC, Newcombe, Katz intervals; odds-ratio Wald, mid-p, Fisher p, CI | verified: formulas and direct hypergeometric sums, 400 tables (3e-14) |
| paired differences of proportions | no such function found in the library |
| core/twoProportions, binomDiffEquivalenceTest | verified: restricted MLE by numerical maximisation (1.8e-8) |
| powerFree1wayTest | verified: simulation with rfree1way/free1way, 8 designs (within MC error); fault U4 |
| rfree1way | verified: large-sample recovery of shifts and class probabilities, 4 links |
| free1way nbins, MPL_Jeffreys | verified: manual binning (0); direct maximisation of penalised likelihood (4e-4 absolute on the estimate) |
| wilcoxTest normal approximation, digitsRank | verified: formulas, 600 cases (2e-16) |
| wilcoxTest Edgeworth terms | verified: error against the exact distribution falls with 3 terms and with n |
| normality tests' p-values | verified: null simulation n = 8..500, rejection at nominal; statistics by formula (4e-13) |
| one-sample KS distribution | verified: Marsaglia-Tsang-Wang and Birnbaum-Tingey (4e-15); fault U1 (input) |
| polychoric chisq | verified: numerical integration (8e-5 relative) |
| polyserial chisq | fault U2 |
| bootTTOST | verified: independent resampling (within 2.3 MC SE) |
| TrialSize equivalence / NIS | verified: mean, proportion, Cox by TOST simulation; survival by quadrature |
| multiclassRoc, coords, ciSe, ciSp, ciAuc | verified: pair counting and own bootstrap (4e-16; bootstrap within MC error) |
| seSpPPVNPV | verified: own IPCW sums (2e-16), iid SE against jackknife (1 %) |
| timeROC Cox/Aalen weights, competing risks | verified: own Cox and Aalen fits (1e-10), direct weighted pairs (1e-13) |
| timeROC iid variance, AucCurve, AucDiff, Compare | verified: jackknife (1 %), difference from iid columns |
| survivalROC | verified: KM and NNE span 0 (1.5e-14); intermediate span and lambda still open (no independent definition used) |
| Obuchowski variance/covariance | fault U3 |
| noncentral t, F, chi-square powers | verified: own integration / Poisson mixtures (4e-13) |
| gsdesign K = 3..5, futility | verified: simulation 2e6 paths (within MC error) |
| gsdesignBinomial / Survival | verified: formulas (1e-15) |
| CT pilot life table, epiPilot | verified: own computation (3e-16) |
| doc examples (power, sample size, ROC, group files) | 61 commented values agree; 2 blocks with TypeScript syntax not run |
| expected sample size, design effect | not offered |
| Grubbs p-values | verified: simulation (two-sided at nominal) |
| mcreg bootstrap intervals (quantile, Student, BCa, bootstrap-t) | verified: recomputed from the replicates (7e-16) |
| mcreg equivariant and Deming/LinReg analytic SE | verified: against bootstrap SE (within about 10 %) |
| blandAltman (exact), blandAltmanRegression | verified: coverage by simulation; own regression (1e-16) |
| kappa2, kappamFleiss | verified: values (2e-13), null SE against permutation (2.5 %) |
| cronbachAlpha, partialR | verified: own computation (3e-16) |
| omegaSquared, epsilonSquared | verified: formulas (equal) |
| pAdjust etc. simulated p-values with a seed (chisqTest) | verified: own simulation (within MC error) |
| Williams critical values | verified: simulation at 7 designs, rate 0.049-0.051 |
| Dunnett integrals | verified: simulation (glhtDunnett, kwManyOneDunnTest); see note on dunnettTest two-sided |
| kwManyOneDunnTest, shirleyWilliamsTest permutation | verified: formulas (0), own permutation |
| brunnerMunzel, scheffeTest, Conover, Friedman-Conover/Nemenyi, propTrendTest | verified: formulas (1e-13) |
| tableTests (G, gamma, lbl, Stuart-Maxwell, Freeman-Tukey) | verified: formulas (2e-14) |
| groups.ts / testFormula.ts | spot check only: formula against vector forms, numeric label order, missing values |
| optim, nlminb, pt/pf helpers (outside htest) | pt, pf verified through the powers; optim, nlminb still open |

## Files and functions
Read: twoByTwo, mantelhaenTest, core/mantelhaen (in part), rocVar (parts), ciRoc (parts), multiclassRoc, gsdesign, mcreg (parts), williams, tableTests, timeROC (parts), and the relevant parts of the others. Scripts: t1-t32.mjs here.
Note: t14 and the first runs of t22/t23 used a weak random generator in lib.mjs; it was replaced and the Williams and TOST simulations were rerun. U3 rests on t15 (library's rnorm).

Confirmed findings: 4 (high 2, medium 2, low 0).
