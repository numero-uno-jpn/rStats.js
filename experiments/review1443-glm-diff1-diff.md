# Review 1.44.3 (GLM-5.3 Flash): diff1

the change from origin/main, chunk 1. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/diff1-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/htest/aov.ts:107 | The new T1 branch in aovGroups routes EVERY call with g !== undefined through the single-sample formula path, so the previously supported form aov(array-of-samples, groupLabels) now feeds the raw nested arrays in as the y column and breaks. | medium | confirmed |
| G2 | src/descriptive/quantile.ts:216 | The H4 null handling in mad was applied only to constant and center; a null low (or high) in the same call still silently takes the default false via ??, where R errors because if(low) sees NA. | medium | not_confirmed |
| H1 | src/htest/aov.ts:107 | The new T2 naFail check for aov formulas with Error() strata compares fit.rows.length (rows left after omission) against dataRowCount over only the treatment/response variables, so a row whose missing value is in the response (or any counted model variable) is excluded from both counts and the na.action="fail" error never fires — the fix does not stop as R's na.fail does for that input form. | medium | script_error (twice) |

## Confirmed by the model (to be checked before fixing)

### G1
The new T1 branch in aovGroups routes EVERY call with g !== undefined through the single-sample formula path, so the previously supported form aov(array-of-samples, groupLabels) now feeds the raw nested arrays in as the y column and breaks.

Expected: Only the one-sample-with-labels case should take the new 'y ~ g with a factor column' path; multiple samples with labels must still go through labelledGroups (which indexes labels by sample), giving the ordinary two-group ANOVA with per-row residuals.

```js
() => { const r = T.aov([[1,2,3],[4,5,6]], ["a","b"]); return r.residuals; }
```
Output:
```
undefined
```
R:
```r
d <- data.frame(y = c(1,2,3,4,5,6), g = factor(rep(c("a","b"), each = 3))); print(residuals(aov(y ~ g, d)))
```
```
1             2             3             4             5 
-1.000000e+00 -1.498801e-15  1.000000e+00 -1.000000e+00 -1.110223e-16 
            6 
 1.000000e+00
```
Verdict: T.aov([[1,2,3],[4,5,6]], ["a","b"]).residuals returned undefined, while R's residuals(aov(y ~ g, d)) gives the per-row residuals -1,0,1,-1,0,1, showing the labelled multi-sample form is broken as claimed.

Confirmed by the model: 1 of 3
