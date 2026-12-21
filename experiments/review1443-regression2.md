# Review 1.44.3: regression, second half (clm, polr, gee, glmnet, aovTables, loglin, bradleyterry, mle)

HEAD bd8936f6, dist built from it. Scripts and R files: `~/.claude/jobs/e76da9c2/tmp/review-reg2/` (R 4.6.2 image, each R file passed `r-experiment-check.mjs` first).

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| H1 | src/models/polr.ts:747-750 | an `offset(o)` column in the formula is read with `Number()`: a missing value (null) becomes 0 and the row is kept (the fit's design has no `extraVariables` for it); R drops the row | confirmed | high |
| H2 | src/models/glmnet.ts:606-614 (and the multinomial path) | `lowerLimits`/`upperLimits` NaN or null pass the checks (`NaN > 0` is false), and every coefficient becomes 0; R stops | confirmed | high |
| H3 | src/models/glmnet.ts:1119-1124, 979 (also cvGlmnet 1384-1390) | a missing label in a string `y` (null, undefined) becomes a class "null"/"undefined" through `String()`: multinomial gets an extra class, binomial with one real class plus 2 nulls fits "yes" against "null"; R stops | confirmed | high |
| H4 | src/models/glmnet.ts:1394-1395 | `cvGlmnet` with a NaN/null in `foldid`: NaN becomes a fold with no test rows, every `cvm` is NaN, `lambdaMin` is silently the first lambda; R stops | confirmed | high |
| H5 | src/models/loglin.ts:366 | `loglm` on a data frame: the levels filter only `null`, so NaN in a factor column becomes a level "NaN" (undefined: a level "undefined", and its row is counted); the empty cells count as structural zeros, df 6 against R's 7 | confirmed | high |
| H6 | src/models/aovTables.ts:645 (frameOf 41) | `dummyCoef` codes the cells with the default contrasts unless the fit's contrasts are given again in the options, although the fit records them (`fit.fitOptions.contrasts`); with `contr.sum` the values are silently wrong (R's `dummy.coef` uses the fit's) | confirmed | high |
| H7 | src/models/clm.ts:977-983 | `clmPredict` without newdata under `naAction: "exclude"` with a row of weight 0: the values (rows of positive weight) are not k long, so `padFields` returns them unpadded: no NaN at the missing row, later rows shifted | confirmed | medium |
| H8 | src/models/bradleyterry.ts:194-195 | `btm`: a missing player (null) becomes a player "null" with its own ability (17.6, a separation warning); R drops the contest | confirmed | medium |
| H9 | src/models/polr.ts:1330 | `polrAnova`'s model labels: the regex `/\\s+/g` matches a backslash, not whitespace, so "y ~ x  +   z" gives the label "x  +   z" (R: "x + z") | confirmed | low |
| H10 | src/models/polr.ts:747-750 | `polr` with an `offset` option longer than the data is truncated without an error (shorter: the misleading "offset must contain finite values") | confirmed | low |
| H11 | src/models/glmnet.ts:986 | multinomial `offset` of the wrong length is accepted when all its values are 0 | confirmed | low |
| H12 | src/models/loglin.ts:377 | `loglm` on a data frame accepts a negative frequency (`loglin` refuses it); R's loglm also accepts it, with other numbers (LR 20.04 against 26.48) | confirmed | low |
| H13 | src/models/glmnet.ts:579, 992 | `penaltyFactor` with Infinity is an error; glmnet's help says Inf excludes the variable | suspected | low |
| H14 | src/models/glmnet.ts:642, 1047 | a `lambda` that is not decreasing is an error; R's glmnet sorts it | suspected | low |

## Confirmed findings

### H1 polr: an NA in the formula's offset column becomes 0
```js
const o=[0,0.1,0.2,0,0.3,0.1,null,0.2,0.1,0,0.2,0.1,0,0.3,0.1,0.2];
polr("y ~ x + offset(o)",{y,x,o})          // x 1.73765, cuts 2.73835 4.97193, nobs 16
```
R: `polr(y~x+offset(o))` gives x 1.657882, a|b 2.760366, b|c 4.726449, nobs 15. With the null replaced by 0, rStats.js gives 1.73765 again (the row is fitted with offset 0). `polrPredict` with newdata does put the column in `extraVariables` (line 928); the fit does not.

### H2 glmnet: NaN limits give all coefficients 0
```js
glmnet(x,y,{lambda:[0.05]})                         // [0.0134, 0.9529, 0.9894, 0]
glmnet(x,y,{lambda:[0.05],lowerLimits:[NaN,0,-1]})  // [0.0767, 0, 0, 0]
glmnet(x,y,{lambda:[0.05],lowerLimits:NaN})         // [0.0767, 0, 0, 0]
glmnet(x,y,{upperLimits:[null,1,1]}).beta.at(-1)     // [0, 0, 0]
```
R: `glmnet(x,y,lambda=0.05,lower.limits=c(NA,0,-1))`: "Error in if (any(lower.limits > 0)) ... missing value where TRUE/FALSE needed".

### H3 glmnet: missing labels become a class
```js
lab[4]=null; lab[7]=null;  glmnet(x,lab,{family:"multinomial"}).model.classes   // ['a','b','c','null']
yb = 14 "yes", 2 null:     glmnet(X,yb,{family:"binomial"}).a0.at(-1)           // 9.887 (fitted)
```
R: `glmnet(x,lab,family="multinomial")` with two NA: "Error in if (!all(o)) : missing value where TRUE/FALSE needed".

### H4 cvGlmnet: NaN in foldid
```js
cvGlmnet(X,y,{foldid:fid})        // lambdaMin 0.00412, cvm 1.0876 1.0754 1.0062
f2[0]=null; f2[4]=NaN;
cvGlmnet(X,y,{foldid:f2})         // lambdaMin 0.75390 (= lambda[0]), cvm [NaN, NaN, NaN, ...]
```
R: "Error in if (nfolds < 3) ... missing value where TRUE/FALSE needed".

### H5 loglm (data frame): NaN in a factor becomes a level
```js
loglm("Fr ~ A + B + C",{Fr,A,B,C})                       // dev 2.99842 df 7 dim [3,2,2]
// one more row with A NaN (Fr 4):
loglm("Fr ~ A + B + C",{Fr:F2,A:A2,B:B2,C:C2})           // dev 2.99842 df 6 dim [4,2,2] levels 1,2,3,NaN
// the same row with A undefined:                         // df 7 dim [4,2,2] levels 1,2,3,undefined (row counted)
```
R (the row with A = NA): deviance 2.998419, df 7.

### H6 dummyCoef ignores the fit's contrasts
```js
const fS=lm("y ~ g",{y,g},{contrasts:{g:"contr.sum"}});
dummyCoef(fS,{y,g}).g.values                                   // [0, -4.444, -0.444]
dummyCoef(fS,{y,g},{contrasts:{g:"contr.sum"}}).g.values       // [-4.444, -0.444, 4.889] (right)
fS.fitOptions                                                  // {"contrasts":{"g":"contr.sum"}}
```
The cell means are 2, 6, 11.33 around 6.444, so only the second answer is right. The option's doc says to pass the fit's contrasts, but nothing reports the mismatch and the fit has them.

### H7 clmPredict: exclude padding skipped when a weight is 0
```js
// 14 rows, x[6] NaN, naAction "exclude"
clm(..., {weights: all 1})           -> clmPredict(f,{type:"class"}).fit.length 14, null at 6
clm(..., {weights: w[4]=0})          -> length 12, no null, the values after row 4 shifted
```
R (12 rows, x[7] NA, w[5] 0, na.exclude): `predict(f)$fit` has 11 values with an NA (R's own padding is also off by the weight-0 row). rStats.js returns neither a padded vector nor an error.

### H8 btm: a missing player becomes a player
```js
p1[0]=null;  btm({p1,p2,w},{outcome:"w",player1:"p1",player2:"p2"})
// coefficients [0, -0.25751, -0.78137, 17.56607] (..B ..C ..D ..null), separation warning
```
R (`p1[1] <- NA`): coefficients ..B -6.2e-16, ..C -0.2575124, ..D -0.78137, df.residual 8: the contest is dropped. rStats.js has the same three plus a phantom player.

### H9 polrAnova labels
```js
polrAnova(polr("y ~   x",d), polr("y ~ x  +   z",d)).table.Model   // ['x', 'x  +   z']
```

### H10 polr offset option of the wrong length
```js
polr("y ~ x",{y,x},{offset:[...o16, 5, 5]}).coefficients   // { x: 1.73765 }: 18 values for 16 rows, no error
polr("y ~ x",{y,x},{offset:o16.slice(0,10)})                // ERR offset must contain finite values
```

### H11 glmnet multinomial offset length
```js
glmnet(x,lab,{family:"multinomial",offset:[0]})   // fitted, 58 lambdas (30 rows, offset of length 1)
```

### H12 loglm negative frequency
```js
Fr[0] = -3; loglm("Fr ~ A + B + C",{Fr,A,B,C}).deviance   // 26.4795, no error (loglin refuses negative counts)
```
R's loglm: LR 20.03800, df 7, no error either.

## Checked and consistent with R (no finding)
- geeglm: Wald table of `geeAnova` with `log(y)`, a factor and `offset(log(t))` (the refits), coefficients: equal to geepack. Weight-0 rows taken out before the clusters/waves are formed: differs from geepack but is D1266.
- clm and polr with an NA weight (column or vector): the row dropped, coefficients and nobs as R. clm with an NA in `offset()`: the row dropped (nobs 15).
- btm with a NaN or null outcome: the contest dropped, as R. btm with a number other than 0/1 as outcome: an error.
- mleConfint at levels 0.95, 0.99 (exact and spline) as R; at 0.999 NaN where R gives NA too.
- loglm with an NA frequency on a row whose level appears nowhere else: df 6, as R.
- No function changed its inputs (geeglm with its anova, QIC and predict; clm with predict and confint; polr with predict and confint; glmnet with predict and coef; cvGlmnet; loglm; loglin; mle with confint).
- cvGlmnet's fold fits make their own paths and are read at the master lambdas (R's way, per the code's notes); glmnet's NaN in x/newx: errors.

Confirmed findings: 12
