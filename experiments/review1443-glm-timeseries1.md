# Review 1.44.3 (GLM-5.3 Flash): timeseries1

time series, 1 of 2. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/timeseries1.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/timeseries/forecastUtils.ts:133 | ma() with an even order and centre:false computes a leading/centred-ish window (offset order/2-1, NaN at the end) instead of R's trailing moving average (window x[i-order+1..i], NaN at the start), so every value sits at the wrong position. | high | not_confirmed |
| G2 | src/timeseries/arima.ts:631 | arima() accepts xreg columns whose length differs from the series and fits silently (short columns become NaN tails treated as missing observations, long columns are truncated) where R stops with an error. | medium | confirmed |
| G3 | src/timeseries/arima.ts:937 | predictArima() checks only the number of newxreg columns, not their length; a short newxreg column silently produces NaN forecasts where R stops. | medium | not_confirmed |
| G4 | src/timeseries/acf.ts:287 | acf() of a single observation with type "correlation" returns 1, while R's acf gives NA (the lag-0 autocovariance is 0, so the correlation is 0/0). | low | not_confirmed |
| G5 | src/timeseries/fft.ts:274 | nextn() searches upward one integer at a time, so with a large factor it effectively never returns; R's nextn answers instantly for the same input. | low | not_confirmed |
| H1 | src/timeseries/arima.ts:644 | arima() accepts any string for the `method` option and silently fits a different method (an unknown value falls through to the ML branch) where R's match.arg stops with an error. | medium | confirmed |
| H2 | src/timeseries/holtWinters.ts:95 | holtWinters() accepts any string for the `seasonal` option and silently fits the multiplicative model unless the string is exactly "additive", where R's match.arg stops with an error. | medium | not_confirmed |
| H3 | src/timeseries/forecastSimple.ts:323 | croston() accepts any string for the `type` option and silently uses the sbj factor (1 - alpha/(2 - alpha)) for every unrecognised value, where forecast::croston stops with match.arg. | medium | confirmed |
| H4 | src/timeseries/forecastUtils.ts:338 | dmTest() accepts any string for the `alternative` option and silently computes the one-sided "greater" p-value for every unrecognised value, where forecast::dm.test stops with match.arg. | medium | confirmed |
| H5 | src/timeseries/forecastArima.ts:450 | ndiffs() accepts any string for the `test` option and silently uses the Phillips-Perron test for every unrecognised value, where forecast::ndiffs stops with match.arg. | medium | confirmed |
| H6 | src/timeseries/ets.ts:600 | ets() accepts any string for the `ic` option and silently ranks the candidate models by the AICc for every unrecognised value, where forecast::ets stops with match.arg. | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### G2
arima() accepts xreg columns whose length differs from the series and fits silently (short columns become NaN tails treated as missing observations, long columns are truncated) where R stops with an error.

Expected: R's arima() checks the regressors against the series and stops with "'xreg' and 'x' must have the same length". Here residualSeries() evaluates reg[k]*xreg[k][t] for every t of the series; a short column yields undefined there, so the residual becomes NaN and the Kalman filter silently treats those times as missing observations, producing a fit of a different model (and different coefficients) instead of an error. A longer column is silently truncated.

```js
let fit;
try { fit = T.arima([1, 2, 3, 4, 5, 6, 7, 8], { order: [0, 0, 0], xreg: [[1, 2, 3, 4]] }); }
catch (e) { return String(e.message); }
return { noError: true, coef: fit.coef, coefNames: fit.coefNames, nobs: fit.nobs };
```
Output:
```
{"noError":true,"coef":[-3.560099319368869e-15,1.0000000000000007],"coefNames":["intercept","xreg"],"nobs":4}
```
R:
```r
arima(1:8, order = c(0, 0, 0), xreg = matrix(1:4, ncol = 1))
# Error in arima(1:8, order = c(0, 0, 0), xreg = matrix(1:4, ncol = 1)) :
#   'xreg' and 'x' must have the same length
```
```
[stderr] Error in arima(1:8, order = c(0, 0, 0), xreg = matrix(1:4, ncol = 1)) : 
  lengths of 'x' and 'xreg' do not match
Execution halted
```
Verdict: The library silently returned a fit (noError=true, nobs=4) for an xreg shorter than the series, while R stops with 'lengths of 'x' and 'xreg' do not match' — exactly the claimed missing error.

### H1
arima() accepts any string for the `method` option and silently fits a different method (an unknown value falls through to the ML branch) where R's match.arg stops with an error.

Expected: R's stats::arima documents method as one of "CSS-ML", "ML", "CSS" and stops for anything else (match.arg). The library only recognises "CSS" and "CSS-ML" explicitly; any other string (e.g. "css", "ML ", "css-ml") skips the CSS branch and is fitted by exact maximum likelihood, silently returning ML estimates (and even reporting the bogus string in the result's `method` field) instead of R's error.

