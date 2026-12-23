# Review 6, part outlinrank

All calls: `import * as m from "../lib/new.mjs"`; run with `fnm exec --using=v24.19.0 -- node x.mjs`. Scripts are in this folder.

| id | file:line | fault | status | severity | origin |
|---|---|---|---|---|---|
| O1 | src/htest/tostExtra.ts:870, 905 | bootTTOST, paired, default (studentized) interval of the raw difference: a limit of 5e14 for data in tenths, where whole numbers give 1.2; every seed; no warning | confirmed | high | incomplete repair (mid and old the same; the interval of the standardised difference was repaired) |
| O2 | src/models/lm.ts:760 (matrixRows, naNumbers), src/models/glm.ts:643 | predict / glmPredict / predictionBandData of a matrix fit with new data of only "" (`[""]`): the prediction at x = 0, no warning | confirmed | high | `[""]`, `["", ""]`: new, in the second round (old and mid: an error). `[[""]]`, `[["", ""]]`: older, same number |
| O3 | src/htest/ansariTest.ts:389 (insideBracket) | ansariTest with confInt and equal sizes n >= 50 of positive data: all n1*n2 ratios are built and sorted: 4000 per group 19.5 s and 1.6 GB, 8000 per group 103 s and 3.2 GB (old 0.05 and 0.1 s) | confirmed | medium | new in the second round (old, mid fast) |
| O4 | src/models/formulaPredict.ts:131, formulaExpr.ts:278, internal/missing.ts | formula fits: newdata whose column holds only "" (one new row with an empty cell) stops, where null gives NaN and where "" beside any other number gives NaN | confirmed | medium | incomplete repair (old: error too). `{x: ["", null]}`: error in old and new, NaN in mid |
| O5 | src/models/formulaPredict.ts:131 (checkNewLevels) | a factor with `levels` given: "" is missing in the fit's data, but "" in newdata is the error `factor t has new level ` | confirmed | low | incomplete / older (old, mid the same) |
| O6 | src/format/report.ts:151 | report(): "one-sided" is still not said where the limit is infinite because of a zero cell, not of the side | confirmed | low | incomplete repair |
| O7 | src/htest/sampleSizeExtra.ts:46 (sumToOne) | tolerance 0.005 per stratum: with 100 strata proportions that sum to 0.55 are accepted | confirmed | low | departure of the second round (old accepted any sum; mid: error) |
| O8 | src/io/haven.ts (encodingUnspecific) | readSav: a file whose encoding record says "US-ASCII" (not only the code 2) with UTF-8 strings is read as windows-1252 without a warning | confirmed on a hand-made file | low | older / incomplete |

## O1 (q4.mjs)
```js
const x = [6,4,5,4,5,5,4,5,5,5], y = [5,3,4,3,4,4,3,2,4,4];
m.setSeed(1); m.bootTTOST(x, y, { paired: true, eqb: 1 }).raw.confInt;                                     // [0.93814, 1.2]
m.setSeed(1); m.bootTTOST(x.map(v => v/10), y.map(v => v/10), { paired: true, eqb: 0.1 }).raw.confInt;    // [0.093814, 5.36e13]
```
Right: a tenth of the first, [0.0938, 0.12]: the draws are the same (same seed, same p-value 0.927964) and the interval est - se*quantile(t*) scales with the unit. Seeds 1 to 20: 20 of 20 wrong. No warning. Cause: a resample whose differences are all 1 has standard error 0 in whole numbers (its pivot is not finite) and about 1e-17 in tenths (0.6 - 0.5 is not 0.5 - 0.4), so that (theta - est)/se is about 1e15. The p-values treat a standard error within `noise` as 0 ("as they are for the same data in whole units"); `interval()` for the raw difference uses `seB` as it is. The one-sample form of the same differences given as x/10 is right. In a random search (q3.mjs, n = 4 to 10, differences mostly 1) it occurs at every n.

## O2 (g2.mjs)
```js
const f = m.lm([1,2,3,4,5,6], [11.2,13.9,17.1,20.2,22.8,26.1]);   // coefficients 8.12, 2.98
m.predict(f, [""]).fit;       // [8.12]     mid, old: Error "newdata must have one column per predictor of the fit"
m.predict(f, ["", ""]).fit;   // [8.12, 8.12]
m.predict(f, ["", 1]).fit;    // [NaN, 11.1]
m.predict(f, [null]).fit;     // [NaN]
m.predict(f, [""], { interval: "confidence" }); // 8.12 [7.66, 8.58]
```
Right: NaN, as null, and as the same "" gives beside a number (the rule of 1.49.2: "" among numbers is missing). 8.12 is the intercept: `naNumbers` leaves an array of only "" as it is, `matrixRows` finds no row, and "" * b is 0. Same for `m.glmPredict(g, { newdata: [""] })` (-4.249 = the intercept) and `m.predictionBandData(f, [""])`. `[[""]]` and `[["", ""]]` (a two-column fit) give the intercept in old and mid too.

## O3 (b4.mjs)
x = 50 + 8 z, y = 50 + 10 z, equal n, `m.ansariTest(x, y, { confInt: true })`:

| n per group | old | mid | new |
|---|---|---|---|
| 1000 | 11 ms | 28 ms | 952 ms |
| 4000 | 47 ms | 42 ms | 19.5 s, 1.6 GB |
| 8000 | 97 ms | not run | 103 s, 3.2 GB |

AB is exactly at its mean at both ends of the range whenever n1 = n2 and all data are positive, so this branch is the usual one, not a rare one. Only up to 257 ends of steps are used of the n1*n2 ratios sorted. (The estimate itself is right: see below.)

