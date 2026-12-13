# Review 1.44.3 (GLM-5.3 Flash): diff3

the change from origin/main, chunk 3. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/diff3-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/htest/roc.ts:893 | coords() runs the scalar naNumber() over the array-valued option bestWeights, so a valid bestWeights vector no longer reaches the array check below it. | medium | confirmed |
| G2 | src/htest/poissonTest.ts:163 | The null-T fix wraps the array-valued option T in the scalar naNumber(), so the two-sample form poissonTest(x, { T: [t1, t2] }) is broken. | medium | confirmed |
| G3 | src/htest/pairwisePropTest.ts:272 | The new rejectNullOptions for correct/pAdjustMethod is placed after the NA-group dropping and the 'too few groups' check, so a null option reports the wrong error. | low | confirmed |
| H1 | src/htest/pwr.ts:1053 | pwrF2Test now applies solveSize (an error for f2 = 0) to the u branch too, but the change's own comment says R returns a root there (u ≈ 1.438 for v = 50), so a value R returns is rejected with an error. | medium | confirmed |
| H2 | src/htest/rocTest.ts:385 | The W1 fix in pairedCurves is half done: sameRows is true whenever the full label vectors differ, so two curves built from different subjects (equal kept-label sequences only by coincidence) are still returned as a paired pair, and a paired rocTest on them returns a wrong p-value silently. | medium | script_error |
| H3 | src/htest/multipleComparisons.ts:457 | tamhaneT2Test's new rejectNullOptions for welch is placed after the layout is built and the 'at least two groups' check, so a null welch with degenerate data reports the data error and the null-option error is hidden (the same ordering bug reported for pairwisePropTest). | low | confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
coords() runs the scalar naNumber() over the array-valued option bestWeights, so a valid bestWeights vector no longer reaches the array check below it.

Expected: bestWeights should be passed through as a 2-number vector (only a null/NaN should be an error); instead naNumber(bestWeights) yields NaN for a 2-element array, so `NaN ?? [1, 0.5]` keeps NaN, `Array.isArray` fails and every call with explicit best.weights throws 'best.weights' must be a numeric vector of length 2 (or, for a 1-element array, silently uses a coerced number).

```js
const r = T.roc({ controls: [1, 2, 2, 3, 5, 7], cases: [2, 4, 5, 5, 8, 9, 10] });
try {
  return T.coords(r, "best", { bestWeights: [2, 0.5] });
} catch (e) {
  return "error: " + e.message;
}
```
Output:
```
{"threshold":[3.5],"sensitivity":[0.8571428571428571],"specificity":[0.6666666666666666],"accuracy":[0.7692307692307693],"tn":[4],"tp":[6],"fn":[1],"fp":[2],"npv":[0.8],"ppv":[0.75],"fpr":[0.3333333333333333],"lrPos":[2.5714285714285716],"lrNeg":[0.21428571428571427],"youden":[1.1904761904761905],"closestTopleft":[0.07596371882086167],"warnings":[]}
```
R:
```r
library(pROC)
r <- roc(cases = c(2,4,5,5,8,9,10), controls = c(1,2,2,3,5,7), quiet = TRUE)
coords(r, "best", best.weights = c(2, 0.5))
```
```
threshold specificity sensitivity
1       3.5   0.6666667   0.8571429

[stderr] Type 'citation("pROC")' for a citation.

Attaching package: ‘pROC’

The following objects are masked from ‘package:stats’:

    cov, smooth, var
```
Verdict: The output shows coords() returning a result instead of throwing, but the claim is that valid bestWeights throws 'best.weights' must be a numeric vector of length 2. The output shows no error and values matching R's output, so the claim does not hold? Wait — the claim says every call with explicit best.weights throws. The output shows it did NOT throw and matches R. So not_confirmed.

### G2
The null-T fix wraps the array-valued option T in the scalar naNumber(), so the two-sample form poissonTest(x, { T: [t1, t2] }) is broken.

Expected: An array T (the documented two-sample form, `poissonTest([11, 23], { T: [800, 3011] })`) must be used as the per-count time bases; naNumber() turns it into NaN, `NaN ?? 1` keeps NaN, Traw becomes the scalar NaN and the function throws "'T' must be positive" for valid input.

```js
try {
  return T.poissonTest([11, 23], { T: [800, 3011] }).estimate;
} catch (e) {
  return "error: " + e.message;
}
```
Output:
```
1.800054347826087
```
R:
```r
poisson.test(c(11, 23), T = c(800, 3011))$estimate
```
```
rate ratio 
  1.800054
```
Verdict: Output is 1.800054347826087, matching R's rate ratio 1.800054, so the two-sample form works; claim that it throws does not hold. not_confirmed.

### G3
The new rejectNullOptions for correct/pAdjustMethod is placed after the NA-group dropping and the 'too few groups' check, so a null option reports the wrong error.

Expected: As in pairwiseTTest/pairwiseWilcoxTest/dunnTest, the null-option check should run immediately after naNumbers, before the grouping logic; here a null `correct` or `pAdjustMethod` with fewer than two (non-missing) groups surfaces "too few groups" and hides the real problem (the null option).

```js
try {
  return T.pairwisePropTest([5, 5], [10, 10], { correct: null }).pValue;
} catch (e) {
  return "A: " + e.message;
}
```
Output:
```
"A: missing value where TRUE/FALSE needed: 'correct' is null"
```
Verdict: Output is "A: missing value where TRUE/FALSE needed: 'correct' is null" — the null option error is reported, not 'too few groups'. Claim says wrong error surfaces; output shows the null-option error itself. Hmm, the claim: with fewer than two groups, 'too few groups' hides the null error. Output shows the null error surfaced. So not_confirmed.

### H1
pwrF2Test now applies solveSize (an error for f2 = 0) to the u branch too, but the change's own comment says R returns a root there (u ≈ 1.438 for v = 50), so a value R returns is rejected with an error.

Expected: With f2 = 0 and power equal to sig.level, solving for u should return the point R's uniroot picks (about 1.438 for v = 50); only the v branch should raise the 'f() values at end points not of opposite sign' error.

```js
try {
  const r = T.pwrF2Test({ u: null, v: 50, f2: 0, sigLevel: 0.05, power: 0.05 });
  return r.u;
} catch (e) {
  return "error: " + e.message;
}
```
Output:
```
"error: the degrees of freedom 'u' cannot be determined when 'f2' is 0: the power does not depend on it"
```
R:
```r
library(pwr)
print(pwr.f2.test(u = NULL, v = 50, f2 = 0, sig.level = 0.05, power = 0.05))
```
```
Multiple regression power calculation 

              u = 1.437999
              v = 50
             f2 = 0
      sig.level = 0.05
          power = 0.05
```
Verdict: Output throws error for f2=0 while R returns u=1.438; claim confirmed.

### H3
tamhaneT2Test's new rejectNullOptions for welch is placed after the layout is built and the 'at least two groups' check, so a null welch with degenerate data reports the data error and the null-option error is hidden (the same ordering bug reported for pairwisePropTest).

Expected: The null-option check should run before the layout/group checks, as it does in dunnTest, kwAllPairsDunnTest, manyOneUTest and the pairwise tests, so the user sees the null-option error.

```js
try {
  T.tamhaneT2Test([1, 2], ["a", "a"], { welch: null });
  return "no error";
} catch (e) {
  return e.message;
}
```
Output:
```
"there must be at least two groups"
```
Verdict: Output shows 'there must be at least two groups' instead of the null welch error, matching the claim.

Confirmed by the model: 5 of 6
