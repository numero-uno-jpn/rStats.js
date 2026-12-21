# 1.44.2: review of `git diff main..HEAD -- src` (dev/format-1.44.2, HEAD abb923ef)

Built with `npm run build` (Node 24.19.0); scripts in ~/.claude/jobs/e76da9c2/tmp/review2/.

Checked with no finding: no key appears twice in one object of the 8 dictionaries (dups.mjs); copyLocale, completeLocale,
own-key lookups (`__proto__`, `constructor`, `hasOwnProperty`, `valueOf` resolve to themselves); Map, Set, null,
undefined, Float64Array, Int32Array, bigint, null-prototype and frozen objects, cycles, rArray with null and 3 dims,
medpolish, line breaks in cells (edges.mjs: no crash); xtabs in column-major order; the readers, fromRows, toRows,
merge, split and survSplit keep the mark, and no internal caller of the marking functions returns a result that is not
the user's data; performance: format of a 10^5-row frame 85-113 ms, `{ x: df, y: df }` 331 ms, 1000 formats each with a
new localeJa() 66 ms (perf.mjs).

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| R1 | src/format/locale.ts:375 (and the 7 locales) | the new label `n1` "proportion mediated (treated)" (mediate) also labels every sample size `n1`: pwrT2nTest, tTOST, ph2simon, binomDiffEquivalenceTest ... (it was "n1") | confirmed | high |
| R2 | src/descriptive/missing.ts:74 | `naOmit` of a marked data frame returns a copy without the mark: `df` → 自由度, `p` → p 値 again | confirmed | medium |
| R3 | src/format/locale.ts:584 | `spec` "spectrum" also labels ets' `spec` (the model that was fitted) | confirmed | low |
| R4 | src/format/locale.ts:345 | `random` "random effects" also labels decompose's `random` (the remainder); in ja this predates 1.44.2 | confirmed | low |
| R5 | src/format/locale.ts:534 | `out` "outliers" also labels ph2simon's `out` (the candidate designs) | confirmed | low |
| R6 | src/models/emmeans.ts:1287 | the name-clash check uses every possible column, whether or not it is made: a variable `t.ratio` (or `null`, `lower.CL`, `z.ratio`) is an error in emmConfint and in the plot functions (`infer: [false, false]`), which made no such column; the message says "emmSummary" when called from emmConfint/emmTest | confirmed | low |
| R7 | src/io/delim.ts:814 (and haven's asFactor `levels`) | the `levels` of readCsv's result are keyed by the data's column names but not marked: a factor column `group` is shown as 群 | confirmed | low |
| R8 | src/format/locale.ts:14-21 | CHANGELOG says a locale may leave out labels, messages or terms, but `FormatLocale` still requires them: TS error for `{ tag, labels }` | confirmed | low |
| R9 | src/format/ja.ts:213, de.ts:333 ... | `margin` now means a test's margin (マージン, Marge); loglin's `margin` (the fitted margins) gets the same word (already in the log as a doubtful word) | suspected | low |
| R10 | src/format/walk.ts:67 | the "list of results" branch applies to any object of at most 8 parts that are all tables (`{ x: df, y: df }`), not only emmeans' list: such parts are now shown up to 50 rows each instead of being listed as hidden; broader than the stated intent | suspected | low |

## R1 (n1.mjs)
```
const p = pwrT2nTest({ n1: 20, n2: 30, d: 0.5 });
console.log(format(p)); console.log(format(p, { locale: localeJa() }));
console.log(format(ph2simon(0.2, 0.4, 0.1, 0.1), { locale: localeJa() }));
---
proportion mediated (treated)  20
n2                             30
媒介された割合 (処置)  20
minimax
r1                     3
媒介された割合 (処置)  19
```

## R2 (mark.mjs)
```
const r = readCsv("df,p,n\n1,0.5,3\n2,NA,4\n3,0.25,5\n");
format(r.data, ja); format(naOmit(r.data), ja);
---
   df     p  n
1   1   0.5  3
...
   自由度  p 値  n
1       1   0.5  3
2       3  0.25  5
```

## R3, R4, R5 (labels2.mjs, full: true, lines filtered)
```
show("ets", ets(y), /spectrum|spec/);
show("decompose", decompose(y, { frequency: 4 }), /random|remainder/);
show("ph2simon", ph2simon(0.2, 0.4, 0.1, 0.1), /^outliers|^out\b/);
---
ets: spectrum
decompose:      x  seasonal  trend  random effects
ph2simon: outliers
```

## R6 (emm.mjs)
```
const data = { y: [1, 2, 3, 4, 5, 7, 6, 9], "t.ratio": ["a", "a", "b", "b", "c", "c", "d", "d"] };
const g = emmeans(lm("y ~ t.ratio", data), "t.ratio");
emmSummary(g); emmConfint(g);
---
emmSummary default -> emmSummary: the variable 't.ratio' has the name of a column of the summary; rename it in the data
emmConfint -> emmSummary: the variable 't.ratio' has the name of a column of the summary; rename it in the data
```

## R7 (empty.mjs)
```
format(readCsv("df,group\n1,a\n2,b\n", { stringsAsFactors: true }), { locale: localeJa() })
---
データ
   df  group
...
水準
   群
1   a
2   b
```

## R8 (partial.ts, tsc --strict against dist/entries/format.d.ts)
```
format({ n: 1 }, { locale: { tag: "xx", labels: { n: "N" } } })
---
partial.ts(2,32): error TS2739: Type '{ tag: string; labels: { n: string; }; }' is missing the following properties from type 'FormatLocale': messages, terms
```
(at run time the same call works: "N  1")

Confirmed findings: 8
