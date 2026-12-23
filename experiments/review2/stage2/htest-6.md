# htest-6 review

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| F1 | htest/multipleComparisons.ts:412 | manyOneUTest: sign of z taken from rank SUMS, so with unequal group sizes a higher group gets a negative z (one-sided p inverted) | confirmed | high |
| F2 | htest/rankTests.ts:319-324 | pageTest: continuity correction -0.5 for every alternative; "less" is anti-conservative and two.sided depends on treatment order | confirmed | high |
| F3 | htest/rankTests.ts:464-470 | quadeTest: all treatments equal in every block (A = B = 0) gives p = (1/k!)^(b-1), e.g. 9.9e-8 | confirmed | medium |
| F4 | htest/williams.ts:254 (139) | williamsTest: df < 5 gives critValue NaN but reject = false, with no warning | confirmed | medium |

## F1
    x = [1..10, 11,12, 13,14,15]; g = ten "a" (control), two "b", three "c"
    manyOneUTest(x, g).statistic                    -> [[-2.148], [-2.535]]
    manyOneUTest(x, g, {alternative:"greater"}).pValue -> [[0.99927], [0.99988]]
Expected: both groups lie wholly above the control, so z positive (+2.148, +2.535) and small "greater" p. The doc comment says "positive when the group ranks higher than the control"; wilcoxTest([11,12],[1..10],{alternative:"greater",exact:false,correct:false}) = 0.0158.
Cause: `return rankSumControl < rankSumGroup ? -stat : stat`: compares sums (55 vs 23), not mean ranks or U (compare uControl with uGroup in the right direction). Two-sided p is unaffected. It may copy PMCMRplus (not checked, no R); not in differences-from-r.md.

## F2
    y = [[1,2,3],[2,1,3],[1,3,2],[1,2,3],[3,1,2]]; rv = y with columns reversed
    pageTest(y,{alternative:"greater"}) -> 0.0774      pageTest(rv,{alternative:"less"}) -> 0.0410
    pageTest(y,{alternative:"less"})    -> 0.9226      pageTest(rv,{alternative:"greater"}) -> 0.9590
    pageTest(y) two.sided -> 0.1547                    pageTest(rv) -> 0.0820
    pageTest([[1,2,3],[3,2,1]]) two.sided -> 0.803, "less" 0.401   (here L equals E exactly)
Expected: reversing the columns mirrors L about E, so each pair above must be equal, and L = E gives two-sided p = 1. Enumerating all 6^5 rank tables: P(L<=55) = P(L>=65) = 0.0795 (the code gives 0.041, across 0.05).
Cause: `statistic = (estimate - expected - 0.5)/sqrt(v)` is used for pnorm (less) and 2*pnorm(-|z|) too. Correct: +0.5 for less, |L-E|-0.5 (not below 0) two-sided. May copy PMCMRplus; not in differences-from-r.md (D0678/D1325 do not cover it).

## F3
    quadeTest(ten blocks [5,5,5]) -> statistic NaN, pValue 9.92e-8, warnings []
    friedmanTest(same)            -> pValue NaN
    quadeTest([[1,1,1],[2,2,2]])  -> pValue 0.1667
Expected: NaN (or 1) with no difference between treatments. Conover's (1/k!)^(b-1) is for A = B with every block ranking the treatments identically and distinctly; with all ties A = B = 0.
Cause: `if (A === B)` does not exclude A === 0. R may do the same (not checked).

## F4
    williamsTest([1,1.1,5,5.1,9,9.1], ["0","0","1","1","2","2"])
    -> statistic [56.6, 113.1], critValue [2.353, NaN], reject [true, false], df 3, warnings []
Expected: reject unknown (NaN/null, as R's NA) or a warning; "false" for t = 113 reads as not significant (the lower dose, t = 56.6, is rejected).
Cause: `reject: statistic.map((t, i) => t > crit[i]!)` with crit NaN from tableAt for df < 5.

## Checked, no fault found
- pAdjust: holm, hochberg, bonferroni, BH, BY, hommel (against closed testing with Simes) with ties, NaN, unsorted, n given.
- binomCI: all 7 methods against their defining equations at x = 0, 1, n/2, n-1, n; n up to 1000; three sides; levels 0.95 and 0.6.
- binomTest two-sided (n <= 25) and one-sample poissonTest two-sided against brute-force sums.
- Read only, no fault found: binomTest.ts, poissonTest.ts, chisqTest.ts, mcnemarTest.ts, trendTests.ts, conoverNemenyi.ts, scheffe.ts, dunnett.ts, brunnerMunzelTest.ts, pairwise.ts (from line 40), propTest.ts, tableTests.ts, core/twoProportions.ts.
- Note only (documented as R's behaviour in the code): propTest's one-sample continuity correction is capped by |x - n p|, so its interval depends on the hypothesised p.
- Suspicion only: shirleyWilliamsTest "boot" (default two.sided) uses the increasing-trend statistic for decreasing data, so amalgamation does not work there. PMCMRplus behaviour, probably.

## Swept patterns (unknown option strings, unequal lengths, null as 0)
None noticed in any of these functions.

## Coverage
Read completely (apart from import headers): pAdjust, binomCI, binomTest, poissonTest, propTest, chisqTest, mcnemarTest, trendTests, rankTests, conoverNemenyi, multipleComparisons, pairwise, williams, scheffe, dunnett, brunnerMunzelTest, core/twoProportions, tableTests.
Run: manyOneUTest, pageTest, quadeTest, friedmanTest, williamsTest, binomCI, binomTest, poissonTest, pAdjust, mcnemarTest, dunnTest, kwAllPairsDunnTest, pairwiseTTest, pairwisePropTest, frdAllPairsNemenyiTest, jonckheereTest, cochranQTest, chisqTest, propTest, scheffePostHoc, wilcoxTest.
Not covered: binomDiffCI / paired differences (twoByTwo.ts is in htest-1's part; core/twoProportions.ts only read, not run); simulated p-values with a seed (read only); the Williams critical-value table and the exact Dunnett integral (not recomputed); tableTests functions (read only); helpers in groups.ts and testFormula.ts.

Confirmed: high 2, medium 2, low 0