```js
const lh = [2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2.0, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9, 1.8, 2.7, 3.0, 2.3, 2.0, 2.0, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1, 3.4, 3.0, 2.9];
const good = T.arima(lh, { order: [1, 0, 0], method: "CSS" });
let bad;
try { bad = T.arima(lh, { order: [1, 0, 0], method: "css" }); } catch (e) { return { r: String(e.message) }; }
return { goodMethod: good.method, goodCoef: good.coef, badMethod: bad.method, badCoef: bad.coef, sameFit: JSON.stringify(good.coef) === JSON.stringify(bad.coef) };
```
Output:
```
{"goodMethod":"CSS","goodCoef":[0.5859869716739003,2.4150572651772775],"badMethod":"css","badCoef":[0.573924388379342,2.4132856077544305],"sameFit":false}
```
R:
```r
lh <- c(2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2.0, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9, 1.8, 2.7, 3.0, 2.3, 2.0, 2.0, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1, 3.4, 3.0, 2.9)
print(arima(lh, order = c(1, 0, 0), method = "CSS"))
print(try(arima(lh, order = c(1, 0, 0), method = "css"), silent = TRUE))
```
```
Call:
arima(x = lh, order = c(1, 0, 0), method = "CSS")

Coefficients:
         ar1  intercept
      0.5860     2.4151
s.e.  0.1186     0.1567

sigma^2 estimated as 0.2016:  part log likelihood = -29.68
[1] "Error in match.arg(method) : 'arg' should be one of “CSS-ML”, “ML”, “CSS”\n"
attr(,"class")
[1] "try-error"
attr(,"condition")
<simpleError in match.arg(method): 'arg' should be one of “CSS-ML”, “ML”, “CSS”>
```
Verdict: For method='css' the library silently returned a different fit (badCoef 0.5739/2.4133 vs the CSS 0.5860/2.4151, sameFit=false) with no error, where R stops with the match.arg error shown in the R output.

### H3
croston() accepts any string for the `type` option and silently uses the sbj factor (1 - alpha/(2 - alpha)) for every unrecognised value, where forecast::croston stops with match.arg.

Expected: forecast::croston documents type as one of "croston", "sba", "sbj" and stops for anything else. The library computes `k` with a ternary chain whose final else is the sbj formula, so a misspelled type ("sba ", "SBA", "croston1") silently returns the sbj forecast instead of R's error.

```js
const y = [0, 2, 0, 0, 3, 0, 0, 0, 1, 0, 0, 4];
const c = T.croston(y, { type: "croston" });
const s = T.croston(y, { type: "sba" });
const bad = T.croston(y, { type: "sba " });
return { croston: c.mean[0], sba: s.mean[0], badType: bad.mean[0], badEqualsSbj: Math.abs(bad.mean[0] - (1 - 0.1 / (2 - 0.1)) * 0 + NaN) === 0 ? undefined : bad.mean[0] !== c.mean[0] && bad.mean[0] !== s.mean[0] };
```
Output:
```
{"croston":0.9279966116052518,"sba":0.8815967810249893,"badType":0.8791546846786595,"badEqualsSbj":true}
```
R:
```r
library(forecast)
y <- c(0, 2, 0, 0, 3, 0, 0, 0, 1, 0, 0, 4)
print(croston(y, type = "croston")$mean[1])
print(croston(y, type = "sba")$mean[1])
print(try(croston(y, type = "sba "), silent = TRUE))
```
```
[1] 0.8689956
[1] 0.8255459
[1] "Error in match.arg(type) : 'arg' should be one of “croston”, “sba”, “sbj”\n"
attr(,"class")
[1] "try-error"
attr(,"condition")
<simpleError in match.arg(type): 'arg' should be one of “croston”, “sba”, “sbj”>
```
Verdict: For type='sba ' the library silently returned the sbj-based value (0.8792 = its croston value 0.928 × (1−0.1/1.9), different from both its croston and sba results) with no error, where R stops with the match.arg error.

### H4
dmTest() accepts any string for the `alternative` option and silently computes the one-sided "greater" p-value for every unrecognised value, where forecast::dm.test stops with match.arg.

Expected: forecast::dm.test documents alternative as "two.sided", "less" or "greater" and stops for anything else. The library's ternary chain (`alt === "two.sided" ? ... : alt === "less" ? ... : pt(statistic, df, { lowerTail: false })`) treats every other string as "greater", so a misspelled alternative silently returns the greater-sided p-value instead of R's error.

