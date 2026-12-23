- src/models/survival.ts (C2): SurvdiffResult needs `rho: number` (the rho of the call), set by survdiff; report() then
  says "G-rho test (rho = 1)" instead of "Log-rank test" (format side done, tests with a literal object).
- docs/guide/12-printing-results.md section 13: "the coefficients of `lm` and `glm`" -> "of `lm` and of `glmSummary`"
  (report(glm fit) is a TypeError: the fit has no standard errors).
- src/models/polr.ts polrPredictRows (~line 926): model.factorLevels is keyed by the term ("factor(dose)"), so newdata
  with the column "dose" fails "object 'factor(dose)' not found" (predict(polr) and ordinalProbData). Look the column up
  by the variable inside factor()/ordered().
- src/meta/rmaGlmm.ts: the result should carry `slab` (the labels of the tables kept, default the input numbers), so that
  forestPlotData can label studies after drop00 (plot/meta.ts forestMetafor: set ids for rma.glmm then).
- src/internal/dataUsage.ts ~424 / src/meta/metagen.ts: seTE = 0 is reported "missing" instead of "invalidValue".
- src/timeseries/forecastArima.ts: forecast(arima, { level: [0.95] }) gives 0.95 % intervals without a message.
