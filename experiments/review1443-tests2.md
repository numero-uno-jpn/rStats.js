# Review 1.44.3: hypothesis tests, second part (src/htest: tableTests, chisqTest, fisherTest, propTest, binomTest, poissonTest, mcnemarTest, mantelhaenTest, twoByTwo, boschlooTest, binomCI, trendTests)

Base 9c64c5fa (dev/review-1.44.3), dist rebuilt. Scripts and R files: ~/.claude/jobs/e76da9c2/tmp/review-tests2/ (p1-p6.mjs, r1-r4.R).
R: rstats-oracle-amd64:4.6.2 (base stats, DescTools); each R file passed scripts/r-experiment-check.mjs first.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| U1 | src/htest/fisherTest.ts:574 (fisherRxC) | The exact r x c test has no limit on the size of the network. A 4 x 4 table with n = 120 takes 1.6 s (R 0.006 s), n = 200 takes 33 s (R 0.034 s). A 5 x 5 table with n = 250 runs for 90 s and then crashes the Node process with "JavaScript heap out of memory", which cannot be caught. R stops at once with "FEXACT error 6. LDKEY=621 is too small for this problem". There is a guard for the 2 x 2 support, the simulation and mantelhaen, but none here | confirmed | medium |
| U2 | binomTest.ts:143,146; propTest.ts:130; poissonTest.ts:162,168,171; fisherTest.ts:427,429; mantelhaenTest.ts:99; tableTests.ts:540; binomCI.ts:113 (intervalLevel, also used by binomDiffCI, binomRatioCI and oddsRatio) | A number option given as `null` is taken as the default because of `??` (the same pattern as T4 in part 1). `binomTest(7, 10, {p: null})` tests p = 0.5. `confLevel: null` becomes 0.95. `poissonTest` `r: null` and `T: null` become 1. `fisherTest` `or: null` becomes 1. R stops in every case | confirmed | medium |
| U3 | src/htest/trendTests.ts:226,234 (orderedGroups) | `jonckheereTest` with a repeated entry in `levels` reorders the groups without any message. With `levels: [1, 2, 3, 1]` the map keeps the last position of 1, so the order becomes 2, 3, 1 and JT is 4 (p 0.578) instead of 12 (p 0.022). R's `factor(g, levels = c(1, 2, 3, 1))` stops with "factor level [4] is duplicated" | confirmed | medium |
| U4 | src/htest/chisqTest.ts:233-244, 281, 396 | `chisqTest` does not check that counts are numbers. Numeric strings (for example cells read from a CSV) get through the `>= 0` checks, and then `+` joins them as text. `[["12","5"],["7","9"]]` returns X-squared 328.3 and p 2.2e-73 (with numbers: 1.456 and 0.228). `["10","20","30"]` returns NaN. R: "invalid 'type' (character) of argument". gTest, stuartMaxwellTest, goodmanKruskalGamma, lblTest and the twoByTwo functions do reject non-numbers. For the same input fisherTest throws "f.lower = f(lower) is NA" and binomTest("7","10") throws "incorrect length of 'x'", which are wrong errors | confirmed | high |
| U5 | src/htest/fisherTest.ts:146-148 | `fisherTest([1, 2, 3, 4])` (a vector, not a table) gets past the shape check, because `nc` is `undefined` and `undefined < 2` is false. It then throws "all entries of the table are zero". R: "if 'x' is not a matrix, 'y' must be given" | confirmed | medium |

## Confirmed findings

### U1
```js
T.fisherTest([[7,8,7,8],[8,7,8,7],[7,8,7,8],[8,7,8,7]])        // p 1, 1608 ms
T.fisherTest([[12,13,12,13],[13,12,13,12],[12,13,12,13],[13,12,13,12]]) // p 1, 33511 ms
T.fisherTest(5 x 5, cells 8 + ((i + j) % 5), n = 250)
// after ~90 s: FATAL ERROR: Ineffective mark-compacts near heap limit ... JavaScript heap out of memory
T.fisherTest(3 x 5 of 20)                                       // 1572 ms
```
R: the same tables take 0.006 s, 0.034 s and 0.024 s. For the 5 x 5 table R gives, in 0.02 s, "FEXACT error 6. LDKEY=621 is too small for this problem, ... Try increasing the size of the workspace".

