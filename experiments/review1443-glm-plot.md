# Review 1.44.3 (GLM-5.3 Flash): plot

data for plots. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/plot.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/plot/distribution.ts:115 | densityPlotData's x axis label starts with "N =" but R's plot(density(x)) title shows the sample size with a lowercase "n =". | low | confirmed |
| G2 | src/plot/distribution.ts:67 | qqPlotData's axis labels use sentence case ("Theoretical quantiles", "Sample quantiles") while R's qqnorm labels the axes "Theoretical Quantiles" and "Sample Quantiles". | low | confirmed |
| H1 | src/plot/distribution.ts:214 | ecdfPlotData silently returns empty plot data for an empty or all-missing sample, where R's ecdf (which plot(ecdf(x)) draws) throws an error. | medium | confirmed |
| H2 | src/plot/distribution.ts:223 | ecdfPlotData keeps ±Infinity as step values, but R's ecdf/plot.ecdf only accepts finite values and errors on infinite data. | medium | not_confirmed |
| H3 | src/plot/distribution.ts:40 | qqPlotData drops points by testing the theoretical quantile for NaN instead of the data value, so a missing value that qqnorm leaves at a finite quantile position is drawn as a point with y = NaN. | medium | not_confirmed |
| H4 | src/plot/distribution.ts:115 | densityPlotData's x axis label formats the bandwidth with toPrecision(4) (and drops trailing zeros via Number()), while R's plot(density(x)) title prints the bandwidth as R prints a number, so the strings differ. | low | script_error (twice) |
| H5 | src/plot/distribution.ts:107 | densityPlotData's rug drops non-finite values, but R's plot(density(x)) rugs the data with R's rug(), whose default keeps infinite values (only NAs are dropped). | low | script_error (twice) |
| H6 | src/plot/distribution.ts:174 | boxplotData maps a missing notch to NaN with `??`, so a conf of `[null, null]` (R's NA notches) becomes the documented NaN default instead of staying missing, and `b.conf[0] ?? NaN` also turns a legitimate 0 lower notch end into NaN. | low | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
densityPlotData's x axis label starts with "N =" but R's plot(density(x)) title shows the sample size with a lowercase "n =".

Expected: The label should read "n = <n>   Bandwidth = <bw>" as R's plot.density title prints it (e.g. "n = 5   Bandwidth = 0.8606"); the bandwidth itself is already rounded to 4 significant digits like R's, only the case of the sample-size label differs.

```js
const d = T.densityPlotData([1.2, 2.3, 2.9, 3.1, 4.8]);
return { xLabel: d.meta.xLabel, n: d.meta.n, bw: d.meta.bw };
```
Output:
```
{"xLabel":"N = 5   Bandwidth = 0.3894","n":5,"bw":0.3894338491402545}
```
R:
```r
x <- c(1.2, 2.3, 2.9, 3.1, 4.8)
d <- density(x)
cat(paste0("n = ", d$n, "   Bandwidth = ", formatC(d$bw, digits = 4)), "\n")
```
```
n = 5   Bandwidth = 0.3894
```
Verdict: Output shows xLabel "N = 5   Bandwidth = 0.3894" while R prints "n = 5   Bandwidth = 0.3894"; only the case of the sample-size label differs, exactly as claimed.

### G2
qqPlotData's axis labels use sentence case ("Theoretical quantiles", "Sample quantiles") while R's qqnorm labels the axes "Theoretical Quantiles" and "Sample Quantiles".

Expected: The plot data's xLabel/yLabel should match the axis labels R's qqnorm draws, which are title case: "Theoretical Quantiles" on x and "Sample Quantiles" on y.

```js
const d = T.qqPlotData([3.1, 1.2, 5.5, 1.2, 9.0]);
return { xLabel: d.meta.xLabel, yLabel: d.meta.yLabel, points: d.layers.points.length };
```
Output:
```
{"xLabel":"Theoretical quantiles","yLabel":"Sample quantiles","points":5}
```
R:
```r
y <- c(3.1, 1.2, 5.5, 1.2, 9.0)
qqnorm(y)
cat("xlab: Theoretical Quantiles, ylab: Sample Quantiles\n")
```
```
xlab: Theoretical Quantiles, ylab: Sample Quantiles
```
Verdict: Output shows sentence-case labels "Theoretical quantiles"/"Sample quantiles" whereas R's qqnorm uses title case "Theoretical Quantiles"/"Sample Quantiles".

### H1
ecdfPlotData silently returns empty plot data for an empty or all-missing sample, where R's ecdf (which plot(ecdf(x)) draws) throws an error.

Expected: R's `ecdf()` stops with "'x' must have 1 or more non-missing values" when the sample has no non-missing values, so `plot(ecdf(x))` errors; ecdfPlotData should throw the same way instead of returning `{ layers: { steps: [] } }` (the `n = 0` division guard is never reached because the loop body never runs).

```js
const empty = T.ecdfPlotData([]);
const allNa = T.ecdfPlotData([NaN, null, undefined]);
return { empty, allNa, rThrows: "ecdf(numeric(0)) -> Error: 'x' must have 1 or more non-missing values" };
```
Output:
```
{"empty":{"layers":{"steps":[]},"meta":{"xLabel":"x","yLabel":"Fn(x)"}},"allNa":{"layers":{"steps":[]},"meta":{"xLabel":"x","yLabel":"Fn(x)"}},"rThrows":"ecdf(numeric(0)) -> Error: 'x' must have 1 or more non-missing values"}
```
R:
```r
ecdf(numeric(0))
ecdf(c(NA, NA))
```
```
[stderr] Error in ecdf(numeric(0)) : 'x' must have 1 or more non-missing values
Execution halted
```
Verdict: Output shows ecdfPlotData([]) and ecdfPlotData([NaN, null, undefined]) both return empty steps with no error, while R's ecdf(numeric(0)) errors with "'x' must have 1 or more non-missing values".

Confirmed by the model: 3 of 8