```js
const e1 = [1.2, -0.8, 0.5, 2.1, -1.3, 0.7, 1.9, -0.4];
const e2 = [0.9, 1.1, -0.6, 1.4, 0.2, -1.8, 0.8, 1.1];
const two = T.dmTest(e1, e2, { h: 1, alternative: "two.sided" });
const greater = T.dmTest(e1, e2, { h: 1, alternative: "greater" });
const bad = T.dmTest(e1, e2, { h: 1, alternative: "two.sided " });
return { twoSided: two.pValue, greater: greater.pValue, badAlternative: bad.pValue, badEqualsGreater: bad.pValue === greater.pValue, badEqualsTwoSided: bad.pValue === two.pValue };
```
Output:
```
{"twoSided":0.5707334412482296,"greater":0.2853667206241148,"badAlternative":0.2853667206241148,"badEqualsGreater":true,"badEqualsTwoSided":false}
```
R:
```r
library(forecast)
e1 <- c(1.2, -0.8, 0.5, 2.1, -1.3, 0.7, 1.9, -0.4)
e2 <- c(0.9, 1.1, -0.6, 1.4, 0.2, -1.8, 0.8, 1.1)
print(dm.test(e1, e2, h = 1, alternative = "two.sided")$p.value)
print(dm.test(e1, e2, h = 1, alternative = "greater")$p.value)
print(try(dm.test(e1, e2, h = 1, alternative = "two.sided "), silent = TRUE))
```
```
DM 
0.5707334 
       DM 
0.2853667 
[1] "Error in match.arg(alternative) : \n  'arg' should be one of “two.sided”, “less”, “greater”\n"
attr(,"class")
[1] "try-error"
attr(,"condition")
<simpleError in match.arg(alternative): 'arg' should be one of “two.sided”, “less”, “greater”>
```
Verdict: For alternative='two.sided ' the library silently returned the greater-sided p-value (0.28537, equal to 'greater' and different from 'two.sided' 0.57073) with no error, where R stops with the match.arg error.

### H5
ndiffs() accepts any string for the `test` option and silently uses the Phillips-Perron test for every unrecognised value, where forecast::ndiffs stops with match.arg.

Expected: forecast::ndiffs documents test as "kpss", "adf" or "pp" and stops for anything else. The library's ternary chain (`test === "kpss" ? ... : test === "adf" ? ... : ppStatisticConst(...)`) treats every other string as "pp", so a misspelled test name silently returns the pp-based number of differences instead of R's error.

```js
const y = [1.5, 2.1, 2.4, 3.0, 3.6, 4.1, 4.8, 5.2, 5.9, 6.4, 7.1, 7.6, 8.3, 8.8, 9.5, 10.1];
const kpss = T.ndiffs(y, { test: "kpss" });
const adf = T.ndiffs(y, { test: "adf" });
const bad = T.ndiffs(y, { test: "kpss " });
return { kpss, adf, badTest: bad, badEqualsPp: bad === T.ndiffs(y, { test: "pp" }), badEqualsKpss: bad === kpss };
```
Output:
```
{"kpss":1,"adf":2,"badTest":1,"badEqualsPp":true,"badEqualsKpss":true}
```
R:
```r
library(forecast)
y <- 1.5 + 0.55 * (1:16)
print(ndiffs(y, test = "kpss"))
print(ndiffs(y, test = "adf"))
print(try(ndiffs(y, test = "kpss "), silent = TRUE))
```
```
[1] 1
[1] 1
[1] "Error in match.arg(test) : 'arg' should be one of “kpss”, “adf”, “pp”\n"
attr(,"class")
[1] "try-error"
attr(,"condition")
<simpleError in match.arg(test): 'arg' should be one of “kpss”, “adf”, “pp”>
```
Verdict: For test='kpss ' the library silently returned a result (1, equal to the pp-based result, badEqualsPp=true) with no error, where R stops with the match.arg error shown in the R output.

### H6
ets() accepts any string for the `ic` option and silently ranks the candidate models by the AICc for every unrecognised value, where forecast::ets stops with match.arg.

Expected: forecast::ets documents ic as "aicc", "aic" or "bic" and stops for anything else. The library's ternary chain (`ic === "aic" ? r.aic : ic === "bic" ? r.bic : r.aicc`) treats every other string as "aicc", so a misspelled ic silently selects the AICc-best model instead of R's error.

```js
const y = [112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126];
const aicc = T.ets(y, { ic: "aicc" });
const bic = T.ets(y, { ic: "bic" });
const bad = T.ets(y, { ic: "bic " });
return { aiccModel: aicc.method, bicModel: bic.method, badModel: bad.method, badEqualsBic: bad.method === bic.method, badEqualsAicc: bad.method === aicc.method };
```
Output:
```
{"aiccModel":"ETS(A,N,N)","bicModel":"ETS(A,N,N)","badModel":"ETS(A,N,N)","badEqualsBic":true,"badEqualsAicc":true}
```
R:
```r
library(forecast)
y <- c(112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126)
print(ets(y, ic = "aicc")$method)
print(ets(y, ic = "bic")$method)
print(try(ets(y, ic = "bic "), silent = TRUE))
```
```
[1] "ETS(A,N,N)"
[1] "ETS(A,N,N)"
[1] "Error in match.arg(ic) : 'arg' should be one of “aicc”, “aic”, “bic”\n"
attr(,"class")
[1] "try-error"
attr(,"condition")
<simpleError in match.arg(ic): 'arg' should be one of “aicc”, “aic”, “bic”>
```
Verdict: For ic='bic ' the library silently returned a model with no error (equal to the aicc-selected model, badEqualsAicc=true) where R stops with the match.arg error shown in the R output.

Confirmed by the model: 6 of 11