### U2
```js
T.binomTest(7, 10, {p: null}).pValue           // 0.34375 (p = 0.5)
T.binomTest(7, 10, {confLevel: null}).confLevel // 0.95; same for propTest, mantelhaenTest, goodmanKruskalGamma, binomCI
T.poissonTest(7, {r: null}).nullValue          // 1;  {T: null}.parameter 1
T.fisherTest([[3,1],[1,3]], {or: null}).nullValue // 1
```
R: `binom.test(7, 10, p = NA)` gives "'p' must be a single number between 0 and 1". `binom.test`/`prop.test(conf.level = NA)` give "'conf.level' must be a single number between 0 and 1". `poisson.test(7, r = NA)` gives "'r' must be a single positive number". `poisson.test(7, T = NA)` gives "'T' must be nonnegative". `fisher.test(or = NA)` gives "'or' must be a single number between 0 and Inf".

### U3
```js
T.jonckheereTest([1,2,3,4,5,6], [1,1,2,2,3,3], {levels: [1,2,3,1]})  // JT 4, p 0.5778
T.jonckheereTest([1,2,3,4,5,6], [1,1,2,2,3,3], {levels: [2,3,1]})    // JT 4, p 0.5778 (the same)
T.jonckheereTest([1,2,3,4,5,6], [1,1,2,2,3,3], {levels: [1,2,3]})    // JT 12, p 0.0222
```
R: `factor(c(1,1,2,2,3,3), levels = c(1,2,3,1))` gives "factor level [4] is duplicated".

### U4
```js
T.chisqTest([["12","5"],["7","9"]])  // statistic 328.31, p 2.25e-73, expected [[1.262,0.586],[0.798,0.371]]
T.chisqTest([[12,5],[7,9]])          // statistic 1.456,  p 0.2276
T.chisqTest(["10","20","30"])        // statistic NaN, expected [[0.012,0],...]
T.fisherTest([["12","5"],["7","9"]]) // RangeError: f.lower = f(lower) is NA
```
R: `chisq.test(matrix(c("12","7","5","9"), 2))` and `chisq.test(c("10","20","30"))` both give "invalid 'type' (character) of argument". `fisher.test` of the character matrix gives "all entries of 'x' must be nonnegative and finite".

### U5
```js
T.fisherTest([1, 2, 3, 4])  // RangeError: all entries of the table are zero
```
R: `fisher.test(c(1,2,3,4))` gives "if 'x' is not a matrix, 'y' must be given".

## Checked and consistent
- Inputs left unchanged: every function in the area was called with deeply frozen inputs and options, and none wrote to them.
- Parallel vectors: chisqTest(x, y) drops pairs where either value is missing, and rowLevels/colLevels match the counts. mcnemarTest(x, y) treats null/undefined as missing. propTest drops a group where x or n is NaN, keeps R's original "prop i" names, and maps `p` to the groups kept. jonckheereTest drops pairs where either value is missing.
- Orientation: the factor-form tables of chisqTest (rows = x), the expected/residual/stdres tables, mantelhaen (strata as an array of I x J tables, cells in column-major order), and oddsRatio / boschloo (rows = groups).
- Stuart-Maxwell `N` is the total over the categories kept: 42, the same as DescTools for a table with a category removed.
- Options: Yates' correction is not applied when simulating but is applied when the simulation falls back because of zero margins (as R). prop.test forces two-sided when k > 2 or when p is given with k = 2 (as R). fisher r x c returns `alternative` as given (as R). mantelhaen ignores `exact` and `alternative` for I x J x K (as R). binomTest([s, f], n) ignores n (as R).
- Empty, 1 x k and k x 1 inputs give errors or R's goodness-of-fit form. A zero row in chisqTest gives NaN with the warning (as R). A singular I x J x K covariance is an error.
- propTrendTest with NaN in x or n is an error (R: "0 (non-NA) cases"). A missing score drops that group from the regression, while the pooled p still uses every group (as R's lm).
- Speed: the exact Mantel-Haenszel test with two strata of about 2000 counts takes 37 ms. Boschloo, the exact JT, the 2 x 2 Fisher test and the simulations all have size guards.

Confirmed findings: 5
