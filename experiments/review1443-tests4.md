# Review 1.44.3: hypothesis tests, fourth part (src/htest: timeROC, roc, rocTest, rocVar, smoothRoc, rocVenkatraman, ciCoords, multiclassRoc, diagnosticTests)

Base 277f4053 (dev/review-1.44.3), dist rebuilt. Scripts and R files: ~/.claude/jobs/e76da9c2/tmp/review-tests4/ (p1-p11.mjs, r1-r5.R).
R: rstats-oracle-amd64:4.6.2 (pROC); each R file passed scripts/r-experiment-check.mjs first.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| W1 | src/htest/rocTest.ts:377-378 (pairedCurves) | Two curves of one response whose predictors are missing at different rows are taken "as they are" (no rebuild on the common rows) whenever the labels of the kept rows form the same sequence, e.g. a missing value in each predictor within a run of the same class (common when the data are sorted by class). The shortcut compares the kept labels, not the kept row indices, so the paired DeLong test, the paired bootstrap, `covRoc` (DeLong, bootstrap, Obuchowski) and `powerRocTest(roc1, roc2)` pair different subjects. R's roc.test rebuilds on the complete rows; D1352 says covRoc does too | confirmed | high |
| W2 | src/htest/multiclassRoc.ts:99, 150 | Scores per class (object of columns): a `null` score becomes 0, not a missing value. `naNumbers(predictor)` leaves an object alone and `Array.from(col, Number)` turns null into 0 | confirmed | high |
| W3 | src/htest/multiclassRoc.ts:152 (rows) | Scores per class: a row with a missing score in any class column is dropped from every pair (listwise). pROC drops it only from the curves that use that column, so the AUC differs. Not in the differences database nor in oracle/roc-behaviour.md | confirmed | high |
| W4 | src/htest/timeROC.ts:952-954 (timeROCCompare; also timeROCAucDiff) | Two fits whose markers are missing at different rows pass the "same subjects" check when the dropped rows have the same (time, delta), e.g. tied times. The iid columns are then subtracted subject by subject for different subjects: the p-values come from wrong pairs, with no error | confirmed | high |
| W5 | timeROC.ts:614, 616, 708, 710, 856, 858, 950, 1263, 1372, 1374, 1376, 1419, 1421, 1617; roc.ts:668, 702, 882 (and `naRm` at 346, 448); rocTest.ts:244, 267, 269, 505, 594, 622; rocVar.ts:231, 285, 287, 569, 607, 646; smoothRoc.ts:95, 155, 164; ciCoords.ts:121, 123, 125; multiclassRoc.ts:128; diagnosticTests.ts:137 | Number, logical and string options given as `null` silently become the default through `??` (the pattern of V6 in part 3). `auc({partialAuc, correct: null})` is uncorrected; `ciAuc({confLevel: null})` uses 0.95; `rocTest({bootN: null})` uses 2000; `coords("best", {bestWeights: null})` uses [1, 0.5]; `timeROC({iid: null})`, `timeROC({cause: null})` and `timeROCConfint({level: null})` use the defaults; `smoothRoc({n: null})` uses 512; `roc(..., {naRm: null})` drops the missing rows. (`powerRocTest`'s `power`/`sigLevel: null` are documented, as R's NULL, and are not in this list) | confirmed | medium |
| W6 | src/htest/power.ts matchChoice / types.ts matchAlternative (called from roc.ts:667, 701, 881; rocTest.ts:247, 486, 491; rocVar.ts:86, 563; smoothRoc.ts:94; ciCoords.ts:120; diagnosticTests.ts:136) | A string option given as `null` (`focus`, `method`, `alternative`, `bestMethod`) throws the raw TypeError "Cannot read properties of null (reading 'length')" instead of an error that names the option | confirmed | low |

## Confirmed findings

### W1
```js
const y  = [0,0,0,0,0,1,1,1,1,1,0,1];
const p1 = [NaN,2.1,1.5,3.2,0.7,4.1,2.8,3.9,5.2,1.9,2.2,4.4];  // row 0 missing
const p2 = [1.1,NaN,2.5,1.2,2.7,3.1,4.8,2.9,4.2,3.9,1.2,2.4];  // row 1 missing (same class)
T.rocTest(T.roc(y, p1), T.roc(y, p2))  // paired DeLong, Z -0.4, p 0.68916, est [0.8667, 0.9333], 5 controls 6 cases
T.rocTest(y, p1, p2)                   // Z -0.22588, p 0.82130, est [0.875, 0.9167] (rows 0 and 1 dropped)
T.covRoc(T.roc(y, p1), T.roc(y, p2)).value  // -0.004   (on the common rows: -0.005556)
```
R: `roc.test(roc(y, p1), roc(y, p2))` gives `-0.2258770 0.8212971 0.8750000 0.9166667` with 4 controls and 6 cases (rebuilt on the common rows). R's `cov(r1, r2)` gives -0.004 (it pairs as they are; D1352 says rStats.js does not). Fix: in the shortcut compare `d1.kept` with `d2.kept` (the row indices), not the labels at them.

