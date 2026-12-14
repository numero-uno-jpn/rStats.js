# Review 1.44.3 (GLM-5.3 Flash): timeseries2a

time series, 2 of 2, split for 1.44.4 (a: structTS, tseries). Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/timeseries2a-deep.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/timeseries/structTS.ts:306 | tsdiag computes the Ljung-Box p-values with fitdf 0 for both input forms, but for an Arima fit R's tsdiag.Arima uses fitdf = sum of the fitted AR and MA orders (object$arma[1:2]), so the returned pValues are silently too large for any ARIMA fit with p+q > 0 (the 'as R' note at line 271/282 only holds for the StructTS branch, for which base R has no tsdiag method). | high | confirmed |
| H1 | src/timeseries/structTS.ts:156 | structTS's default model type is frequency-dependent ("BSM" when frequency > 1, else "trend"), but R's StructTS defaults to type = "level" regardless of the frequency (its signature is StructTS(x, type = c("level", "trend", "BSM"), freq = frequency(x)), so match.arg picks "level"), so a call without `type` silently fits a different model with different variances, log-likelihood, residuals and fitted states. | high | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
tsdiag computes the Ljung-Box p-values with fitdf 0 for both input forms, but for an Arima fit R's tsdiag.Arima uses fitdf = sum of the fitted AR and MA orders (object$arma[1:2]), so the returned pValues are silently too large for any ARIMA fit with p+q > 0 (the 'as R' note at line 271/282 only holds for the StructTS branch, for which base R has no tsdiag method).

Expected: For an ArimaResult, tsdiag should pass fitdf = p + q of the fitted model to the Ljung-Box test (as R's tsdiag.Arima does); fitdf 0 is only right for a StructTS fit, which has no ARMA terms.

```js
// an ArimaResult-shaped fit (ARMA terms were fitted, so R's tsdiag uses fitdf = p + q, here 1)
const vals = [0.9, -0.7, 1.2, -0.3, 0.8, -1.1, 0.4, 0.6, -0.9, 1.1, -0.5, 0.2, 0.7, -1.0, 0.3, 0.9, -0.6, 1.3, -0.4, 0.5];
const fit = { residuals: vals, sigma2: 1, warnings: [] }; // ArimaResult shape (no model0 -> Arima branch)
const d = T.tsdiag(fit, { gofLag: 4 });
return {
  tsdiagPValues: d.pValues,
  boxTestFitdf0: T.boxTest(vals, { lag: 4, type: "Ljung-Box", fitdf: 0 }).pValue,
  boxTestFitdf1: T.boxTest(vals, { lag: 4, type: "Ljung-Box", fitdf: 1 }).pValue
};
// tsdiag.pValues[3] equals the fitdf-0 value; R's tsdiag on an ARIMA(1,0,0) fit gives the fitdf-1 value.
```
Output:
```
{"tsdiagPValues":[0.0006692559485162383,0.0012004216297799388,0.003270887607314312,0.0024927257943401456],"boxTestFitdf0":0.0024927257943401456,"boxTestFitdf1":0.0009253163720639762}
```
R:
```r
set.seed(1)
y <- arima.sim(list(ar = 0.7), 60)
fit <- arima(y, order = c(1, 0, 0))
# what R's tsdiag.Arima feeds to Box.test for its Ljung-Box panel:
print(sum(fit$arma[1:2]))
print(Box.test(resid(fit), lag = 10, type = "Ljung-Box", fitdf = sum(fit$arma[1:2]))$p.value)
# what fitdf = 0 (this library's choice) would give instead:
print(Box.test(resid(fit), lag = 10, type = "Ljung-Box", fitdf = 0)$p.value)
```
```
[1] 1
[1] 0.6094048
[1] 0.7000785
```
Verdict: The output shows tsdiag's last p-value (0.0024927257943401456) exactly equals the Box.test value with fitdf 0, while fitdf 1 gives a different value (0.0009253...), and R's tsdiag.Arima uses fitdf = 1 for this ARIMA(1,0,0) fit, so the library's p-values are wrong for ARIMA fits with AR/MA terms.

Confirmed by the model: 1 of 2
