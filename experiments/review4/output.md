# Part "output": format, report, plot data, data files (1.49.2 against 1.49.1)

| id | file:line | finding | status | severity | since |
|---|---|---|---|---|---|
| OUT-1 | src/meta/metaextra.ts:668-675 (shown by src/format/families.ts trimfill, locale trimfillNote) | trimfill names the wrong side: `side` and "studies added on the right" when they were added on the LEFT; `side: "left"` fills the right | confirmed | high (the sentence and the option; the default estimate is not affected) | older |
| OUT-2 | src/format/report.ts:154 (oneSided), 146-151 (Fisher) | report(): "one-sided" missing for one-sided binomTest, corTest (Pearson), propTest, varTest, poissonTest, mantelhaenTest (closed intervals), fisherTest with confInt false, ksTest | confirmed | medium | incomplete |
| OUT-3 | src/io/spss-sav.ts:1074-1082, src/io/encoding.ts ALIASES | readSav: "CP932" declared by the file is now read; "CP936", "CP949", "CP950" (Chinese, Korean) still stop | confirmed | medium | incomplete |
| OUT-4 | src/format/generic.ts:239 (NAMED_BY_USER) | format(clmConvergence(...)): the columns are taken for names of the user: "stdErr" for "standard error", none translated | confirmed | low | new |
| OUT-5 | src/plot/models.ts:290 (predictionBandData) | x is the column named like a function of the formula: `y ~ log(age)` with a column `log` in newdata | confirmed | low | incomplete (1.49.1: empty band) |
| OUT-6 | src/format/warningCatalog.ts | warnings new in 1.49.2 without a catalogue entry stay English in every language | confirmed | low | new |
| OUT-7 | src/io/haven.ts:671 (readSav) | doc and new-departures say a code 2/3 ("ASCII") file read otherwise gives a warning; read as UTF-8 it gives none | confirmed | low | new |

All scripts: this folder, `fnm exec --using=v24.19.0 -- node <x>.mjs`.

## OUT-1 (q5.mjs, q4.mjs)
TE = .10 .15 .20 .12 .45 .60 .80 1.0, seTE = .05 .06 .08 .07 .2 .25 .35 .4: the small studies have the large effects, so the gap is on the left.
`trimfill(metagen(te, se))`: side "right", k0 3, filled TE -0.320, -0.520, -0.720; common effect 0.1564 -> 0.1398; format: "Trim-and-fill: 3 studies added on the right."
Right: left. The filled estimates are all below every observed one (minimum 0.10) and lower the pooled estimate. The type says `side`: "The side on which studies were filled"; the option: "Side of the funnel plot to fill".
`{ side: "left" }`: k0 0, nothing filled; `{ side: "right" }`: 3 studies filled at -0.32 ... -0.72, that is on the left.
q4.mjs: 300 random data sets, both versions: in 482 of 482 results with k0 > 0 the mean of the filled studies lies on the side opposite to `side`.
Cause: the code comments "work on the side to trim as the right side": `side` is the side trimmed, its meaning everywhere else is the side filled. Repair: exchange the names at the borders (the default numbers stay); a call with `side` given then changes.

## OUT-2 (a1.mjs, a2.mjs, r1.mjs, z.mjs)
The new comment: "a one-sided interval, open at one end, shows the side; without an interval it is said". Intervals of a probability, a correlation, a ratio of variances or a rate are closed at the bound, so neither happens:
- `report(binomTest(7, 10, { alternative: "greater" }))` -> "number of successes = 7.00, p = .172, 95% CI [0.39, 1.00]." The two-sided p is .344; a reader takes .172 for it.
- `report(corTest(x, y, { alternative: "greater" }))` -> "r(6) = .88, p = .002, 95% CI [.55, 1.00]."; the same call with method "kendall" now says "one-sided".
- `report(fisherTest([[8, 2], [3, 9]], { alternative: "greater", confInt: false }))` -> "OR = 10.40, p = .015." (no interval, not said: the Fisher branch returns before `oneSided`).
- `report(ksTest(x, y, { alternative: "less" }))` -> "D^- = 0.25, p = .622." (its `alternative` is a sentence, not "less").
Right by the authors' own rule: "one-sided" in each.

