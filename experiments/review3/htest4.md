# htest4 (sample size and power): report

| id | file:line | what | status | severity | age |
|---|---|---|---|---|---|
| H1 | sampleSize.ts:705-711, 777, 838 | `powerCT`/`ssizeCT` with a pilot data set in which every control has the event: error "'pC' must be in [0, 1]" (pC = 1.0000000000000002) for n = 5, 7, 9, 18-21, 24, 25, 27 of 2..30 | confirmed | medium (wrong error) | older |
| H2 | sampleSize.ts:706-711 | same functions, RR > 1: RR*lambda is not limited to 1, so pE counts more failures than subjects left; with all controls failing always the error "'pE' must be in [0, 1]" (every n of 2..30 at RR 1.5); otherwise pE, power and size are off without a warning | confirmed | medium | older |
| H3 | power.ts:547-549, 233 | `powerAnovaTest`/`powerTTest` solving for a variance or delta in small units: result wrong by a factor of 39 in one case, no warning (absolute tolerance 1.2e-4). D1631 says "R's roots at R's tolerance" but not that the answer can be useless | confirmed | medium (documented in general words; same as R by D1631) | older |
| H4 | sampleSize.ts:57, 206, 213 | epi* functions: a group one too large where n/(1+r) or r*nControl is whole but rounds above it (r = 0.4, n = 21: 5 + 16 for 6 + 15), power changes too | confirmed | low | older |
| H5 | sampleSizeExtra.ts:267, 279, 286, 305 | `powerStratify`/`ssizeStratify`: the documentation says entry over the first T - 1; the formula is entry over the first 1 unit. A user following the text gets 254 for 364 | confirmed (text against formula) | medium | older |
| H6 | sampleSizeExtra.ts:271-280 | the same: `gVec` need not sum to 1 (0.4, 0.4 or 1, 1 accepted silently); 1.49.2 added that check to `powerEpiInt` only | confirmed | low | older |
| H7 | sampleSize.ts:167-190 | true difference exactly on the margin in decimals: `epiSssupb(0.3, 0.2, 0.1)` error, (0.4, 0.3, 0.1) size 7e33, (25 - 20, 5) Infinity; the code says the size there is Infinity | confirmed | low | error new in 1.49.2, 1e33 older |
| H8 | webPower.ts:349-357 | `wpCorrelation` solving r with rho0 < 0: not the mirror image of rho0 > 0 (r = 0.0735 for rho0 -0.3, 0.6 for 0.3, not -0.6) | confirmed | low | older value; the new rule does not reach it |
| H9 | pwr.ts:451 | `pwrT2nTest({n1: "20", n2: "30", d: 0.5})`: the strings are joined (df 2028), power 0.40965 for 0.39657, no error (numbers as strings are against the types; powerTTest happens to be right) | confirmed | low | older |
| H10 | all with options but cohenES (a clear error) and powerCT, ssizeCT, powerEpi, ssizeEpi, numDEpi | `null` as the whole options object: a raw TypeError ("Cannot destructure property 'n' of 'options' as it is null"); those last five take it as left out | confirmed | low | older |

## Evidence (scripts a.mjs to h.mjs in this folder)

**H1** `powerCT({time:[1,2,3,4,5], status:[1,1,1,1,1], group: 5 x "C"}, 200, 200, 0.7)` throws "'pC' must be in [0, 1]". Right: pC = 1 - prod(1 - lambda) = 1, as the last lambda is 1. The sum of lambda_i A_i in doubles is 1.0000000000000002. The caller did not give pC. Limit the sum to 1.

**H2** E_i = RR lambda_i B_i C_i is the probability of failing at time i among those left (B_i C_i), so it cannot exceed B_i C_i. At the last time lambda = 1 whenever the last control fails, so any RR > 1 breaks this. Pilot time [1,2,2,3,4], status [1,1,0,1,1], RR 1.5: pE 0.890625; with min(1, RR lambda) 0.854167. Power (200, 200) 0.957072 against 0.953307; ssizeCT(0.8, k 1) nE 117 against 119. Without censoring pE = 1 - prod(1 - RR lambda) with one negative factor is above 1: the error. Rosner's formula as published has no limit; what R returns is not known to me.

**H3** (units L; the answer divided by L^2 or L must not change)
- groups 4, n 20, withinVar 9 L^2, power 0.8, betweenVar solved: 1.7219 at L = 1; 67.76 at L = 1e-3, where the power is 1, not 0.8.
- betweenVar 1.5 L^2, withinVar solved: 7.840 at L = 1; 1.5e-7 at L = 1e-3 (the lower end of the search), power 1.
- powerTTest n 20, sd 0.2 L, delta solved: 0.18181 L at L = 1; 0.18951 L at L = 1e-3, power 0.8315.
The result still reports `power: 0.8`. Data in metres rather than mm is enough. The refinement added for small levels in 1.49.2 (`refined`) would serve here.

