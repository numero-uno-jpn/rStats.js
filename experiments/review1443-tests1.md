# Review 1.44.3: hypothesis tests, first part (src/htest: tTest, wilcoxTest, varTest, ksTest, normalityTests, ansariTest, brunnerMunzelTest, onewayTest, aov, rankTests, leveneTest, cor, testFormula, groups)

Base a3bc7422 (dev/review-1.44.3), dist rebuilt. Scripts and R files: ~/.claude/jobs/e76da9c2/tmp/review-tests1/ (t1-t10.mjs, r1-r10.R).
R: rstats-oracle-amd64:4.6.2 (base stats, PMCMRplus, BSDA, lawstat); each R file passed scripts/r-experiment-check.mjs first.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| T1 | src/htest/aov.ts:104-110 (aovGroups) | `aov(x, g)` (one sample with labels) sorts the values by group before fitting: `residuals`, `fittedValues` and `y` come back in group order while `rows` says `[0, 1, ..., n-1]`, so `residuals[i]` is not the residual of `x[i]`. A missing value is dropped without a trace (`rows` [0,1,2], `inputRowCount` 3 for 4 inputs). `aov("y ~ g", {y: x, g})` and R give input order | confirmed | high |
| T2 | src/htest/aov.ts:96 | `aov(formula, data, {naAction: "fail"})` with an `Error()` term returns the strata fit; the rows with a missing value are left out silently. Without `Error()` the same call throws "missing values in object", and R's `aov(y ~ A + Error(id), na.action = na.fail)` stops with that message | confirmed | medium |
| T3 | src/htest/testFormula.ts:169-173 (blockData) | `friedmanTest`, `quadeTest` and `pageTest` with a transformed response (`"log(y) ~ w \| b"`) throw "object 'log(y)' not found": the data returned by `plainTerms` are discarded and the raw frame is asked for the column `log(y)`. R's `friedman.test(log(y) ~ w \| b)` gives 6, `quade.test` 12 | confirmed | medium |
| T4 | src/htest/tTest.ts:132,135; wilcoxTest.ts:189,194; varTest.ts:94,97; aov.ts:290,300 (zTest), 219 (TukeyHSD); cor.ts:408; ansariTest.ts:108; brunnerMunzelTest.ts:71 | A number option given as `null` (`mu`, `ratio`, `confLevel`) is taken as the default through `??`: `tTest(x, {mu: null})` tests mu = 0, `varTest(x, y, {ratio: null})` ratio 1, `confLevel: null` 0.95. R's NA stops ("'mu' must be a single number", "'ratio' must be a single positive number", "'conf.level' must be a single number between 0 and 1"; BSDA's z.test "mu must be a single number"). The F8 fix (1.44.1) covered the distribution parameters only | confirmed | medium |
| T5 | src/htest/testFormula.ts:61 (PAIR) | `tTest`/`wilcoxTest` with `"Pair(log(a), b) ~ 1"` throw "the function Pair() is not supported in a formula": the Pair pattern takes plain names only. R gives t = -5.541 | confirmed | low |

## Confirmed findings

### T1
```js
const x=[1,5,2,6,3,9], g=["a","b","a","b","a","b"];
T.aov(x,g).residuals            // [-1, 6e-32, 1, -1.667, -0.667, 2.333]  (a,a,a,b,b,b)
T.aov(x,g).rows, .y             // [0,1,2,3,4,5]  [1,2,3,5,6,9]
T.aov("y ~ g",{y:x,g}).residuals// [-1, -1.667, 6e-32, -0.667, 1, 2.333]  (input order)
T.aov([1,NaN,2,6],["a","b","a","b"]).rows, .inputRowCount   // [0,1,2]  3
```
R: `residuals(aov(x ~ g))` is `-1.000 -1.667 0.000 -0.667 1.000 2.333` (input order).