## OUT-3 (d3.mjs, z.mjs)
A .sav whose encoding record (subtype 20) is "CP949": "SPSS SAV: unsupported character encoding CP949." The same for CP936 and CP950, even if all its strings are ASCII. CP932 is read since 1.49.2 through encodingLabel's aliases. The reader has the decoders (codes 936, 949, 950 give gbk, euc-kr, big5 in encodingForCode). `encoding: "gbk"` given by the user reads the file.
Not known: how often such files name their code page this way.

## OUT-4 (q1.mjs)
`format(clmConvergence(clm("o~x+f", d)))`: columns "estimate stdErr gradient error"; 1.49.1 "estimate, standard error, gradient, error", and in Japanese 推定値, 標準誤差, 勾配, 誤差, now the four English keys. `coefficients` is here { estimate, stdErr, gradient, error }, properties of the result and not names of coefficients. The numbers are right.

## OUT-5 (p1.mjs, z.mjs)
lm("y ~ log(age)"), newdata { log: [1, 2], age: [30, 40] }: band x = 1, 2; right 30, 40 (the only variable of the formula is age). The names are taken by a pattern from the term labels, and function names (log, poly, I, scale, factor) are not left out.

## OUT-6 (w1.mjs, w3.mjs)
translateWarning gives the English text for: free1way "cannot compute Monte Carlo (exact) permutation distribution in free1way: the residuals are not exchangeable for 'mu' other than 0: ..."; "2 columns of the model matrix have the name 'hb' ..." (polr, clm); "'partialAuc' is ignored with one curve: ..." (powerRocTest). By reading only, also clmm "...: the standard errors cannot be relied on (convergence code 1; ...)".

## OUT-7 (d2.mjs)
.sav with character code 2 or 3, strings in UTF-8 ("男性", "é"): read right as utf-8, `warnings` is []. ReadSavOptions.encoding and new-departures.md line 283 promise a warning. Shift_JIS does give one.

## Tested without a fault
- format: tost level (90, and 95 for confLevel .975), formatLevel from .05 to 1 - 1e-13, p at 0, 5e-324, .00009999, .0001, .99999, 1, NaN; coxph with robust se, clogit, array coxph, crr tables; multinom and its summary; survfitCoxph medians against the curves by brute force (1 to 3 rows of newdata, with and without strata); arima with a fixed coefficient; aov strata; rma t/knha/z/FE; rma.mv and robust t; metagen/metainc/metacor/metarate/metacont, k = 2, netmeta, metainf, metacum, metabias; emmeans grids (offset, response, log y, ratios, a factor "SE") against emmSummary; data frames with columns p, warnings, naAction.
- 700 documentation examples run through format in both versions, the 30 differing outputs read (ex.mjs; 66 more examples did not run in my harness). Vectors that rows.ts could put on coefficients of another meaning, by length: none reached the output (b1.mjs, b2.mjs).
- Eight languages: same numbers, same direction of "less" and "greater", report sentences, moderator F, noEvents line, the 7 new warnings.
- report: Fisher, G-rho, clogit OR, Wilcoxon interval, IRR scale.
- plot: survPlotData and survTableData of survfitCoxph; emmPlotData arrows and means, also with bias adjustment, against exp(eta)(1 + sigma^2/2); emmipData; ordinalProbData with factor(dose) against clmPredict; coxphForestData (treatment, sum, interactions, poly, strata); qcc np with other sizes; forest and funnel labels, levels, weights; biplot with rank; boxplot.
- files, from files I wrote byte by byte: sav (dates, times, user missing, leading blanks, labels, declared and undeclared encodings, 20 sets of Western strings that must stay windows-1252, Shift_JIS names), por (ranges with a value, the character set), xpt v5 with two members and an empty first member, xlsx (chart sheets, rows without r, _xHHHH_, 28 number formats, colNames with skip, duplicates, apostrophes), csv escapes, "__proto__".

## Not reached
- sas7bdat, xpt v8 and dta files (read only; no writer made); zsav; files above 10 million cells; long-string value labels (record 21) and missing values (22), multiple-response sets.
- baujatPlotData's refit without events, labbePlotData, dendrogramData, lmDiagnosticsData, mle layout: read, not run.
- preflight and data usage records: no hunk of this diff changes them except the reason noEvents.
- readCsv `\303\251` with allowEscapes gives two characters ("Ã©"); R's scan may give the bytes of "é". Suspected only, no reference here.
- readXlsx: the elapsed formats `[mm]` and `[ss]` alone (no other date letter) are read as numbers, in both versions; Excel shows them as times. Suspected, low, older.
