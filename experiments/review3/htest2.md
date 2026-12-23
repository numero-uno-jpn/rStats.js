# htest2: third reading of 1.49.2

| id | file:line | finding | status | severity | age |
|---|---|---|---|---|---|
| H2-1 | tTOST.ts:271-277 (`standardised`, two samples with `glass`) | default ("nct") interval of Glass's delta is wrong with unequal SDs: it can exclude its own estimate | confirmed | high | older |
| H2-2 | tTOST.ts:316-325 (paired with `glass`) | the nct interval of the paired Glass's delta ignores the correlation (width is that of sdif = the glass SD); goulet undercovers too | confirmed (simulation) | medium | older |
| H2-3 | tostExtra.ts:368, 463 (`wilcoxTOST`) | rounding of x - y, x - mu, mu + bound splits ties: p, V and rb depend on the unit; no `digitsRank`, no warning | confirmed | high | older |
| H2-4 | tTest.ts:265 (paired; also tost, tTOST, logTOST through tTestMoments) | a constant paired difference in decimals is not recognised: t = 1.5e14, or p = 0.61 at mu = the difference; an error in whole units | confirmed | medium | older; tTOST's Infinity SMD beside it is new |
| H2-5 | normalityTests.ts:248 (`pearsonTest`) | even number of classes and values equal to the mean: rounding of the mean moves all of them to the next class | confirmed | medium | older |
| H2-6 | tostExtra.ts:841 (`bootTTOST`) | two-sided bootstrap p where resamples tie with t0: `T <= t0` decided by rounding, changes with the unit and origin | confirmed | low-medium | older |
| H2-7 | leveneTest.ts:76 | groups of equal \|x - centre\| (n = 2 per group): deviations differ by rounding: F = 1, p = 0.46 in decimals, NaN in whole units | confirmed | low | older |
| H2-8 | core/shapiro.ts:92 | W loses digits with a large origin (values / range before centring) | confirmed | low | older |
| H2-9 | varTest.ts (`bartlettTest`), aov.ts (`TukeyHSD`) | all groups constant: NaN without a warning or error (varTest and onewayTest throw) | confirmed | low | older |
| H2-10 | ansariTest.ts (`exactInterval`) | exact limits can differ with the unit: equal ratios x/y split by rounding (2 of 300 data sets; documented R-like algorithm) | confirmed | low | older |

## Evidence (scripts a.mjs to k.mjs here)

**H2-1.** `tsumTOST({m1:1,sd1:1,n1:1000,m2:0,sd2:3,n2:1000},{eqb:.5,glass:"glass1"}).smd`: estimate 0.99925, confInt [0.3724, 0.5212]: the estimate is outside. Right: about [0.833, 1.170], from the 5% and 95% points of simulated (m1 - m2)/s1 (4000 draws), and `smdCi:"z"` gives [0.8306, 1.1679]. Why: t = d/(sG sqrt(1/nG + r^2/nO)) has noncentrality delta/sqrt(1/nG + r^2/nO), so a limit L must be multiplied by sqrt(1/nG + r^2/nO); the code multiplies by sqrt(1/n1 + 1/n2). They agree only for r = sO/sG = 1.
Raw data: `tTOST([10,12,9,11,13,10,12,11],[2,14,-3,9,20,1,7,-6],{eqb:.5,glass:"glass1"})`: 3.731, interval [0.00004, 1.538].
Coverage of the 90% interval, n = 30 + 30, delta 1, 600 runs: sd2/sd1 = 2: 0.55; 1: 0.895; 0.5: 0.79 ("z": 0.907, 0.911, 0.914 in 1500 runs). "goulet" with ratio 2: 0.755.
The comment in the code says TOSTER does this; differences-from-r.md does not mention it. (The Glass df, n1 + n2 - 2, is a second approximation, "as TOSTER".)

**H2-2.** Paired, glass1, n = 30, delta 1, nct coverage of a nominal 90%: rho 0.9 and equal SDs 0.988; rho 0 0.792; sd2 = 2, rho 0.5 0.700. goulet 0.805, 0.866, 0.691. "z" 0.913, 0.914, 0.912. Why: d sqrt(n)/s1 is not a noncentral t; d sqrt(n)/sdif is. The scale sdif/s1 is missing from t and from hn.

**H2-3.** x = 36.5 36.8 37.1 36.4 38.2 37.7 36.9 39.1 37.4 36.6, y = 36.3 36.9 36.8 36.5 37.9 37.4 36.7 39.0 37.5 36.3, paired, eqb 0.3: upper test V = 10, p = 0.0402; the same data times 10 as integers with eqb 3: V = 0, p = 0.0168. The integers are right: there the differences less the bound are exact, so equal ones tie and those equal to the bound are 0.
x = [3,11,4,10,1,6,5,5,2,2,5,8,3], y = [3,9,2,1,1,6,4,0,0,12,5,10,0] paired: two-sided p 0.2562, rb 0.4396; divided by 10: p 0.1921, rb 0.4725. Two samples (eqb 2): p 0.2937 against 0.2680.
300 simulated paired sets (n = 12, one decimal): the TOST p differed in 299, and the decision at 0.05 in 26. `wilcoxTest` has the same default (as R) but offers `digitsRank`; `wilcoxTOST` neither passes nor accepts it, and `rankBiserial` ranks the raw differences too.