### T2
```js
const d={y:[5,6,7,8,6,7,9,10,NaN,8,9,11], A:[...], id:[1,1,1,2,2,2,3,3,3,4,4,4]};
T.aov("y ~ A + Error(id)", d, {naAction:"fail"})   // returns {formula, multistratum, strata, ...}
T.aov("y ~ A", d, {naAction:"fail"})               // Error: missing values in object
```
R: `aov(y ~ A + Error(id), data = d, na.action = na.fail)`: "missing values in object".

### T3
```js
const d={y:[1..9], w:["a","b","c",...], b:[1,1,1,2,2,2,3,3,3]};
T.friedmanTest("log(y) ~ w | b", d)   // Error: object 'log(y)' not found
T.quadeTest("log(y) ~ w | b", d)      // the same
```
R: `friedman.test(log(y) ~ w | b, data = d)$statistic` 6 (as `y ~ w | b`), `quade.test(...)` 12.

### T4
```js
T.tTest(x,{mu:null}).nullValue, .statistic        // 0, 6.526 (= mu 0)
T.wilcoxTest(x,{mu:null}).pValue                  // 0.015625 (= mu 0)
T.varTest(x,y,{ratio:null}).nullValue             // 1
T.zTest(x,{sigmaX:1,mu:null}).nullValue           // 0
T.tTest(x,{confLevel:null}).confInt               // the 95 % interval
```
R: `t.test(x, mu = NA)` and `wilcox.test(x, mu = NA)`: "'mu' must be a single number"; `var.test(x, y, ratio = NA)`: "'ratio' must be a single positive number"; `t.test(x, conf.level = NA)`: "'conf.level' must be a single number between 0 and 1".

### T5
```js
T.tTest("Pair(log(a), b) ~ 1", {a:[1.2,3.4,2.2,5.1,4.4], b:[2,3.9,2.5,6,4.1]})
// Error: invalid formula: the function Pair() is not supported in a formula
```
R: `t.test(Pair(log(a), b) ~ 1, data = d2)$statistic` -5.541488.

## Checked and consistent
- Missing and infinite values against R: t.test with Inf (NaN), wilcox.test one-sample, paired (Inf and Inf - Inf) and two-sample with Inf, cor.test kendall/spearman with Inf, ansari.test, ks.test with ±Inf, oneway.test with Inf; paired drops whole pairs; Pair formula with naAction fail/omit; group labels null/NaN dropped together with their values (labelledGroups).
- Degenerate inputs against R (21 cases): all-zero and all-tied signed rank and rank sum (exact, with intervals), ks.test and ansari.test all tied, kruskal/fligner with one value per group, Kendall/Spearman with n = 2 and a constant sample, t.test var.equal with n = 1 + 2, one-observation ks and wilcox, mood 2 + 1, quade/friedman with two blocks. (One difference: `wilcox.test(c(2,2,2), mu = 2, conf.int = TRUE)` gives R [2, Inf], rStats.js [-Inf, Inf]; the conditional test never rejects, so rStats.js's interval is the defensible one.)
- Block formulas with an all-missing block (friedman, quade: as R with a numeric block), and with a missing cell (error as R).
- Options: formula with `paired` (error as R), wilcox normal-approximation estimate and intervals for all three alternatives (= R to 10 digits), Spearman exact at n = 1290 and 1289 (= R), PMCMRplus pageTest for all three alternatives (= R), BSDA z.test minimum sizes, lawstat Brunner-Munzel complete separation (Inf / NaN as lawstat), default exact rules, confLevel checks (D0583).
- No input changed in place and the same result on a second call: 28 functions on arrays and Float64Arrays with NaN, and the matrix and list forms of friedman, quade, bartlett, kruskal, oneway. The only module cache (Spearman counts for n <= 9) is read-only.
- Time: exact signed rank n = 3000 (5 s; 8.5 s with the interval, within the documented limit), exact rank sum 300 x 300 with interval 0.2 s, Kendall exact n = 1000 1.4 s, normal-approximation intervals at n = 1e5 1.2 s, Kendall n = 3e4 2.8 s (O(n^2) as R, D0614).

Confirmed findings: 5
