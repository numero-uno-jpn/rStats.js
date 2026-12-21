# GLM fixes 1.44.3: timeseries2

Findings: timeseries1 H3, timeseries1 H4, timeseries1 H5, timeseries1 H6. Files: src/timeseries/forecastSimple.ts, src/timeseries/forecastUtils.ts, src/timeseries/forecastArima.ts, src/timeseries/ets.ts. Related tests: 12.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 4 failed, 0 passed (each new test should fail there).

Notes: H3: croston validates type against croston/sba/sbj with R's match.arg message. H4: dmTest validates alternative against two.sided/less/greater. H5: ndiffs validates test against kpss/adf/pp. H6: ets validates ic against aicc/aic/bic. Each check runs before any computation, so an unknown string throws instead of silently falling through to the last branch of the ternary chain.

```
src/timeseries/ets.ts            | 2 ++
 src/timeseries/forecastArima.ts  | 2 ++
 src/timeseries/forecastSimple.ts | 2 ++
 src/timeseries/forecastUtils.ts  | 2 ++
 4 files changed, 8 insertions(+)
```
