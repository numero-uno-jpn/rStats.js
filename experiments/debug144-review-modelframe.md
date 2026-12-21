# Review of the model-fitting plumbing (debug 1.44.x)

Files: src/models/modelFrame.ts, naAction.ts, modelMatrix.ts, formula.ts, formulaExpr.ts, formulaPredict.ts (newdata), and the naAction / weights / offset / newdata code of lm.ts and glm.ts. Branch dev/debug-1.44.x, built dist. Scripts are in ~/.claude/jobs/e76da9c2/tmp/review/ (t1 to t7.mjs). No R was run, and no R source was read.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| M1 | src/models/glm.ts:817-831 | glm (formula form): rows whose `weights`/`offset` argument is NaN are removed from the data *before* the formula's calls are evaluated, so `scale(x)`, `poly(x)`, `ns()` and `bs()` learn from fewer rows than lm (and than the same NaN put in `offset()` or `y`). The coefficients differ silently. | confirmed | high |
| M2 | src/models/formulaPredict.ts:75 | predict/glmPredict with a data-frame newdata: the number of rows is taken from the *first* column, even when that column is not a variable of the model. A longer unrelated column adds rows of NaN. A shorter one turns valid predictions into NaN (offset[i] is undefined). | confirmed | high |
| M3 | src/models/lm.ts:726-731 | predict(lmFormulaFit, matrix/vector) is accepted for a formula fit with `offset()` terms, and the offset is silently dropped (12.8 instead of 13.8). | confirmed | medium |
| M4 | src/models/formulaPredict.ts:83-84 | The new-level check on newdata labels numbers with `String(v)`, but the model frame uses `levelText` (formatR). (a) Infinity, or 0.30000000000000004 when it is a level of the fit, is wrongly rejected with "factor g has new level ...". (b) 1 against the level "1.0" passes the check through `Number(l) === v`, then is not matched in the frame, so the prediction is NaN with no error. | confirmed | medium |
| M5 | src/models/glm.ts:866-867 | glm (formula form) accepts `intercept: false` (it is in GLM_KEYS) and silently ignores it. lm's formula form applies it through design(). | confirmed | medium |
| M6 | src/models/formulaExpr.ts:531 | `factor(g)` sorts string levels by UTF-16 code unit, while a plain string column is sorted by code point (modelFrame.ts compareCodePoints). `y ~ g` and `y ~ factor(g)` then have different baselines (for example U+FF21 vs U+1F600). | confirmed | low |
| M7 | src/models/modelMatrix.ts:231 | evaluateCalls also takes n from the first column of the data. An unrelated column of a different length makes a fit with calls fail with "variable lengths differ (found for 'log(x)')", which names the wrong variable, while the same fit without calls works. | confirmed | low |
| M8 | src/models/modelFrame.ts:172 (and glmerStructure.ts:61) | `undefined` in the weights throws "the weights must be numeric", while `undefined` in a column of the data is treated as missing (1.43.0). | confirmed | low |
| M9 | src/models/glm.ts:829 | glm with weights/offset NaN and a data frame that has a key whose value is `undefined` crashes with a TypeError ("reading 'length'") instead of a clear message. | confirmed | low |

## Confirmed: scripts and output

### M1 (t1.mjs, t3.mjs)
```js
const d2 = { x: [1,2,3,4,5,6,10], y: [2.1,3.9,6.2,7.8,10.1,12.2,19], w: [1,2,1,2,1,1,NaN] };
lm("y ~ scale(x)", d2, { weights: "w" }).coefficients
glm("y ~ scale(x)", d2, { weights: "w" }).coefficients
// the same row dropped another way:
glm("y ~ scale(x)", { x, y, o: [0,0,0,0,0,0,NaN] }, { offset: "o" })
glm("y ~ scale(x) + offset(o)", { x, y, o: [0,0,0,0,0,0,NaN] })
```
```
S14 lm scale [8.8783,6.0443]
S14 glm scale [7.0025,3.7793]
S14 lm poly [9.1041,15.9267,0.8049]
S14 glm poly [7.0182,8.4567,0.227]
S14 glm scale, y NaN [8.8783,6.0443]
S14 glm scale, offset NaN [7.05,3.7791]
S14 glm scale, offset() NaN [8.9257,6.0439]
S14 lm scale, offset() NaN [8.9257,6.0439]
```
The comment at modelMatrix.ts:222 says that R evaluates the calls on all rows before it drops the rows with a missing value. lm does this, but glm with a NaN weight or offset argument does not. Fitted values agree, but the coefficients of scale/poly/ns/bs terms and the learned state (and so predictions from emmeans grids built on `info.data`) do not. Fix: evaluate the calls on the full data and drop the rows afterwards. For example, pass the NaN weights to modelFrame as lm does, and add the offset as an extra variable.