### W2
```js
const y = ["a","a","b","b","c","c","a","b","c"];  // cols: example of multiclassRoc's doc
T.multiclassRoc(y, {...cols, a: [0.8, null, ...]}).auc  // 0.8148148 (= with 0 in place of null)
T.multiclassRoc(y, {...cols, a: [0.8, NaN,  ...]}).auc  // 0.9166667
T.multiclassRoc(y, {...cols, a: [0.8, 0,    ...]}).auc  // 0.8148148
```

### W3
```js
// 12 rows, classes a b c; score a missing at row 3
T.multiclassRoc(y, d).auc                 // 0.875
T.multiclassRoc(y, {...d, a: NaN at 3}).auc  // 0.8541667 (row 3 dropped from every pair)
```
R: `multiclass.roc(y, d2)` gives 0.8680556 (row 3 dropped only from the curves of column a); `multiclass.roc(y[k], d2[k, ])` (listwise) gives 0.8541667; the full data 0.875 in both.

### W4
```js
const tm = [5,8,3,6,6,6,7,10,2,9,11,1], st = [1,0,1,1,1,1,0,1,1,0,1,0];
const m1 = [3,1,4,NaN,5,9,2,6,5,3,5,8], m2 = [2,2,5,7,1,NaN,3,4,6,1,6,7];  // rows 3 and 5: time 6, delta 1
S.timeROCCompare(timeROC(tm, st, m1, {times: [5, 8], iid: true}), timeROC(tm, st, m2, ...)).auc.pValues
  // [0.19480, 0.70024], no error (n 11 and 11)
// both fits on the 10 common rows: [0.11070, 0.56727]
```

### W5
```js
T.auc(r, {partialAuc: [1, 0.8], correct: null}).auc   // 0.138889 (= correct: false)
T.ciAuc(r, {method: "delong", confLevel: null}).confInt  // the 95% interval
T.rocTest(r, rr, {method: "bootstrap", bootN: null}).parameter  // 2000
T.coords(r, "best", {bestWeights: null}).threshold    // [3.25, 4.25, 5.25] (r = 1)
T.ciCoords(r, 3, {bootStratified: null}).bootStratified  // true
S.timeROC(tm, st, mk, {times: [5], iid: null})          // no inference; cause: null -> cause 1
S.timeROCConfint(f, {level: null}).level                // 0.95
T.smoothRoc(r, {n: null}).sensitivities.length         // 514
T.diagnosticTests([[10,3],[2,15]], {confLevel: null})  // the 95% intervals
```

### W6
```js
T.auc(r, {partialAuc: [1, 0.8], focus: null})   // TypeError: Cannot read properties of null (reading 'length')
T.rocTest(r, rr, {alternative: null})           // the same
T.coords(r, "best", {bestMethod: null})         // the same
```

## Checked and consistent
- roc: missing response or predictor dropped from the controls, the cases, `values`, `isCase` and `kept` together. Labels outside `levels` are dropped. A response with more than two levels gives the warning and uses the first two. The `{controls, cases}` form takes `null` as NaN. Infinite values and an empty class are errors (documented). Direction `">"` gives the same `coords` counts and partial AUCs (focus sensitivity, with and without `correct`) as `"<"` on the negated predictor.
- partialArea and the exact McClish path: the interpolation at the limits uses the right segment with tied x values.
- rocTest from a response and two predictors drops a row missing in any of the three before both curves are built. Curves with `levels` in opposite orders are unpaired (as R). `{controls, cases}` curves are never paired (documented in D0501).
- timeROC, seSpPPVNPV and survivalROC: time, delta/status, marker and otherMarkers (NaN or null) stay in step after the removals; the results equal those with the rows removed by hand.
- smoothRoc density for `">"` mirrors `"<"`. smoothRoc, coords, ciCoords and ciAuc leave the curve unchanged. The bootstraps use the documented global stream (setSeed).
- diagnosticTests: orientation (test × disease, a = test+ disease+) and the zero-margin error.
- Time: n = 4000 with 20 times. timeROC with iid takes 63 ms; confint and compare (adjusted) take 7-64 ms; DeLong 11 ms; Venkatraman (20 permutations) 53 ms; survivalROC KM 260 ms (O(n²) like R). Nothing hangs.

Confirmed findings: 6
