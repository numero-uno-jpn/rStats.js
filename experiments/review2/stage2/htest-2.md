# Review: htest-2 (tTest, varTest, onewayTest, leveneTest, aov, ksTest, core/, cor, polycor, normalityTests, ansariTest, groups, testFormula, equivalence, tTOST, tostExtra)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| F1 | htest/polycor.ts:180 (`addLogTerm`), :397 | polyserial with ML or stdErr returns rho 0.9999 (var Infinity) when the ad hoc estimate is inadmissible although the maximum is interior (0.93) | confirmed | high |
| F2 | htest/polycor.ts:244, :548 + distributions/bvnorm.ts | polychor of a near-perfect table: cell probabilities are rounding noise; negative variance returned, rho short of the maximum | confirmed | medium |
| F3 | htest/aov.ts:100 -> models/aovStrata.ts | offset() silently ignored with an Error() term | confirmed | medium |

## F1
    x=[2,9,4,7,3,7,6,1,9,9]; y=[0,2,0,2,0,1,2,0,2,2]
    polyserial(x,y,{stdErr:true})          // rho 0.9999, var [[Infinity]]
    polyserial(x,y,{ML:true,stdErr:true})  // rho 0.9999, var all Infinity
Expected (stdErr only, two-step thresholds): rho about 0.9326. Direct evaluation of the log-likelihood over a grid of rho: -3.298 at 0.9326, -6.97 at 0.99, -467.4 at 0.9999 (the returned point). The documentation promises the exact maximum. In 400 random small samples several had this.
Cause: the start is the ad hoc estimate clamped to 0.9999. There one observation's probability is about 1e-203; `addLogTerm` forms `grad*grad/(p*p)`, which is 0/0 = NaN (p*p underflows). The Newton step is NaN, is never accepted, and `maximiseLogLik` then takes the bound ("inadmissible correlation set to 0.9999"). Fix: `(grad[a]/p)*(grad[b]/p)`, or start inside the bounds. chisq and cuts for ML are then from the wrong point too.

## F2
    polychor([[300,0,0],[0,300,0],[1,0,300]], {stdErr:true})  // var[0][0] = -1.64e-7
    N=1000: var -1.45e-7, rho 0.993823; {ML:true,stdErr:true}: var -6.1e-8
Expected: a variance >= 0 and the maximum of the likelihood. Simpson integration of the cell probabilities gives, for N=1000, the maximum at rho about 0.9972 (not 0.99382).
Cause: cell (3,1) has probability 1e-17 to 1e-33; `pbvnorm` (alternating sum of four orthants) returns 5.55e-17 or 0 there (quadrature: 3.4e-17 at rho .99378, 1.8e-33 at .9972). The log of that noise enters the two-step `optimize`, the Newton iterations and the Hessian. R's polycor may share the absolute-accuracy limit; the negative variance with no warning is wrong either way.

## F3
    id = s0 x4, s1 x4, s2 x4; B = b0..b3 repeated; y=[3,5,4,8,2,6,7,9,4,4,6,11]; o=[0,9,1,7,3,3,8,2,5,1,0,4]
    aovSummary(aov('y ~ B + offset(o) + Error(id)', {y,o,B,id}))  // Sum Sq: [3.5], [62.92, 9.83], warnings []
    same without offset(o)                                        // identical
    'y ~ B + Error(id)' on y-o                                    // [18.17], [41.67, 73.83]
Expected: the y-o table (without Error() the offset is subtracted: `y ~ c+g+offset(o)` equals `y-o ~ c+g` to the last bit), or an error saying offset is not supported in strata fits (as survfitCoxph does, D1017).
Cause: models/aovStrata.ts never looks at the offset.

## Three swept patterns (one line each)
- Unknown option strings: none seen taken as another option in the functions read (matchAlternative, matchMethod, matchChoice).
- Unequal lengths: paired tTest, tost, tTOST, logTOST and wilcoxTOST reject them (run).
- null: cor() has no normalisation step but still returns NaN for a null (run, pearson and kendall).

## Minor, not counted
- leveneTest with an Infinity in y returns F = NaN, p = NaN without error or warning.
- onewayTest(x, g) with g a typed array takes g for the options and fails with "'g' is required".

## Checked and found right
Read completely: tTest, varTest, onewayTest, leveneTest, aov, ksTest, core/{kolmogorov, smirnov, ansari, shapiro, simulate}, ansariTest, cor, polycor, normalityTests, groups, testFormula, equivalence, tTOST, tostExtra.
Run:
- two-sample ksTest exact against full enumeration, 600 cases with and without ties, three alternatives: agree; one-sample two-sided vs one-sided p consistency, 400 samples.
- ansariTest exact p against enumeration (m,n 1..7), three alternatives: agree; swap/reciprocal check of the intervals (differences follow the documented R-like rules, not reported).
- corTest Kendall and Spearman exact p against all permutations, n 2..8: agree (no tied data enumerated: with ties the library uses approximations).
- polychor two-step / stdErr / ML against a grid likelihood, 300 random tables: agree apart from the endpoint behaviour of Brent (0.99986, as R).
- tTOST against tsumTOST on 300 random one/two/paired cases with all smdCi, plus scaling by 1e150: agree.
- t test formula and levels order, Pair(), TukeyHSD order and levels, aov with offset and zero weights (no strata).
Not covered: htest/core/twoProportions and binomDiffEquivalenceTest numerics (read the wrapper only; core excluded); TrialSize equivalence power functions (only the two-sample mean and proportion formulas read, no simulation); polychoric/polyserial chisq values; normality p-value constants not re-derived; bootTTOST p-values not re-derived by independent resampling; ksTest one-sample exact distribution not checked by independent simulation.

Confirmed: high 1, medium 2, low 0.
