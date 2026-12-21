# Review 1.44.3: mixed models, the data path (lmer, glmer, structure, predict, simulate)

Scripts: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/review4/ (t*.mjs on dist/mixed.js, r*.R in rstats-oracle-amd64:4.6.2, each passed r-experiment-check).

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| M1 | src/models/mixedSimulate.ts:442, 449 (glmer: 501, 511) | `useU: true` (or `reForm: null`) with `newparams` that has no `theta` (only `sigma`, or `{}`): the fixed part is η̂ itself (Zb̂ not taken off), then `linearPredictor` adds Zb̂ again, so the simulations are centred on Xβ̂ + 2Zb̂ | confirmed | high |
| M2 | src/models/mixedSimulate.ts:130 | simulate's `reForm` matches a column when its name is a substring of the term's text (`lhs.includes(name)`): `~(0+x2\|g)` also selects the term of `x`, which is then conditioned and not drawn; renaming `x` changes the simulations | confirmed | high |
| M3 | src/models/glmerStructure.ts:107-117 with src/models/mixedPredict.ts:278-281 | glmer drops rows with a missing weight or offset *before* the model frame, so data-dependent calls (`scale(x)`, `poly()`, `ns()`) are formed on the rows kept; R forms them on all rows (as this library does for a missing response). The fixed effects differ from R, and glmerPredict forms the call's state from the whole snapshot, so its predictions (with `newdata`, or `reForm: false`) disagree with the fit itself | confirmed | high |
| M4 | src/models/mixedPredict.ts:259 | the length of `newoffset` is checked against newdata's first column, not the number of rows used (`nRows`): a newoffset longer than the rows is accepted silently (extra values ignored) when an unrelated first column has its length, and a correct one is refused when it does not | confirmed | medium |
| M5 | src/models/mixedSimulate.ts:106-131 | simulate's `reForm` is parsed by a regex on the text: `"~ 0"` (with a space; accepted by lmerPredict) and `~(0 + A \| g)` with a factor `A` (columns `Ap`, `Aq`) are the error `reForm does not select a random-effects term in this fit`; R and lmerPredict accept both | confirmed | medium |
| M6 | src/models/mixedPredict.ts:160, 313 | in `newdata`, `undefined` is not treated as missing (the fit and rowValues treat it as missing): a grouping value `undefined` is "new levels detected in newdata: undefined" instead of the NA error (with allowNewLevels it is treated as a new level, which happens to give the same value), and a numeric variable `undefined` is a TypeError instead of NaN for that row | confirmed | low |

## M1

```js
const fit = lmer("y ~ 1 + (1 | g)", { y: [9.8,10.4,10.1,12.3,12.9,12.0,8.1,7.6,8.4], g: ["a","a","a","b","b","b","c","c","c"] });
simulateLmer(fit, { seed: 1, useU: true, newparams: { sigma: 1e-8 } })[0];
```
```
fitted                    10.101 10.101 10.101 12.376 12.376 12.376 8.056 8.056 8.056
useU, sigma 1e-8          10.024 10.024 10.024 14.574 14.574 14.574 5.935 5.935 5.935
reForm null, sigma 1e-8   10.024 ... (same)
useU, theta = fit's       10.101 10.101 10.101 12.376 ... (correct: newTheta takes the other branch)
Gamma log, useU, sigma 1e-6, mean of 200 sims: 6.876 2.794 11.708 2.567  vs fitted 5.716 3.644 7.459 3.493
```
R (`simulate(m, seed=1, use.u=TRUE, newparams=list(sigma=1e-8))`, and `re.form=NULL`): `10.101 10.101 10.101 12.376 12.376 12.376 8.056 8.056 8.056` with the warning "some parameters not specified in setParams()". Cause: `fixedOfFit(..., conditionedAll && newparams?.theta === undefined)` keeps η̂, while the loop uses `design.fixed` only when `newparams === undefined`.

## M2

