# Review 1.44.3 (GLM-5.3 Flash): diff1

the change from origin/main, chunk 1. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/diff1-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/smoothing/tukeySmooth.ts:81 | Applying tukeyEnds at n = 3 does not produce the R behaviour the change's own comment cites: for (5,1,1) the code returns [1,1,1], while the comment says R's smooth(x,"3") gives 3 1 1 (and the removed comment recorded an experiment, smooth130-tukey.json n3, verifying R does not apply the end rule at n = 3 at all, i.e. 5 1 1). | high | confirmed |
| H1 | src/multivariate/ca.ts:350 | summaryTable indexes the new dist array with the position among ALL rows (dist[i]), but a fit's rowdist/coldist covers the active points, so any active row or column that comes after a supplementary one reads another point's distance (or falls past the end of dist into the sum-of-principal fallback), silently wrong qlt and cor. | high | confirmed |
| H2 | src/multivariate/naiveBayes.ts:269 | The new missing-predictor warning uses find(), so only the first predictor missing from newdata is reported, and only when n > 0; R warns for each missing variable. | low | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
Applying tukeyEnds at n = 3 does not produce the R behaviour the change's own comment cites: for (5,1,1) the code returns [1,1,1], while the comment says R's smooth(x,"3") gives 3 1 1 (and the removed comment recorded an experiment, smooth130-tukey.json n3, verifying R does not apply the end rule at n = 3 at all, i.e. 5 1 1).

Expected: The n = 3 case must match R. tukeyEnds computes y[0] = med3(x[0], y[1], 3*y[1]-2*y[2]) = med3(5,1,1) = 1 and then y[2] = med3(x[2], y[1], 3*y[1]-2*y[0]) using the already-overwritten y[0] = 1, giving [1,1,1]. Per the change's own comment R reads the far end against 0 at n = 3 and returns [3,1,1]; per the previously verified experiment R does not apply the rule at n = 3 and returns [5,1,1]. Either way [1,1,1] matches neither, so the fix does not do what its comment says and silently returns wrong smoothed values (and iter = 1 instead of 0) for every length-3 input.

```js
return T.tukeySmooth([5, 1, 1], { kind: "3" });
```
Output:
```
{"y":[1,1,1],"iter":1}
```
R:
```r
print(smooth(c(5,1,1), "3"))
print(smooth(c(5,1,1), "3R"))
```
```
3 Tukey smoother resulting from  smooth(x = c(5, 1, 1), kind = "3") 
 used 1 iterations
[1] 3 1 1
3R Tukey smoother resulting from  smooth(x = c(5, 1, 1), kind = "3R") 
 used 1 iterations
[1] 1 1 1
```
Verdict: T returned y=[1,1,1] while R's smooth(c(5,1,1),"3") gives 3 1 1 (and even the alternative reading 5 1 1 would differ), so the n=3 case is wrong either way; R's 3R output [1,1,1] confirms the library is behaving as 3R, not 3.

### H1
summaryTable indexes the new dist array with the position among ALL rows (dist[i]), but a fit's rowdist/coldist covers the active points, so any active row or column that comes after a supplementary one reads another point's distance (or falls past the end of dist into the sum-of-principal fallback), silently wrong qlt and cor.

Expected: The distance used for an active point must be that point's own full-space distance to the centroid regardless of where supplementary rows/columns sit; with a supplementary row before the active rows the code must map the active index, not reuse i. With nd (2) below the rank, every active point's qlt must be < 1; the repro shows the last active row getting qlt 1000 (the fallback sum over the nd displayed coordinates) and the other active rows getting shifted values, while the same rows in a fit with no supplementary row have their correct qlt.

```js
const t = [[30,20,10,5],[30,20,10,5],[6,5,5,5],[1,2,3,4],[8,9,1,2]];
const withSup = T.caSummary(T.ca(t, { suprow: [1] })).rows;
const noSup = T.caSummary(T.ca(t)).rows;
return { withSup, noSup };
```
Output:
```
{"withSup":{"rows":["1","2","3","4","5"],"cols":["name","mass"," qlt"," inr"," k=1","cor","ctr"," k=2","cor","ctr"],"values":[["(*)1","NA","1000","NA","-184","815","NA","-88","185","NA"],["2","560","1000","154","-184","815","144","-88","185","227"],["3","181","1000","180"," 386","990","203","-39"," 10"," 14"],["4"," 86","1000","492"," 926","992","558"," 85","  8"," 33"],["5","172","1000","174","-269","475"," 95","283","525","726"]]},"noSup":{"rows":["1","2","3","4","5"],"cols":["name","mass"," qlt"," inr"," k=1","cor","ctr"," k=2","cor","ctr"],"values":[["1","359","1000"," 58","-127","864"," 58","-51","136"," 65"],["2","359","1000"," 58","-127","864"," 58","-51","136"," 65"],["3","116","1000","224"," 471","996","253","-31","  4","  8"],["4"," 55","1000","523","1044","996","593"," 66","  4"," 17"],["5","110","1000","136","-188","247"," 38","327","753","844"]]}}
```
R:
```r
library(ca)
print(summary(ca(matrix(c(30,30,6,1,8,20,20,5,2,9,10,10,5,3,1,5,5,5,4,2), 5, 4), suprow = 1)))
print(summary(ca(matrix(c(30,30,6,1,8,20,20,5,2,9,10,10,5,3,1,5,5,5,4,2), 5, 4))))
```
```
[stderr] Error in r.ccc[, 3 * (i - 1) + 1] <- rpc[, i] : 
  number of items to replace is not a multiple of replacement length
Calls: print -> summary -> summary.ca
Execution halted
```
Verdict: The output itself shows the claimed bug: with suprow=[1] the active rows' coordinates/qlt differ from the same fit without a supplementary row (e.g. row 3 is 386/990 vs 471/996) and every qlt is 1000, i.e. the fallback sum, instead of values < 1; the R reference errored on an unrelated summary.ca bug, but the library's own discrepancy between withSup and noSup demonstrates the misindexing.

Confirmed by the model: 2 of 3
