# Review of the changes to src/ since 1.44.0 (`git diff 88045d55 07996dce -- src`)

Scope: the 73 files of files.txt (survival, emmeans/emmGrid, the readers, survreg, glm, survSplit, survfitCoxph,
modelMatrix, ...), read by diff and surroundings; suspicions run against `dist/` (Node 24). For regressions, 1.44.0
(88045d55) was built in a temporary directory outside the repository and compared with the current build on random
inputs: survfit (groups, weights, counting process, id, robust, ctype/stype 2, rmean), survdiff, coxph, survfitCoxph,
survreg (arrays, formula, strata, naAction), glm/lm (weights, offset, scale(), poly(), predict, naAction), emmeans
(lm, glm, lmer, glmer, contrasts by group, emmTest), anova, survSplit, nls, arima, bs, splines, rq, betareg, manova,
chisqTest, rma, approx, splinefun, lda, cbind/rbind. Differences beyond 1e-9 (relative): only the intended ones (S5
padding, S12 0/1 event, E7 error for grid options, E6 unknown adjustment, E13 note, glmer offset). Also checked by
direct computation: the new O(m) rmean and its standard error (300 random fits, exact to 1e-12), the robust variance's
common-risk path against the per-subject path (200 fits x 2 ctypes, equal to 1e-9), and the kept risk set of the
counting process against the scan (300 fits, exact).

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| D1 | src/io/xlsx.ts:437-441 (tagContent), 734-743 (decodeRawCell) | `<v/>` in a cell now gives "" instead of null; in a shared-string cell (`t="s"`) `Number("")` is 0, so the empty cell reads as the first shared string (old: NA). In `t="b"` it is now an error, in `t="str"` "" | confirmed | high (rare input) |
| D2 | src/descriptive/qccTools.ts:569-575 (qccGroups) | the new `naNumbers(sample)` turns a null label into NaN; NaN never matches `===`, so the group is a spurious "NaN" row of only NaN, and numeric labels sort around it (["1","NaN","2"]); the row's value is lost. Old: a "null" group holding the value | confirmed | medium |
| D3 | src/io/readxl.ts:149-156 (isoSeconds) via src/io/civil-date.ts:48-57 (splitDays) | `dates: "iso"` with a date serial whose seconds overflow (serial >= about 1.1e304) throws the engine's "The number Infinity cannot be converted to a BigInt"; `splitDays` takes the BigInt path for non-finite input (old: a "NaN-NaN-..." string) | confirmed | low |
| D4 | src/models/mixedPredict.ts:284 | the M2 fix (row count from the variables used, `d.rowCount`) covers lm/glm/rma predictions but not lmerPredict/glmerPredict: nRows is still the first column of newdata, so an unrelated first column of another length gives "variable lengths differ (found for 'x')"; the new offset check (line 352) uses the same nRows | confirmed | medium |

## D1

```js
// types.xlsx with sharedStrings ["name","apple","pear"] and sheet rows:
// <c r="A1" t="s"><v>0</v></c> / <c r="A2" t="s"><v>1</v></c> / <c r="A3" t="s"><v/></c> / <c r="A4" t="s"><v>2</v></c>
readXlsx(zip(e)).data   // new build and the 1.44.0 build
```
```
new {"name":["apple","name","pear"]}
old {"name":["apple",null,"pear"]}
```
(script: tmp/review/t13.mjs. decodeRawCell checks `value.length === 0` only after the `s`/`b`/`e`/`str` branches;
the other decoder, decodeCell, checks it first.)

## D2

```js
M.qccGroups([1,2,3,4,5,6], ["a","a",null,"b","b","a"])
M.qccGroups([1,2,3,4,5,6], [1,1,null,2,2,1])
```
```
new {"names":["NaN","a","b"],"groups":[[null,null,null],[1,2,6],[4,5,null]]}
new {"names":["1","NaN","2"],"groups":[[1,2,6],[null,null,null],[4,5,null]]}
old {"names":["a","b","null"],"groups":[[1,2,6],[4,5,null],[3,null,null]]}
old {"names":["1","2","null"],"groups":[[1,2,6],[4,5,null],[3,null,null]]}
```
(JSON shows NaN as null. Under "null = missing" the row would be dropped rather than become an empty group.)

## D3

```js
// sheet: header "d", then <c r="A2" s="2"><v>1e305</v></c> (s=2 is a date style of types.xlsx)
readXlsx(zip(e), { dates: "iso" }).data.d
```
```
1e300 iso [ '+2737907006988507824776888...-10-04T04:29:52.512Z' ]
1e305 number [ Infinity ]
1e305 iso ERR RangeError The number Infinity cannot be converted to a BigInt because it is not an integer
```

## D4

```js
const f = lmer("y ~ x + (1|subj)", { y, x, subj });
lmerPredict(f, { newdata: { note: ["a"], x: [1, 2, 3] }, reForm: false });
lmerPredict(f, { newdata: { x: [1, 2, 3], note: ["a"] }, reForm: false });
predict(lm("y ~ x", { y, x }), { note: ["a"], x: [1, 2, 3] });
```
```
lmer ERR variable lengths differ (found for 'x')
{ fit: [ 2.534494659338637, 4.539493272321102, 6.544491885303566 ] }
[ 2.5370195734583225, 4.53893600451842, 6.540852435578517 ]
```
(The line predates 1.44.0; it is the M2 pattern left in the mixed models. An error, not wrong numbers.)

## Mechanical changes (spot check)

About 45 looked at in about 30 files: `maxOf`/`minOf` replacements (including the ones with extra arguments such as
`Math.max(0, ...)`, `Math.max(...a, ...b)`, `Math.min(0.5, ...)`, typed arrays, a `[...new Set()]`), and generated
`naNumbers`/`naNumber`/`naOptions` lines (power/epi functions whose null means "solve for" or "equality" are left out;
numberKeys only in distributions/random). No problem found: the replacements keep the meaning for empty arrays
(-Infinity/Infinity), NaN and extra arguments, and no argument was an iterator. D2 is a hand-written null line, not a
generated one.

Confirmed findings: 4