```js
// y ~ x + x2 + (x + x2 || g), 8 groups of 6; the same data with x renamed u
simulateLmer(f1, { seed: 1, reForm: "~(0+x2|g)" })[0].slice(0, 4);  // names x, x2
simulateLmer(f2, { seed: 1, reForm: "~(0+x2|g)" })[0].slice(0, 4);  // names u, x2
```
```
theta 5.2751 7.4976 6.3660 | 5.2751 7.4976 6.3660
names x, x2: -0.3978 0.0544 0.4951 0.6969
names u, x2: -0.6060 1.0697 2.2764 3.4024
```
R (`simulate(m, seed=1, re.form=~(0+x2|g))` on the x, x2 names): `-0.60602 1.06970 2.27642 3.40242` (= the renamed fit).

## M3

```js
// poisson, 6 groups of 6, x[0] = 100, weights all 1 except w[0] = NaN; yNA: y[0] = null instead
glmer("y ~ scale(x) + (1 | g)", { y, x, g }, { family: "poisson", weights: w }).fixef;
glmerPredict(a, { reForm: false }).fit.slice(0, 3);
glmerPredict(a, { newdata: { x: [1, 2, 3], g: ["g0", "g1", "g2"] } }).fit;
```
```
NaN weight fixef [0.91150, 0.26247]      NA y fixef [1.32104, 2.47082]
pred NaN weight [0.84635, 0.85545, 0.87369]   pred NA y [0.70775, 0.79336, 0.96511]
newdata NaN w   [0.83542, 0.85157, 0.86771]   newdata NA y [0.60481, 0.75683, 0.90886]
```
R (weights with `w[1] <- NA`): fixef `1.321039183 2.470821052`; `predict(a, re.form=NA)[1:3]` `0.7077491313 0.7933621139 0.9651095808`; newdata `0.6048129850 0.7568345623 0.9088561397`. Both the fit (wrong coefficients for the scaled column) and the prediction (state from all rows applied to coefficients from 35 rows) are wrong; the same holds for a missing offset.

## M4

```js
const fit = glmer("y ~ x + (1 | g)", data, { family: "poisson", offset: new Array(20).fill(0) });
glmerPredict(fit, { newdata: { id: ["only"], x: [1, 2], g: ["a", "b"] }, newoffset: [0, 1] });
glmerPredict(fit, { newdata: { id: [1, 2, 3], x: [1, 2], g: ["a", "b"] }, newoffset: [0, 1, 2] });
```
```
ERROR newoffset must have one value per row of newdata
[0.8594631870282545,1.4826443204721673]   (3 offsets for 2 rows accepted; the third ignored)
```

## M5

```js
const fit = lmer("y ~ A + (0 + A | g) + (1 | h)", { y, A, g, h });   // varCorr: g: Ap,Aq ; h: (Intercept)
simulateLmer(fit, { seed: 1, reForm: "~(0 + A | g)" });
lmerPredict(fit, { reForm: "~(0 + A | g)" });
simulateLmer(f1, { seed: 1, reForm: "~ 0" });
```
```
simulate ~(0 + A | g) ERROR reForm does not select a random-effects term in this fit
predict  ~(0 + A | g) [ -0.3883, 1.8956, -0.3883 ]
~0   [ -0.70486, 0.93541 ]
~ 0  ERROR reForm does not select a random-effects term in this fit
```
R's `simulate(m, seed=1, re.form=~0)` gives `-0.7048620 0.9354073` (as `"~0"` here).

## M6

```js
const fit = lmer("y ~ x + (1 | g)", data);
lmerPredict(fit, { newdata: { x: [1, 2], g: ["a", undefined] } });
lmerPredict(fit, { newdata: { x: [1, undefined], g: ["a", "b"] } });
lmer("y ~ x + (1 | g)", { ...data, x: [undefined, 2, ...] }).nObs;
```
```
g undefined  ERROR RangeError new levels detected in newdata: undefined
x undefined  ERROR TypeError variable 'x' was fitted with type "numeric" but type "undefined" was supplied
x null       [10.0510, null]
fit with undefined in x: nObs 8 (treated as missing)
```

Checked without a finding: NA in a fixed variable against a random slope (rows aligned), numeric grouping levels (1e5, 1e-5, 1/3, 1e15, 1e-300) in predict, weight 0 in glmer (same estimates as dropping the rows; nobs, BIC and residuals as R), mutation of frozen inputs by lmer, glmer, predict and simulate (none).

Confirmed findings: 6.