**H2-4.** T = [36.5,36.8,37.1,36.4,38.2,37.7,36.9,39.1], S = T + 0.2 (one decimal). `tTest(S,T,{paired:true})`: t = 1.49e14, p = 1.6e-97; with mu 0.2: t = -0.537, p = 0.608; `tost` and `tTOST` with bound 0.2: p = 0.304. In tenths as integers: "data are essentially constant", which is right (every difference is 2). The threshold is 10 eps |mean difference|, but the rounding noise is of the size eps |x|. By the code as in R (not run). In 1.49.2 tTOST's `pairSpread` recognises the same differences as constant and gives SMD Infinity [Infinity, Infinity] beside a finite t (1.49.1: 4.7e13).

**H2-5.** `pearsonTest([6,2,5,4,5,11,1,5,6,11,10])`: P = 3.727, p = 0.292; divided by 10: P = 10.27, p = 0.0164. The mean is 6 exactly, so z = 0 and the class is floor(1 + 6/2) = 4: the integer result is right. In 4000 random integer sets of n 10 to 40, 9 changed, all among the 44 with an even number of classes and a value equal to the mean.

**H2-6.** `bootTTOST([3,1,5,2,4], undefined, {eqb:1, mu:3, R:999})`: two-sided p 0.863; divided by 10 with the same seed 0.971. x = 1..5 against [2,3,3,3,4], R 1999: 0.833 against 0.896. t0 = 0 and many resamples have T* = 0 exactly; in decimals some fall above. The one-sided and TOST p moved by at most a few replicates. In a special set (integer mean equal to mu) 9 of 15 changed.

**H2-7.** `leveneTest([1.1,1.3,2.4,2.6,3.0,3.2],[1,1,2,2,3,3])`: F = 1, p = 0.465; times 10: NaN (0/0: every deviation is 1). With 2.8 for 2.6: F = 1.6e29 against Infinity.

**H2-8.** 12 values plus 0: W = 0.83215805; plus 1.7e12 (time stamps in ms): 0.83215645; plus 1e15: 0.82852, p 0.0201 for 0.0223. sfTest and adTest do not change. W does not depend on the origin.

**H2-9.** `bartlettTest([[1,1],[2,2]])` p NaN; `TukeyHSD([[1,1],[1,1,1]])` pAdj NaN; no warning.

**H2-10.** Largest of 300 random sets: upper limit 2.2727 for the integers, 2.375 for the same data / 10 (data in i.mjs, seed 11).

## Read and tested without a fault
Read completely: all files named, except the TSDoc of cor, polycor, ksTest, aov, normalityTests, ansariTest, equivalence, testFormula, groups and the small files (only its code was read), and all of core/ but the three files excluded. The diff: every hunk that is not generated code or TSDoc.
- ksTest two-sample exact p against enumeration of all splits, with and without ties, 3 alternatives (180 checks); one-sample exact against simulation. ansariTest exact p by enumeration, both tails; interval coverage 0.944 and 0.943.
- corTest: Kendall and Spearman exact by all permutations (n 6); tied Kendall variance by permutation; constant data.
- onewayTest = definition = formula form; Welch = tTest; leveneTest = ANOVA of the deviations; TukeyHSD k = 2 = t test; formula forms with levels, missing rows, log(y); duality of the tTest, varTest, zTest intervals.
- tost = tTOST = two tTests; tsumTOST = tTOST (all designs, mu, rm, goulet, t, glass); swapping paired x and y. Welch g(av) coverage 0.87 to 0.955.
- polychor and polyserial (ML, stdErr), including the new small-cell code: log-likelihood maximum, variance and chi-square against an independent integration, transposed and reversed tables; 1.49.2 agrees with 1.49.1 except where the old polyserial stuck at 0.9999 (true rho 0.995; now 0.9968, checked as a maximum). The new polyserial binning agrees with a direct count.
- Sizes of shapiro, lillie, sf, ad, cvm at n 5 to 50: 0.045 to 0.057.
- Unit, origin (+100003), row order, and missing row left in against removed, for 34 calls on 150 data sets: only the findings above.
- aov(x, g) with "" as a label (1.49.2) agrees with the formula; predict of aov = predict of lm; typed arrays; the new input errors did not refuse any valid sample tried.

## Not reached
binomDiffEquivalenceTest beyond reading (its statistics are in twoProportions); aov with Error() and weights; large-n work limits; ksTest exact for n in the hundreds against an independent value; Ansari's normal interval with ties; bootTTOST interval coverage; dataUsage counts; naAction "fail"; R was not run, so "as R" above is from the comments and documents only.