## O4 (a2.mjs, r1.mjs)
```js
const f = m.lm("y ~ x", d);
m.predict(f, { x: [null] }).fit;   // [NaN]
m.predict(f, { x: ["", 1] }).fit;  // [NaN, ...]
m.predict(f, { x: [""] });         // Error: contrasts can be applied only to factors with 2 or more levels
m.predict(m.lm("y ~ g", d, { levels: { g: ["1","2","3"] } }), { g: [""] }); // Error: factor g has new level     ({ g: [null] }: NaN)
m.predict(m.lm("y ~ b", d), { b: [""] });                                    // b boolean: the same error
m.predict(m.lm("y ~ log(x + 10)", d), { x: [""] });                          // Error: non-numeric argument to +
```
Right: NaN; the fit knows that x is numeric (and that g's levels hold no ""), and rows predicted one by one must give what they give together. Seen with lm, glm, betareg, multinom, polr, clm, rq, survreg and survfit of a coxph; lmer, glmer, nls, loess, lda and naiveBayes give NaN (or leave the predictor out). `{ x: ["", null] }` was NaN in mid and is an error now.

## O5 (k1.mjs)
`m.lm("y~t+x", { t: ["u","","v","u","v","u","v","u"], ... }, { levels: { t: ["u","v"] } })` leaves out the row of ""; `m.predict(f, { t: ["","u"], x: [1,1] })` throws `factor t has new level `, `t: [null,"u"]` gives [NaN, 0.858]. Right: the same NaN, as "" is a missing value beside levels that a caller gave.

## O6 (d2.mjs)
`m.report(m.fisherTest([[3,0],[0,5]], { alternative: "greater" }))` = "OR = inf, p = .018, 95% CI [1.82, inf)."; two-sided: "OR = inf, p = .018, 95% CI [1.20, inf)." With "less": "OR = inf, p = 1.000, 95% CI [0.00, inf)." None says "one-sided", though two of the three are, and the readers cannot tell the first two apart. The infinite limit comes from the zero cell (the two-sided interval has it too). Where the interval has the infinite end on the side that the alternative does not open ("less" with an infinite upper limit), or the estimate is infinite, it does not show the side.

## O7 (q2.mjs)
`m.powerStratify(200, 1.25, Array(100).fill(0.0055), Array(100).fill(.5), .6, Array(100).fill(1))` = 0.5447; with 0.01 per stratum (sum 1) 0.7656; with 0.0149 (sum 1.49) 0.8938. No error, no warning. The proportions given have four decimals, so that rounding to two decimals does not explain a sum of 0.55. A cap on the tolerance (0.05, say), or the tolerance taken from the decimals given, would keep the case of six times 0.17.

## O8 (n1.mjs)
A .sav built by hand: code 2 without an encoding record gives "日本語" and the new warning; the same with the record "US-ASCII" gives "æ—¥æœ¬èªž", windows-1252, no warning. Whether real programs write that record is not known to me.

## Tested without a fault
- "" as missing or as a level, against null / the row removed / the level renamed: 21 model functions fitted (a1), 269 comparisons of coefficients, predictions, emmeans, contrasts, anova, Anova, drop1, step, jointTests, confint, influence, vcov, residuals between a level "" and "A" (g4, g5); aovEz, naiveBayes, loglm, btm with "", labels and typed arrays (a4); 15 group tests (a3).
- Numbers of new data against factor levels (0.1 + 0.2, 1e5, 1e15, 1/3, Infinity, "1.0"): lm, glm, betareg, multinom, clm, geeglm, lmer, glmNb, rq predict the fitted values (g3; polr errors in old are gone, its numbers were not compared by the script).
- matrixRows: null, undefined, "" rows in x, in a two-column y and in newdata, first, middle and last (g1). Offsets of zeros with newdata (g1).
- chisqTest: strings, numbers, booleans, typed arrays, typed rows, p, levels, null (a3).
- dataError: 16 rank tests under 12 transformations up to 5e12 + k/10 equal those of the whole numbers in 60 data sets (b1; old and mid fail). wilcoxTest's estimate and limits: the only differences are the documented flat stretches (b2).
- ansariTest: 1500 random data sets: the estimate is at a crossing of AB in 856 of the 877 where there is an estimate and a crossing (old 439); I looked at 3 of the other 21, all beside a stretch where AB is exactly at its mean (b5, b6). Limits scale with the unit (b2).
- gamesHowellTest, emmeans Tukey (Kenward-Roger df 2), tTOST in 5 units (c1, q1, q2).
- trimfill: 400 random sets: the default's studies unchanged, `side` is the side filled, mirror images agree, eight languages (f1).
- format() and report() for less / greater / two-sided of about 40 functions in English (d1, d2) and of binomTest, tTest and jonckheereTest in the eight languages (d3): directions right, apart from O6. fisherTest of a larger table prints the alternative asked for with a two-sided p-value (older; not pursued).
- warningCatalog: 461 templates in seven languages: numbers and names in place (e1); the untranslated ones were my own fillers.
- readSav with CP936, CP949, CP950, CP874, CP65001, GBK, Big5, ASCII; readCsv with the same names (n1).
- predictionBandData: 30 formulas (p1). smoothRoc on one line (q1). clmConvergence's format (r1).
- 200000 rows in about 60 functions: no overflow (big.mjs); multinom overflowed in old.

## Not reached
btm with random effects; loglin's `start`; iccPsych's REML with missing cells and fitDensity beyond the hunk itself (only read); lsMeans; rmst2 with covariates; readDta and the SAS readers; emmeans' bindSimple; the other functions with `alternative` in the seven other languages.