**H4** 21/1.4 = 15 exactly, in doubles 15.000000000000002, so ceil gives 16. `epiSssupc(30,20,10,5,{n:21,r:0.4})`: 5 + 16, power 0.28237; with 6 + 15 it is pnorm(5/(10 sqrt(1/6+1/15)) - z.95) = 0.27101. n = 350: 99 + 251 for 100 + 250. 39 such totals with one-decimal ratios and control groups of 10-300. Solving: r 1.1, nControl 50 gives nTreat 56 for 55; r 2.2, 25 gives 56 for 55 (36 products r*nControl of the same grid). R's ceiling on the same doubles would do the same (not run).

**H5** v(lambda) = 1 - (e^(-lambda(T-1)) - e^(-lambda T))/lambda is the integral over u in [0, 1] of 1 - e^(-lambda(T-u)): entry over ONE unit, follow-up to T. Numerically, T = 5, hazard 0.1, HR 0.5, one stratum, power 0.9: function 254; entry over 1 unit 253.05; entry over T - 1 = 4 units 363.68. So timeUnit is the study length in units of the accrual period, and hazards must be per that unit. The text, the comment and the error message say the opposite. For T in (0, 1) no such trial exists, yet T = 0.9 gives 237 and 0.7 gives 508; only a non-positive sum is an error.

**H6** `powerStratify(146,1.25,g,[.5,.5],1/1.91,[2.303,1.139])`: g [.4,.4] 0.836, [1,1] 0.994, [.5,.5] 0.901.

**H7** calls with power 0.8: superiority (0.3,0.2,0.1), (0.35,0.3,0.05), (0.5,0.4,0.1) error "not reachable"; (0.4,0.3,0.1) nTotal 7.2e33. Equivalence (0.3,0.2,0.1) 8.2e33, (0.4,0.3,0.1) error. Non-inferiority (0.2,0.3,0.1) 5.9e33. epiSssupc(25,20,10,5) Infinity.

**H8** power(r, rho0) = power(-r, -rho0): 0.7560250 for (0.6, 0.3) and (-0.6, -0.3). `{n:50,rho0:0.3,power:0.756}` r = 0.59999; `{n:50,rho0:-0.3,power:0.756}` r = 0.07355. Both have the asked power, and the documentation says (0, 1) is tried first, so it is a matter of consistency: the returned r is on the far side of rho0.

## Read and tested without a fault
All eight files read completely, and the whole diff.
- Powers of powerTTest, pwrTTest, pwrT2nTest (all types, alternatives, strict) against quadrature of the noncentral t; powerAnovaTest, pwrAnovaTest, pwrF2Test, wpRmanova (types 0, 2), pwrChisqTest against Poisson mixtures: equal to 1e-7 or better.
- Every solvable quantity of the 15 solving functions, round trip, levels from 1e-12 to 0.7. `refined` returned the small levels correctly.
- gsdesignNormal (binomial and survival share its `design`; their size formulas were only read): Pocock and O'Brien-Fleming constants for K 2-5; type I error and power against an independent integration, with futility bounds, one- and two-sided, looks 5e-4 to 0.2 apart (no difference beyond the integration's own error); looks 1e-5 and 4e-6 apart run in under 1 s (values not checked independently).
- ph2simon (5 cases) and ph2single against full enumeration; selectionDesign against enumeration; powerPaired2x2 (central, minlike, blaker, strict, one-sided, null odds ratios) against enumeration.
- twoSampleSurvivalEquality against integrated event probabilities, gamma -3 to 8 (2e-11).
- epi*: power at the solved unrounded size equals the target for superiority, non-inferiority, equality and equal-means equivalence, r 0.5, 1, 2.
- 1.49.2 against 1.49.1 on random valid input: no difference in powerTTest, powerPropTest, pwrTTest, pwr2p2nTest, gsdesignNormal; in pwrRTest, epiSssupb, epiSsequb, powerPaired2x2, wpCorrelation the differences seen are the intended ones.
- Options as undefined: same as left out in every option tried (all functions with options, not every option of each). Options as null: an error naming the option, or "unknown" where documented.

## Not reached
- No run of R, so statements about R are from the documents only.
- Read only, not computed independently: pwr2pTest, pwrPTest, pwrNormTest, powerPropTest powers; the proportion, mean, Cox and McNemar functions of trialSize.ts; twoSampleSurvivalEquivalence/Nis; the formula of wpCorrelation; ssizePaired2x2; epiSssimpleestb/c; powerEpi, ssizeEpi, numDEpi and their pilot forms (levels, missing x2); powerEpiInt.
- Degrees of freedom above 1e16; the format() output of the results; time of ssizePaired2x2 at large nmax.
