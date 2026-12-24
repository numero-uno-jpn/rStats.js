# Review: htest (table, proportion, rank and multiple-comparison tests)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| H1 | htest/multipleComparisons.ts, manyOneUTest (`return rankSumControl < rankSumGroup ? -stat : stat`) | sign of the statistic is taken from raw rank SUMS; with unequal group sizes it is reversed, so one-sided p-values test the opposite direction | confirmed | high |
| H2 | htest/rankTests.ts, pageTest (`(estimate - expected - 0.5) / Math.sqrt(v)`) | continuity correction always subtracts 0.5: two-sided p differs for mirror-image data; "less" is corrected the wrong way | confirmed (may mirror PMCMRplus) | medium |
| H3 | htest/williams.ts, tableAt / williamsTest (`statistic.map((t, i) => t > crit[i]!)`) | residual df < 5: critValue NaN but reject = false, no warning | confirmed | medium |
| H4 | htest/rankTests.ts, quadeTest (`if (A === B)`) | all treatments equal in every block (A = B = 0) gives a small p-value | confirmed (probably R's behaviour) | medium |
| H5 | htest/multipleComparisons.ts, tamhaneT2Test (`if (g !== undefined) ... labelledGroups(x)`) | list form accepts `levels` and ignores it | confirmed | low |

## H1
Call: x = [1..10 (ctl), 101,102,103 (lo), 104,105,106 (hi)]; manyOneUTest(x, g, {alternative})
- greater: statistic [-2.535, -2.535], p [0.99985, 0.99985]
- less: statistic [-2.535, -2.535], p [0.0111, 0.0111]
- two.sided: statistic -2.535
- holm + greater: [1, 1]

Expected: both groups lie wholly above the control, so the statistic is +2.535, "greater" p about 0.011 and "less" about 1. The TSDoc says "The statistic is positive when the group ranks higher than the control". kwManyOneDunnTest on the same data gives p(greater) 0.0024 / 0.037.
The mirror case also fails: control [101,102,103], groups of 10 values 1..10 and 11..20 gives statistic +2.535 and p(greater) 0.0095, although every group value is below the control.
Cause: `rankSumControl < rankSumGroup` compares sums over n1 and nj observations; a larger group has the larger sum whatever its location. The comparison should be of mean ranks (equivalently U against n1*nj/2). Control larger than the treatment groups is a common design. Not listed in differences-from-r.md (only D0127, D0991, D1491). If PMCMRplus does the same, this is an error of R copied, not documented.

## H2
up = [[1,2,3,4],[1,3,2,4],[2,1,3,4]], down = each row reversed.
- pageTest(up): L 88, z 2.5, two-sided p 0.01242
- pageTest(down): L 62, z -2.7, two-sided p 0.00693 (less 0.00347)
Expected: E = n k (k+1)^2 / 4 = 75 and |L - E| = 13 in both, so the two-sided p must be equal; a continuity correction moves |L - E| toward 0 (z = -2.5 for down). As coded, "less" and two-sided below E are anticonservative. Balanced data [[1,2,3],[3,2,1]] (L = E) gives z = -0.25, p 0.80 rather than 1.

## H3
williamsTest([1,1.1,5,5.1,9,9.1], ['0','0','1','1','2','2']) (df = 3)
-> statistic [56.6, 113.1], critValue [2.353, NaN], reject [true, false], warnings [].
Expected: reject[1] unknown (NaN/null) or an error/warning: no critical value exists in the table. "false" reads as "not significant" for t = 113. The TSDoc says critical values are NaN below df 5 but not that reject is false.

## H4
quadeTest([[1,1,1],[2,2,2],[3,3,3],[4,4,4]]) -> statistic NaN, pValue 0.00463 (= (1/3!)^3); quadeTest([[5,5,5],[5,5,5]]) -> p 0.1667.
Expected: NaN (friedmanTest on the same data gives NaN) or 1: there is no difference between treatments at all, and the p-value shrinks as identical blocks are added. Cause: A == B also holds when every S_ij is 0; Conover's (1/k!)^(b-1) rule is for identical non-trivial orderings. Not in differences-from-r.md.

## H5
tamhaneT2Test([[1,2,3],[4,5,7]], undefined, {levels:{g:['2','1']}}).rowNames -> ["2"] (order unchanged, no error).
Expected: an error (as pageTest or frdAllPairsConoverTest do for forms without labels) or the reorder.

## Coverage
Read (code; doc comments stripped in several): tableTests, chisqTest, propTest, core/twoProportions, binomTest, binomCI, poissonTest, mcnemarTest, trendTests, rankTests, conoverNemenyi, multipleComparisons, pairwise, pAdjust, williams, scheffe, brunnerMunzelTest, groups; dunnett.ts header and from conditionalUpper on.

Run against an independent calculation, no fault found apart from the above: gTest, stuartMaxwellTest, goodmanKruskalGamma (ASE by numeric gradient), lblTest, chisqTest, propTest, propTrendTest, binomTest (brute force), binomCI (all 7 methods), poissonTest, mcnemarTest, jonckheereTest (exact vs all permutations), kruskalTest, friedmanTest, cochranQTest, quadeTest, flignerTest, moodTest, pageTest, brunnerMunzelTest, kw Conover/Nemenyi/Dunn all-pairs, dunnTest, dscfAllPairsTest, frd Conover/Nemenyi, gamesHowellTest, tamhaneT2Test, tukeyTest, scheffeTest, scheffePostHoc, kendallW, pairwiseTTest, pairwiseWilcoxTest, pairwisePropTest, pAdjust (hommel by closed testing), williamsTest and shirleyWilliamsTest statistics (max-min formula, 1800 values), pDunnettUpper (own quadrature, normal / large df), scale 1e200 and 1e-200 for the mean-based comparisons.

Also checked: kwManyOneConoverTest (statistics and unadjusted p). Not independently verified: kwManyOneDunnTest and the single-step many-to-one p-values (only run / shared pDunnettUpper), Shirley-Williams permutation p-values, Williams' critical-value table against the papers (only monotonicity and interpolation consistency), simulated chi-squared p-values, small-df multivariate t probabilities.

Confirmed findings: high 1, medium 3, low 1.
