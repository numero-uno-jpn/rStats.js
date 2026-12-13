# Review 1.44.3: mixed models, inference side (lmerAnova, lmerContest, KR, confint, boot)

Scripts and R runs: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/review5/` (t*.mjs, r*.R; data from `data.mjs`, the same
60 rows inlined in `data.R`). R: rstats-oracle-amd64:4.6.2 (lme4, lmerTest, pbkrtest).

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| M1 | src/models/lmerHypotheses.ts:223 (containingTerms), used by typeII (251) and typeIII (345) | The containment rule ("same numeric variables") is not lmerTest's. When the larger term holds a factor with no main effect of its own (`x + f:x`, `h + h:f`, `h + x + h:x:f`), lmerTest does not treat the smaller term as contained, so its Type II and III rows are marginal tests. rStats.js treats it as contained and silently returns other F values. In `h + z + h:x:f` the Type II row of the top term also differs | confirmed | high |
| M2 | src/models/mixedConfint.ts:188 (selectParameters) | A numeric `parm` out of range (0, -1, 99) is skipped without a word, so the result is empty or has missing rows. R stops with "subscript out of bounds" | confirmed | medium |
| M3 | src/models/mixedConfint.ts:614, 541-552 (level not type-checked) | `level: "0.9"` (a string) gives all-NaN Wald limits with no warning, and NaN profile limits with only "NAs detected in profiling". `method: "boot"` with the same string computes ordinary limits (`1 - "0.9"` coerces). R stops with "non-numeric argument to binary operator". confintGlmer has the same problem | confirmed | medium |
| M4 | src/models/kenwardRoger.ts:236 (ddf) | `kenwardRoger(fit).ddf(L)` with L of the wrong width (2 or 5 columns for 4 fixed effects) returns NaN with no error. pbkrtest's get_Lb_ddf stops with "non-conformable arguments" | confirmed | medium |
| M5 | src/models/mixedConfint.ts:208 | `parm` rows come back sorted by position, not in the order given (`parm: [4, 1]` gives `.sig01, x`; R gives `x, .sig01`). Names and values still line up | confirmed | low |
| M6 | src/models/kenwardRoger.ts:97-100 | kenwardRoger returns the cached object itself, so changing `kr.vcovAdj` from outside changes what later calls (and emmeans) get for that fit | confirmed | low |

Checked and found consistent with R (no finding): Type I/II/III tables with no intercept, reordered and nested-numeric
terms (`z + x:z`, `x + z + x:z:f`), aliased columns and fully aliased terms (`x + x2 + f`, `f2` a copy of `f`),
empty cells with treatment, sum and Helmert contrasts, rows dropped for NaN, two random terms with one singular,
`(x || g)`, and `poly(x, 2) * f`. Also checked: multi-model anova (order of the arguments, refit or not, REML mixed
with ML, `(x || g)` within `(x | g)`); glmerAnova of one fit and of glmer + glm; KR ddf and vcovAdj (correlated,
uncorrelated and singular terms, ML fit) against pbkrtest; profile intervals (REML/ML, level 0.9/0.99, `theta_`, names
with signames false, binomial glmer) and Wald intervals; boot intervals (perc/basic/norm, level, parm, rows with NaN)
match R to 4 decimals with the same seed; the seed is reproducible and bootMer leaves later seeded simulations as they
were.

## M1 (lmerHypotheses containment), t4.mjs / t5.mjs / t15.mjs against r2.R / r3.R / r11.R

```js
const fit = lmer("y ~ f:x + x + (1 | g)", d);          // columns (Intercept), x, fb:x, fc:x
lmerSummary(fit).tValue[1] ** 2                          // 21.9895  (t² of x)
lmerAnova(fit, { type: "II" }).F                         // [53.1032, 2.89233]
lmerAnova(fit, { type: "III" }).F                        // [53.3360, 2.89233]
```
R (lmerTest), the same model: Type II and III `x` F = 21.98954 (DenDF 47.0525), `f:x` 2.89233.

More models, F of Type II / Type III (rStats.js, then R):
```
y ~ h + f:h + (1 | g)        h:        1.09946 / 1.09946   R 0.0261362 / 0.0261362
y ~ h + x + h:x:f + (1 | g)  x:        52.8669 / 52.3337   R 11.0702 / 11.0702
                             h:x:f II: 1.46239             R 1.71059
y ~ h + z + h:x:f + (1 | g)  h:x:f II: 9.44318             R 9.77723   (full rank; III agrees: 9.44318)
```
The x*f, f + f:x, z + x:z and poly(x,2)*f tables agree with R. All the observed cases fit this pattern, which is a guess
from R's output and not checked in any source: lmerTest counts A as contained in B only if every variable of A appears
in B coded by contrasts, i.e. B without that variable is also a term of the model (R's `factors` entry 1, not 2).
oracle/lmertest-behaviour.md (section 2, "Containment") states the rule rStats.js follows, so the specification itself
needs correcting. The Type II row of a term contained in nothing (`h:x:f` above) also differs, so lmerTest's Type II
for such a term is not always the marginal identity hypothesis.

## M2 (parm out of range), t12.mjs / t18.mjs against r14.R

```js
confintLmer(fit, { method: "Wald", parm: 99 })   // { names: [], lower: [], upper: [], warnings: [] }
confintLmer(fit, { method: "Wald", parm: 0 })    // same; parm: -1 the same
```
R: `confint(fit, method = "Wald", parm = 99)` gives Error "subscript out of bounds".

## M3 (level as a string), t12.mjs / t18.mjs against r14.R

```js
const fit = lmer("y ~ x + f + (1 | g)", d);
confintLmer(fit, { method: "Wald", level: "0.9" })   // all lower/upper NaN, warnings []
confintLmer(fit, { level: "0.9", parm: ["x"] })     // [NaN, NaN], warnings ["NAs detected in profiling"]
confintLmer(fit, { method: "boot", nsim: 3, seed: 1, level: "0.9" }).lower   // finite limits (computed as 0.9)
```
R: `confint(fit, method = "Wald", level = "0.9", parm = "x")` gives Error "non-numeric argument to binary operator".
(lmerContest checks its level: "level must be a number between 0 and 1".)

## M4 (KR ddf, L of the wrong width), t16.mjs against r12.R

```js
const kr = kenwardRoger(lmer("y ~ x + f + (1 | g)", d));   // 4 fixed effects
kr.ddf([[0, 1]])              // NaN
kr.ddf([[0, 1, 0, 0, 5]])     // NaN
kr.ddf([[0, 1, 0, 0]])        // 47.0009
```
R: `get_Lb_ddf(fit, matrix(c(0,1), 1))` and the 5-column L both give Error "... 'solve': non-conformable arguments".
(rank-deficient L: NaN here, R errors "computationally singular". The TSDoc covers that: "NaN when they cannot be computed".)

## M5 (parm order), t2.mjs / t18.mjs against r1.R / r14.R

```js
confintLmer(fit, { method: "Wald", parm: [4, 1] }).names   // ['.sig01', 'x']   (y ~ x + (1 | g))
confintLmer(fit2, { method: "Wald", parm: [5, 1] }).names  // ['.sig01', '(Intercept)']  (y ~ x + (x | g))
```
R: `confint(fit, method = "Wald", parm = c(4, 1))` gives rows `x`, `.sig01`, and `parm = c(5, 1)` gives `(Intercept)`, `.sig01`.

## M6 (KR cache shared), t18.mjs

```js
const kr = kenwardRoger(fit);
kr.vcovAdj[1][1] = 999;
kenwardRoger(fit).vcovAdj[1][1]   // 999
```

Confirmed findings: 6
