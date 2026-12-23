# htest6: third reading of 1.49.2

| id | file:line | fault | status | severity | since |
|---|---|---|---|---|---|
| H1 | rankTests.ts:565-594 | flignerTest: statistic Infinity, p = 0, no warning, when all absolute deviations are equal (constant groups; 0/1 data with medians 0.5) | confirmed | high | older |
| H2 | rankTests.ts:565-580 | flignerTest: ties among abs(x - median) are split by rounding; p depends on the unit of the data | confirmed | high | older (R probably the same) |
| H3 | rankTests.ts:475-481 | quadeTest: the same for ties among the block ranges | confirmed | high | older (R probably the same) |
| H4 | williams.ts:285-295, 356 | shirleyWilliamsTest "boot": mathematically equal statistics are split by rounding in abs(t*) >= abs(t), p too small | confirmed | medium | older |
| H5 | williams.ts:346, 355 | shirleyWilliamsTest "two.sided" uses only the upward statistic: x and -x give different p-values | confirmed | medium | older (PMCMRplus's behaviour according to the code) |
| H6 | multipleComparisons.ts:672 | dunnTest with levels and "" (missing) labels: chi2 counts the "" rows as a group | confirmed | medium | older |
| H7 | poissonTest.ts:106-111, 214 | poissonTest, two counts, r != 1: `parameter` ("expected count1") is not the expected count | confirmed | medium | older (R's formula according to the code) |
| H8 | chisqTest.ts:276-282, 341 | chisqTest goodness of fit, simulatePValue, a category with p = 0 and count 0: statistic NaN but p = 1/(B+1) | confirmed | medium | older |
| H9 | pairwise.ts:321 | pairwisePropTest: one pair with 0 (or only) successes in both groups stops the whole table | confirmed | medium | older |
| H10 | propTest.ts:155-181 | propTest, two groups with p given: the continuity correction overshoots, a perfect fit gets X-squared 0.15 | confirmed | low | older |
| H11 | conoverNemenyi.ts:386, 493; rankTests.ts:279 | long form with typed-array labels: wrong error from frdAllPairsConoverTest and pageTest (frdAllPairsNemenyiTest takes them) | confirmed (frdManyOneNemenyiTest: suspected, same code) | low | older |
| H12 | trendTests.ts:240-265 | jonckheereTest with levels: "" is an error, in the other (x, g) tests it is missing | confirmed | low | older |

No fault found that is new in 1.49.2. H1, H6 and H9 were also run on old.mjs with the same result; "older" for the others is from the diff, which does not touch those lines.

## Evidence (scripts a.mjs to f.mjs here)
H1. flignerTest([[0,1,0,1,0,1],[1,0,1,0,0,1,1,0]]) -> statistic Infinity, p 0, warnings []. Both medians are 0.5, every deviation is 0.5, all scores are equal, so the statistic is 0/0. Also [[1 x7],[2 x7],[3 x7]] and three identical constant groups. Of the 169 pairs of constant groups with sizes 2..14, 123 give a p that is not NaN. Cause: total/n differs from the common score by an ulp and variance(a) is 0. moodTest already guards against this (line 690).

H2. [[1.1,1.3,1.4,1.6,1.9],[2.2,2.4,2.7,2.8,3.1],[0.5,0.9,1.3,1.8,2.4]]: 3.50597, p 0.17326; the same data x 10 as integers: 3.31562, p 0.19056. The integers are exact, so theirs is right: a change of unit cannot change ranks. 300 random integer data sets (groups of 6, 7, 8) against x/10: 278 differ, at most p 0.7446 against 0.6257.

H3. [[0.3,0.1,0.2],[0.5,0.7,0.6],[1.1,1.4,1.2],[0.8,0.9,1.0],[2.3,2.1,2.6]]: F 0.53694, p 0.60421; x 10: F 0.77477, p 0.49253 (right, integers). Ranges 0.19999999999999998 and 0.19999999999999996 are both 0.2. 300 random 7 x 4 sets: 73 differ, at most 0.2106 against 0.1066.
For H2 and H3, differences-from-r.md has only the overflow case (D0169).

H4. x = [1,2,6,4,5,7,3,8,9], g = 0,0,0,1,1,1,2,2,2, dose 2. All 1680 assignments enumerated: P(abs(T) >= abs(t)) = 0.0875 with ties counted (tolerance 1e-10), 0.0780 with raw >=. Library, nperm 40000: 0.0762 (Monte Carlo SE 0.0014). The data [2,3,5,1,6,7,4,8,9] have the same statistic (1.63978318349985 against ...846, ulps apart) and get 0.0876. x = [1,4,6,2,5,8,3,7,9]: 0.2226 with ties, 0.2179 raw, library 0.2148. Venkatraman's test had the same fault and counts ties within 64 ulp since 1.47.0 (D1523).

H5. x = 1..6 | 7..12 | 1.5..6.5: p of dose 2 is 0.0701, and 0.7647 for -x (setSeed(1)). x falling over 4 groups: 0.027 and 0.0132 for doses 2 and 3; for -x 0.0014 and 0. A two-sided test cannot depend on the sign of the scale. Cause: the statistic is always the maximum over u (direction "greater"), only its absolute value is taken. Not in differences-from-r.md. If kept for R's sake, the documentation should say so.

H6. x = [1..9,20,21,22], g = a a a b b b c c c "" "" "", levels {g:["a","b","c"]}: chi2 10.3846; without the three rows 7.2. Z and P are the same in both. The documentation says "" is missing with levels; kruskalTest(x, g) is called with the raw g. A group whose values are all missing is left out correctly in the one case run.

H7. poissonTest([11,23],{T:[800,3011],r:2}).parameter = 7.974. Under H0 (rate ratio 2), count1 given the total 34 is binomial with 2*800/(2*800+3011), so its expectation is 11.798, and the p-value uses that probability. The denominator has r on the wrong time base. p, interval and estimate are right. The code comment says R reports this; not listed as a departure or an error of R.

H8. chisqTest([10,20,0],{p:[.5,.5,0],simulatePValue:true}): statistic NaN, p 0.0004998; without simulation p is NaN. NaN comparisons are false, so no replicate counts. An undefined statistic has no p-value (without the empty category the test is ordinary: X-squared 3.33).

H9. pairwisePropTest([0,0,5],[10,10,10]) -> Error "all proportions are 0 or all are 1". The pairs with group 3 are defined (unadjusted p 0.0389 each). D0979 documents the error for propTest only.

H10. propTest([5,10],[10,20],{p:[.5,.5]}): X-squared 0.15, p 0.928; observed = expected, so it should be 0 and 1 (as with correct: false). One group is capped: propTest(5,10) gives 0. What R does here was not checked.

H11. frdAllPairsConoverTest(Float64Array y, Int32Array groups, Int32Array blocks): "'y' must be a matrix ..."; pageTest: "'y' must be a non-empty matrix ...".

H12. jonckheereTest(x, g with "", {levels:["a","b","c"]}): "the group '' is not among 'levels'"; tukeyTest, pairwiseTTest, kwAllPairsDunnTest and kwAllPairsConoverTest drop those rows. The option's own documentation does not promise it.

## Read and tested, no fault found
All files of the part were read, dunnett.ts and core/twoProportions.ts included, and every hunk of the diff.
- Row order, missing rows left in or removed, levels given or default, monotone transforms (rank tests): 10 random data sets with and without ties, 23 calls of the (x, g) functions. dunnettTest and glhtDunnett were taken out of this run because they are slow. Change of unit and origin (x/8 + 1024): only flignerTest changed.
- friedmanTest, quadeTest, pageTest, Friedman-type comparisons, kendallW: block order; column order and an incomplete block (friedmanTest, quadeTest); long or formula form against matrix; pageTest mirrored; W against Friedman.
- Hunks: dunnettTest two-sided against own quadrature (agrees to 3e-6, the grid's error) and against t with one comparison (n to 1e6); manyOneUTest against wilcoxTest with unequal sizes; pageTest's correction and variance; quadeTest, williamsTest: read.
- Brute force or definition: binomTest, one-sample poissonTest, binomCI (wilson, wilsoncc, clopper-pearson, midp), two-sample Poisson interval by duality, jonckheereTest exact and tied variance, goodmanKruskalGamma's ASE, hommel, kwAllPairsConoverTest as t tests on ranks, propTest = chisqTest, lblTest = propTrendTest, stuartMaxwellTest = mcnemarTest on 2 x 2, brunnerMunzelTest swapped.

## Not reached
- core/twoProportions.ts: read only, nothing run. brunnerMunzelTest's df and interval, scheffePostHoc with contrasts, tamhane, Games-Howell and Tukey values, gTest's corrections: read, not recomputed.
- Williams's critical values against the published tables; simulated p-values of r x c tables; binomCI wald, agresti-coull, jeffreys and one-sided; moodTest's moments; Dunnett with very unequal sizes against an independent value (only bounds).
- What R returns in H2 to H5, H8 and H10 (no R here).
