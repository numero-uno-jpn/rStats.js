# htest-2, second reading

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| H1 | tostExtra.ts:806-808 with tTOST.ts:294-303 | bootTTOST, paired: the interval of the standardised difference depends on the units of the data (small n) | confirmed | high |
| H2 | aov.ts:122, 126 | aov(x, g) stops on a group label "", which the other tests and aov("y ~ g") keep as a group | confirmed | medium |
| H3 | tTOST.ts:579, 294-297 | tTOST, paired, y = k x with smdCi "z"/"goulet": standard error and interval are NaN or about 1e-8 wide according to the units | confirmed | low |

## H1
    x=[51,49,56,58,60]; y=[53,52,55,61,59]
    for c of [1,3,5,100]: setSeed(1); bootTTOST(x*c, y*c, {eqb:5*c, paired:true}).smd.confInt
    c=1   [-2.7506, 2.1870]
    c=3   [-2.6678, 2.1870]
    c=5   [-2.6182, 1.9930]
    c=100 [-2.6182, 2.1827]
Expected: one interval (same seed, same resamples, exact integer data, a unitless quantity). smd.estimate, smd.se, raw.confInt/c and pValue are the same at all c. In another data set (x=[5.1,4.9,5.6,5.8,6.0], y=[5.3,5.2,5.5,6.1,5.9]) smd.se itself is 1.006 at c=1 and 7.3e13 at c=3.
Cause (from the code and H3; I did not print the per-replicate standard errors): a resample with only two distinct pairs has r = +-1, so 1-r is rounding noise; the "z" standard error of that replicate is then NaN (pivot dropped) or about 1e-8 (pivot about 1e7, kept), by chance of rounding. These replicates sit in the tails of the studentized quantiles. In the 7.3e13 case a resample with equal differences gets sdif of about 1e-16 instead of 0 (sum/n rounding, tostExtra.ts:792-799; the one/two-sample path uses Welford and gets an exact 0).

## H2
    aov([1,2,3,5,6,8], ["","","","a","a","a"])
    -> RangeError: levels of 'g' cannot contain a missing value (null, NaN or the empty string "")
Expected: the fit, F = 16.9 on 1 df, as aov("y ~ g", {y, g}) and onewayTest(x, g) give (p 0.0199 / 0.0147). differences-from-r D1488: without `levels`, "" is a level of its own. The user passed no levels; aovGroups passes {levels:{g:labels}} itself.

## H3
    x=[1,2,4,7]; tTOST(x*c, x*3*c, {eqb:100*c, paired:true, smdCi:"z"}).smd
    c=1: se NaN, confInt [NaN,NaN];  c=3: se 1.73e-8, confInt [-0.95723451,-0.95723446];  c=0.1: NaN
Expected: the same at every c (by the formula the limit at r = 1 is se 0). Cause: oneMinusR = (sdif-(s1-s2))(sdif+(s1-s2))/(2 s1 s2) is +-rounding; it is used under a square root and as a divisor.

## Coverage
Read completely: tTest, varTest, testFormula, onewayTest, leveneTest, groups, aov, ksTest, cor, polycor, equivalence, tTOST, tostExtra, core/smirnov, core/kolmogorov. Read with doc comments filtered out: normalityTests, ansariTest, core/{shapiro,ansari,twoProportions,simulate,mantelhaen}. Not read: core/scoreDistribution (htest-1's).
Run against independent calculations (no fault beyond the above): tTest, varTest, bartlettTest, onewayTest, leveneTest, TukeyHSD, zTest, ksTest (exact one-sample by Monte Carlo, two-sample by enumeration with ties), psmirnov, qsmirnov (inversion), ansariTest (enumeration, mirrored), corTest (enumeration, tie formula), tTOST, tsumTOST, tost, logTOST, wilcoxTOST (against wilcoxTest), bootTTOST, binomDiffEquivalenceTest (duality, swap), polyserial (gradient at the ML estimate), polychor (table/vector, transpose, mirrored), formula forms.
Weaker checks: normality tests (only change of units and order, not an independent computation of the statistics); aov and cor only lightly.
Not covered: rsmirnov, simulated psmirnov/qsmirnov, aov with Error() strata (models), polychor standard errors against a numeric Hessian, core/mantelhaen (htest-1's).
Noted, not a finding: wilcoxTOST's location estimate is not exactly mirrored (up to about 0.01), as a root of a step function at tolerance 1e-4 (wilcoxTest's).

Confirmed: high 1, medium 1, low 1.
