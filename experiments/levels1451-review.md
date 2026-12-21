# Review of the 1.45.1 change (experiments/levels1451-review.diff)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| R1 | src/multivariate/lda.ts (fitCore, factorLabels/compareLabels) | OR2/OR3 numeric-class order was fixed for naiveBayes and glmnet only; lda (matrix and formula) still puts numeric groups in text order (1, 10, 2), so `lev`, `prior`, `means` and the LD columns come in the wrong order versus R's factor (1, 2, 10) and versus multinom/naiveBayes | confirmed | medium |

## R1

```js
const x=[[1,2],[2,1],[3,5],[4,3],[5,6],[6,4],[7,9],[8,7],[9,8],[2,2],[5,5],[8,9],[1,1],[3,2],[9,9]];
const yn=[1,2,10,1,2,10,1,2,10,1,2,10,1,2,10];
lda(x,yn).lev                                  // ["1","10","2"]
lda('y~u+v',{y:yn,u:..,v:..}).lev              // ["1","10","2"]
multinom('y~u+v',d).levels, naiveBayes(x,yn).levels  // ["1","2","10"]
```

Suggested fix: sort numeric groups numerically in lda's level order (the same rule as naiveBayes: all labels numbers, sort by Number), or use one shared helper for all classifiers.

## Checked, nothing found

Array forms of survfit/survdiff/coxph/survfitCoxph/survreg/clogit/rmst2/survivalROC give identical results for 0/1, 1/2, booleans, Float64Array and Int8Array, across ties, weights, strata, cluster, start, id, offset, robust; a NaN status row equals the row removed (also with weights/strata/start); rmst2 mixed-coding arms, boolean arms, NaN arm/status; survSplit (0/1, 1/2, boolean, invalid, text, missing); btm and trimWeights treat; emmeans trt.vs.ctrl1/ctrlk/dunnett ref with and without exclude; lda groupLevels (matrix, formula, CV, naAction omit/exclude/fail, with a missing x as well); glmnet/cvGlmnet multinomial numeric versus text classes; /format on anova, drop1, step, glmAnova, clmAnova, lmerAnova, emmeans (non-estimable cells keep NaN), coxZph, lm summary (aliased NaN kept).

Confirmed findings: 1
