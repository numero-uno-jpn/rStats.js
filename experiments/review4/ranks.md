# ranks: review of diff/ranks.diff

| id | file:line | finding | status | severity | origin |
|---|---|---|---|---|---|
| R1 | src/htest/tTOST.ts:229 (pairSpread), used by tostExtra.ts:848 | bootTTOST paired, bootCi "stud" (default): the SMD interval depends on the unit when a resample has a constant x or y | confirmed | medium | incomplete repair |
| R2 | src/htest/wilcoxTest.ts signedRankNormalCI, rankSumNormalCI | exact: false: the estimate still depends on the unit (-17.1 / -12.9); the comment "moves the root by less than the tolerance" is false | confirmed | low to medium | incomplete repair |
| R3 | src/htest/ansariTest.ts normalInterval | the ties up to rounding are not used at the ends of the search, where a ratio x_i / y_j always ties: estimate NaN in one unit, a number in another | confirmed | medium | incomplete repair |
| R4 | same | estimate = an end of the search range (13, or 0.13) although the statistic changes sign at 1.03; no warning | confirmed | medium | older |
| R5 | src/htest/multipleComparisons.ts:559-574 | gamesHowellTest: Welch df of 2 that rounds to 1.9999999999999998 gives p NaN without a warning | confirmed | medium | older |
| R6 | src/htest/chisqTest.ts:205 | chisqTest(Int32Array, Int32Array): y ignored, goodness of fit of the codes of x returned (mcnemarTest and onewayTest were repaired by plainArrays) | confirmed | medium | incomplete repair |
| R7 | src/internal/roundingTies.ts dataError | decimals from 4.4e12 to 8.8e12 (all doubles are multiples of 1/1024) get error 0: ties missed | confirmed | low | new branch, result as in old.mjs |
| R8 | src/internal/roundingTies.ts dataError | ties missed for data rounded twice before the call (v / 10 - 20) and for Float32Array | confirmed | low | limit of the new default |

Scripts: *.mjs in this folder; run with `fnm exec --using=v24.19.0 -- node x.mjs`.

## R1 (f1.mjs, f4.mjs)
bootTTOST(X/D, P/D, {eqb: 1/D, paired: true, R: 999}) after setSeed(1), X = [5,3,4,2,2,4], P = [1,3,3,2,1,3]: smd.confInt [-1.4807, 1.0940] for D = 1, [-1.7418, 1.0940] for D = 10. An SMD has no unit and the resamples are the same (boot.smd equal to 1e-9). 56 of 120 random data sets (n 6-9, integers 1-5 and 1-3) differ.
Cause: pairSpread sets s1 or s2 to 0 for a constant sample but leaves oneMinusR = ((sdif - s)(sdif + s)) / 0: NaN when sdif is s exactly, +Infinity or -Infinity when they differ in the last bit. +Infinity gives a standard error of Infinity, so a pivot of 0 that is counted; NaN is left out. The correlation is undefined there, so NaN is right. With `if (s1 === 0 || s2 === 0) oneMinusR = NaN` in a copy of new.mjs, 0 of 120 differ. The p-values are not affected.

## R2 (r1.mjs, a3.mjs)
wilcoxTest([3,50,3,58,5,32,4,47], [32,58,39,57,44,50,59,35,9], {exact: false, confInt: true}).estimate, in the units of the first: -17.139 (D 1, 16), -12.862 (/10), -16.563 (/100). The statistic is at its mean, 36, on the whole of (-18, -12), so each is a root, but the search takes another path when a step hits a tie (exact in integers, missed in decimals). The change is up to the width of the flat part, not the tolerance. n 8: about 40 % of data; n 20: 12 to 27 %; n 55: 1 to 5 %. The limits did not differ. The middle of the flat part (-15, also the median of the differences) would not depend on the path. p and statistic are right.

## R3 (c2.mjs, h1.mjs)
x = [303,302,304,304], y = [304,300,304,304,304,302], {confInt: true, exact: false, alternative: "greater"}: estimate NaN ("cannot compute estimate"); x/3, y/3: 1.01333. x = [20003,20027,20008,20006,20027], y = [20020,20008,20024,20000,20010,20027]: NaN; both / 10: 1.00089. A ratio of scales has no unit. 5 of 3000 random data sets (integers 1-40), 44 of 3000 with small groups. exactInterval received the ties, normalInterval did not (scaledStatistic without sError).

