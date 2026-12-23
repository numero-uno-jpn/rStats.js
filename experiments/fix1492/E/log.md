# Block E (io, format, plot), in order of time

## format
- F1 stage2 / F1 second reading (offset): not a fault in 1.49.1 (the layout already added the offset; the new test passed
  against the unfixed source). The layout is now built from emmSummary anyway.
- emmGrid layout (non-estimable rows, type "response", warnings, messages): fixed, from emmSummary({infer:false}).
- labels: a property p that is a count or a proportion: fixed, general rule in sense.ts (a p-value stands beside a test
  statistic, an estimate or an interval and has no p-value of another name).
- vectors tabled together: fixed, general rule in generic.ts (a property whose entries are indexed by something its
  meaning fixes is never a column). Checked by a sweep over the values of all doc examples (exampleValues) before the fix.
- report: Wilcoxon interval, Fisher, level digits: fixed. survdiff rho: report side done, needs the field (for others).
- meta k = 2 heterogeneity, arima fixed, robust coxph, knha headings, aovSummary strata, pA covariate, level rounded by
  digits: fixed.
- report(glm fit) TypeError: not a code fault (glmSummary is the way; guide 13's wording: for others).
- S1 (report's SE on the log scale unmarked), S2 ("-0.00", "p = 1.000", tiny scales): open, a matter of style that no
  format description or R output settles.
- Against the unfixed src/format: 14 of the 15 tests of test/fix1492-format-results.test.ts failed (the offset test passed).
  The aovSummary test failed before its layout was wired in.

## io
- The 20 tests of test/fix1492-io-files.test.ts all failed against the unfixed source (run before the fix; the sas7bdat
  one first failed only because its patch looked for the wrong bytes: after that correction it was not re-run unfixed;
  the fault was reproduced by the reviewer and is the toLowerCase folding of the names read as windows-1252).
- XPT second member (v5, v8), POR range + discrete value, leading blanks (sav, por), xlsx rows without r, _xHHHH_,
  duplicate colNames, CP932 declared, non-ASCII multiple-response variables, sas7bdat auto names, labels/missing of date
  columns, long-string label order, 1000 ms carry, "__proto__" columns: all fixed.
- IO9 (variable set names without "$"): confirmed by the PSPP developers guide, "Variable Sets Record" (the format
  description: `setname= member1 member2 ...`, no prefix required); fixed.
- IO11 (colNames per unskipped column): confirmed by readxl's help page (readxl-help.txt); fixed.
- Code pages 437 and 850 mapped to "ibm437"/"ibm850", which TextDecoder lacks: open (still a clear TypeError).

## plot
- The 14 tests of test/fix1492-plot-data.test.ts all failed against the unfixed source.
- survfitCoxph in survPlotData/survTableData, emmeans arrows on response grids (grid type and bias adjustment), emmipData
  grid type, ordinalProbData with factor(x) (clm), forest labels after dropped studies (rma.mh, rma.peto, rma.mv),
  rma.mh weights with add[1], funnel of a meta-regression, np chart centre of new groups, predictionBandData with a data
  frame, biplot of a truncated prcomp, boxplot of an array of arrays: fixed.
- ordinalProbData with polr and factor(x): open, the fault is polrPredict's (for others).
- forest labels of rmaGlmm after a dropped study: open, the result does not say which rows were kept (for others).
- ksTest(x, "pnorm"): fixed elsewhere. metagen dataUsage reason, forecast level: for others.
- ordinalProbData ignores an unknown key of `at`; netgraphData/forecastPlotData do not check lengths (swept patterns,
  no finding): open.
- predictionBandData with a data frame: handled at run time, the declared type (and spec) unchanged.
- At the end: typecheck and spec:validate pass; 85 test files that import the plot, format or io sources pass (4773 tests,
  2 skipped).