### M2 (t1.mjs)
```js
const fit = lm("y ~ x", { x: [1,2,3,4,5], y: [2.1,3.9,6.2,7.8,10.1] });
predict(fit, { id: [1,2,3,4,5,6,7,8], x: [1, 2] }).fit
predict(fit, { id: [1], x: [1, 2, 3] }).fit
glmPredict(glm("y ~ x", d), { newdata: { id: [1,2,3,4,5,6], x: [1, 2] } }).fit
```
```
S1 lm long id [2.04,4.03,null,null,null,null,null,null]
S1 lm short id [2.04,null,null]
S1 glm long id [2.04,4.03,null,null,null,null]
```
The expected results are [2.04, 4.03] and [2.04, 4.03, 6.02]. R evaluates only the model's variables, so the row count is that of `x`. Fix: take n from the model frame, as design() already does through modelFrame, or require that the used columns all have the same length.

### M3 (t2.mjs)
```js
const f5 = lm("y ~ x + offset(o)", { x: [1,2,3,4,5], y: [3,5,7,9,12], o: [1,1,1,1,1] });
predict(f5, { x: [6], o: [1] }).fit;   predict(f5, [6]).fit
```
```
lm offset df [13.8]
lm offset matrix [12.8]
```
The documentation of predict asks for a data frame for a formula fit. A matrix is accepted anyway, and the offset() terms are lost. An error is due when the fit has offset terms.

### M4 (t2.mjs, t3.mjs)
```js
const fi = lm("y ~ g", { g: [1, Infinity, 1, Infinity], y: [1,2,1.5,2.5] }, { levels: { g: ["1","Inf"] } });
predict(fi, { g: [Infinity, 1] })
const fz = lm("y ~ g", { g: [0.1, 0.1+0.2, 0.1, 0.1+0.2], y: [1,2,1.5,2.5] }, { levels: { g: ["0.1","0.3"] } });
predict(fz, { g: [0.1+0.2, 0.1] })
const f7 = lm("y ~ g", { g: ["1.0","2.0","1.0","2.0"], y: [1,2,1.5,2.5] });
predict(f7, { g: [1, 2] }).fit
```
```
inf coef [1.25,1]
inf pred ERR factor g has new level Infinity
0.3 coef [1.25,1]
0.3 pred ERR factor g has new level 0.30000000000000004
f7 pred numeric [null,null]
```
The fits accept these values, but predictions on the same values fail (the first two). In the last case the check lets the values through, and the frame then maps them to missing, so the predictions are NaN with no error. Fix: label the values in the check with the frame's `levelText`, and drop the `Number(l) === v` branch or match it in the frame as well.

### M5 (t5.mjs)
```js
lm("y ~ x", d, { intercept: false }).coefficients;  glm("y ~ x", d, { intercept: false }).coefficients
```
```
lm formula intercept:false [2.0036]
glm formula intercept:false [0.05,1.99]
```
`intercept` is not documented for either formula form. lm applies it and glm ignores it without a warning. Fix: either reject it in both formula forms or apply it in both.

### M6 (t4.mjs)
```js
const d = { g: ["Ａ", "\u{1F600}", "Ａ", "\u{1F600}"], y: [1, 2, 1.5, 2.5] };
lm("y ~ g", d);  lm("y ~ factor(g)", d)
```
```
plain g [["(Intercept)","g😀"],[1.25,1]]
factor(g) [["(Intercept)","factor(g)Ａ"],[2.25,-1]]
```
modelFrame.ts documents sorting "by code point". factor() should use compareCodePoints too.

### M7 (t4.mjs)
```js
lm("y ~ log(x)", { id: [1, 2], x: [1,2,3,4,5], y: [1,2,3,4,6] })
lm("y ~ x",      { id: [1, 2], x: [1,2,3,4,5], y: [1,2,3,4,6] }).coefficients
```
```
calls first col ERR variable lengths differ (found for 'log(x)')
plain first col [-0.4,1.2]
```

### M8 (t3.mjs)
```js
lm("y ~ x", { x: [1,2,undefined,4,5], y: [1,2,3,4,6] }).coefficients
lm("y ~ x", { x: [1,2,3,4,5], y: [1,2,3,4,6] }, { weights: [1,1,undefined,1,1] })
```
```
undef x [-0.35,1.2]
undef w ERR the weights must be numeric
undef w glm ERR the weights must be numeric
```

### M9 (t2.mjs, first version)
```js
glm("y ~ x", { x, y, w: undefined, o: [0,0,NaN,0,0,0,0] }, { offset: "o", naAction: "exclude" })
```
```
TypeError: Cannot read properties of undefined (reading 'length')
```

## Checked and found correct
- Padding with naAction "exclude" (residuals, hat values, rstandard, Cook's distance, glmPredict without newdata) combined with weight-0 rows and NaN weights/offsets: values are at the right positions.
- Frozen data, options and arrays (lm formula and matrix forms, glm): nothing is changed in place.
- predict twice with poly() gives the same values: no state is kept between calls.
- Empty data and all rows missing give "0 (non-NA) cases". One row, a constant column and Infinity in x or y give errors or aliased coefficients as R does.
- anova of lm fits with different row counts gives R's error. A same-size comparison is not checked, but R does not check it either.

Confirmed findings: 9