## R4 (h2.mjs, h3.mjs)
x = [18,7,11,39,5,26,10,32,7,19,12,21,21], y = [38,28,19,10,16,37,13,20,38,28,3,14,28], {confInt: true}: estimate 13; both / 10: 0.13158. The one-sided p-values of x/s against y show the centred statistic below 0 for s 0.2 to 1.0 and above 0 from 1.1: the estimate is near 1.03. At s = 13 and s = 5/38, the ends of the range, the statistic happens to be 0 and uniroot returns the end. 165 of 1500 random data sets (n 8-14, integers 1-40) return an end although there is a crossing from below to above inside. old.mjs the same. R may do so too (not checked).

## R5 (r1.mjs, h4.mjs)
gamesHowellTest([5,5,5, 6,7,9, 3,4,8], [1,1,1,2,2,2,3,3,3]).pValue: p(2,1) NaN; ptukey(q, 3, 2) for this q is 0.2067. p(3,1), equal means, is 1 in units 1 and 10, NaN for /100 and /1000. A constant group of 3 beside another group of 3 has Welch df = 2 exactly; rounding puts it at 2 or just below, and ptukey is NaN below 2. No warning. Taking a df within a few ulp of 2 as 2 repairs it.

## R6 (c1.mjs)
chisqTest(Int32Array x, Int32Array y): "Chi-squared test for given probabilities", 3.0769, p 0.99992. The same factors as strings: 2.025 (Pearson, Yates); as plain number arrays: an error. The second argument is not Array.isArray, so it is taken as options.

## R7 (r1.mjs, m1.mjs)
Paired data at 5e12 with one decimal: V 23, p 0.546875; the same times 10 as integers: 0.5234375. m1.mjs: 85 of 400 differ. Between 1.1e12 and 4.4e12 a part of the values is affected.

## R8 (g2.mjs)
2000 paired data sets of whole numbers, p compared with that of the whole numbers: 0 differ for *0.1, /10, *2.54, /2.54, *0.01*60, (v+1e5)*0.1, (v+1e9)/100, v/10+100; 32 differ for v/10-20; 133 for Math.fround(v/10).

## No fault found
- Ties by rounding, wilcoxTest (a1.mjs, 6000 data sets, 3 designs; units 10, 100, 1000, 3; origins to 20000; mu; one-sided; exact true, false, unset): p, statistic, method, warnings, exact intervals, levels and estimates equal those of the whole numbers. For whole numbers new = old; digitsRank Infinity = old for p (its limits follow the new tolerance for ranges below 0.1).
- wilcoxTOST with all ses (tests, effect size), tTOST with glass and rmCorrection, tost, tTest, cohensD, hedgesG, also constant differences: unit-free (a4, a5b).
- flignerTest, leveneTest (both centres), quadeTest, friedmanTest, bartlettTest, moodTest, ksTest, varTest, brunnerMunzelTest, pearsonTest, grubbsTest, shapiroTest, the post hoc tests: unit-free, and for whole numbers equal to old except the declared changes (a2, a4). dunnettTest, manyOneUTest, dscfAllPairsTest and kwManyOneConoverTest on 25 data sets only.
- Real differences taken for ties: none up to 14 significant digits; from 15 to 16 digits sometimes, as documented (m1).
- One-sided mirrors (x, less = -x, greater): wilcoxTest p, pageTest, manyOneUTest (= the uncorrected normal rank sum test per pair), kwManyOneDunnTest, kwManyOneConoverTest, dunnettTest (= glhtDunnett), shirleyWilliamsTest, free1way (e1, d2). The one-sided conditional interval of wilcoxTest with mu other than 0 is not mirror-symmetric (-19 against 23.5, e2.mjs): older, and the documented R-devel rule.
- Blank, null, NaN, undefined labels = row removed in 26 functions with labels, with and without levels; blocked tests give an error; typed labels (b1, b2; except R6).
- free1way: exact tails = enumeration (48 fits, 4 links), Monte Carlo with weights, limits = test at the limit, mu, weights = repeated rows, PI, power and n (d1, d2).
- mantelhaenTest exact = fisherTest to cells of 4000; propTest with p; pairwisePropTest; poissonTest parameter; wpCorrelation; timeROCCompare with an undefined time; kappa2; icc; shapiroTest at origins to 1e9; ciSe default points; williamsTest reject; the formula forms.

## Not reached
grubbs quantiles, multiclassRoc, ciCoords, ciThresholds, diagnosticTests, selectionDesign, wpRmanova, table tests, twoByTwo, etaSquared family: only option checks and typed-array normalisation in the diff, read and not run. free1way with censoring and several blocks. bootTTOST with toster's statistic. boschlooTest.
