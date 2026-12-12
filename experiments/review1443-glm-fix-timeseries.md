# GLM fixes 1.44.3: timeseries

Findings: timeseries1 G2, timeseries1 H1, timeseries1 H3, timeseries1 H4, timeseries1 H5, timeseries1 H6. Files: src/timeseries/arima.ts, src/timeseries/forecastSimple.ts, src/timeseries/forecastUtils.ts, src/timeseries/forecastArima.ts, src/timeseries/ets.ts. Related tests: 27.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 2 failed, 0 passed (each new test should fail there).

Notes: G2: arima() now stops with R's "lengths of 'x' and 'xreg' do not match" when an xreg column's length differs from the series (short columns no longer become NaN tails treated as missing observations, long ones are no longer truncated); H1: arima() now stops with R's match.arg message for any method other than "CSS-ML", "ML" or "CSS" instead of silently falling through to the ML branch.

```
src/timeseries/arima.ts | 6 ++++++
 1 file changed, 6 insertions(+)
```
