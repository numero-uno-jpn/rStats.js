# debug144: review of estimated marginal means (emmeans.ts, emmGrid.ts, emmOrdinal.ts, emmRma.ts, kenwardRoger.ts)

Branch dev/debug-1.44.x, 2026-12-12. Reading only, no file of src changed. Scripts in
`~/.claude/jobs/e76da9c2/tmp/review-emm/` (t1 ... t25), run on `dist/` built from this branch with Node 24.19.0.
No R was run; "R would" below comes from emmeans's help pages and from the code's own comments.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| E1 | src/models/emmGrid.ts:1106 (`factorLevels`, :1006) | The grid's factor levels come from a fresh `modelFrame(data, [name], {})`, without the fit's `levels` option. They are sorted by code point, not in the fit's order. "poly", "consec", "trt.vs.ctrl" (ref 1), "mean_chg" and the row order all use the wrong order. Seen for lm, lmer and clm. | confirmed | high |
| E2 | src/models/emmGrid.ts:748 (mixedModelParts `staticOffset: 0`) | A glmer offset given as an array is dropped from the grid (offset 0). The same fit with `offset(lt)` in the formula, or glm with the same array, uses the mean offset. | confirmed | high |
| E3 | src/models/emmGrid.ts:1242 (glmer `rowsOf` on the grid) | A glmer offset given as a column name (`offset: "lt"`) makes refGrid/emmeans throw "object 'lt' not found". glm accepts the same thing. | confirmed | medium |
| E4 | src/models/emmeans.ts:2146 | emtrends `regrid` other than "response" ("log", "logit", "probit", ...) is accepted and ignored: you get the link-scale trend. | confirmed | high |
| E5 | src/models/emmeans.ts:2181 | emtrends with `regrid: "response"` and `maxDegree` ≥ 2: every estimate, SE and limit is NaN, with no error. With D ≥ 2 the points are t = −1, 0, 1, so `steps(r)[1]` is 0 and the code divides by it. The degree factor is also missing. | confirmed | medium |
| E6 | src/models/emmeans.ts:1034 / :1150 (switch default) | An unknown or wrongly capitalised `adjust` ("Tukey", "tukye") for intervals (emmConfint, infer [true, false]) gives unadjusted limits. The note still says "Conf-level adjustment: Tukey method for 3 estimates". Tests throw for the same value. | confirmed | high |
| E7 | src/models/emmeans.ts:197 | emmeans on a grid silently ignores the refGrid options `at`, `offset`, `regrid`, `df`, `type`, `covReduce`, `lmerDf` and others. Only `nesting` throws (Choice 17). | confirmed | medium |
| E8 | src/models/emmeans.ts:514 (`diff`) and :777 (`famOf`) | contrast "pairwise" on one factor with k levels: k = 100 takes 1.7 s, k = 200 takes 26 s, k = 400 did not finish within 3 min. `diff` rebuilds `unit(j)` for every element, which costs O(k²) per contrast. | confirmed | low |
| E9 | src/models/emmeans.ts:1627 ("(confounded)") | jointTests with the default `showconf: true` on an additive lm of 4-level factors: 4 factors 0.55 s, 5 factors 34 s, 6 factors more than 4 min. With `showconf: false` it takes 19 ms. | confirmed | low |
| E10 | src/models/emmeans.ts:777 (`famOf` → `rowInference(grid)` once per by group) | pairs(emmeans(lm(y ~ A + B), "~ A \| B")) with 5 levels of A: B with 160 levels takes 3.8 s, with 320 levels 71 s. Each by group recomputes the inference of the whole grid. | confirmed | low |
| E11 | src/models/emmeans.ts:2120 | emtrends on a constant covariate (aliased, slope NA) throws "the step 'deltaVar' must be finite and non-zero", although the user gave no deltaVar. NA would be expected. | confirmed | low |
| E12 | src/models/emmGrid.ts:1177 (the counterfactual branch ignores `extra.covAt`) | emtrends with `counterfactuals` throws "'x' is not a variable of the model", which is misleading. | confirmed | low |
| E13 | src/models/emmGrid.ts:1317 | `nuisance` naming a factor that interacts with a kept factor (y ~ A*B, nuisance B) gives no error and no "involvement in interactions" note. emmeans(fit, "A") gives that note for the same averaging. | suspected | medium |

## E1: factor levels in the wrong order (t3, t9, t17)

```js
const d = { y: [1,2,3,4,5,6,7,8,9,12], g: ["lo","lo","mid","mid","hi","hi","lo","mid","hi","lo"], x: [1,...,10] };
const f = lm("y ~ g + x", d, { levels: { g: ["lo","mid","hi"] } });
f.coefNames                                     // (Intercept),gmid,ghi,x
contrast(emmeans(f, "g"), "trt.vs.ctrl")        // contrast: ["lo - hi","mid - hi"]   (fit's control is lo)
contrast(emmeans(f, "g"), "poly")               // linear 0.217, over hi, lo, mid
// lmer(y ~ g + x + (1|s), levels lo,mid,hi): refGrid(f).grid.g = ["hi","lo","mid"], poly linear -1.61 (the true trend lo→hi is about +3)
// clm(r ~ g + x, levels lo,mid,hi):          refGrid(f).grid.g = ["hi","lo","mid"]
```
The estimates for each level are right. Their order is wrong, so every contrast that depends on order gives a wrong
number without a warning.

## E2 / E3: glmer offset (t5, t18)

```js
const fa = glmer("y ~ g + (1|s)", d, { family: "poisson", offset: d.lt });
const fb = glmer("y ~ g + offset(lt) + (1|s)", d, { family: "poisson" });
fa.fixef, fb.fixef                       // identical: [-0.0208, 0.7006]
emmeans(fa,"g") emmean                   // [-0.0208, 0.6798]   (offset 0)
emmeans(fb,"g") emmean                   // [ 1.5067, 2.2073]   (mean offset 1.5275)
refGrid(glm("y ~ g", d, { family: "poisson", offset: lt })).offset   // [1.5275, 1.5275]
glmer("y ~ g + (1|s)", d, { family: "poisson", offset: "lt" }) -> emmeans: ERR object 'lt' not found
```

## E4 / E5: emtrends regrid (t7, t8)

```js
const f = glm("y ~ x", d, { family: "binomial" });
emtrends(f, "~ 1", { var: "x" })                      // 0.18313 (logit)
emtrends(f, "~ 1", { var: "x", regrid: "log" })       // 0.18313   expected d log p/dx = 0.08178
emtrends(f, "~ 1", { var: "x", regrid: "probit" })    // 0.18313
emtrends(f, "~ 1", { var: "x", regrid: "response" })  // 0.04525   (dp/dx 0.04526: right)
// poisson y ~ g * x:
emtrends(f, "~ g", { var: "x", regrid: "response", maxDegree: 2 })  // x.trend [NaN, NaN], SE NaN, no "degree"
```

## E6: unknown adjust for intervals (t19, t20)

```js
const p = pairs(emmeans(lm("y ~ A*B", d), "~ A | B"));
emmConfint(p, { adjust: "none"  })  // lower.CL -1.8805 -2.4197 -1.6856
emmConfint(p, { adjust: "tukey" })  // lower.CL -2.1194 -2.6586 -1.9245
emmConfint(p, { adjust: "Tukey" })  // lower.CL -1.8805 -2.4197 -1.6856 | "Conf-level adjustment: Tukey method for 3 estimates"
emmConfint(p, { adjust: "tukye" })  // lower.CL -1.8805 ...             | "Conf-level adjustment: tukye method for 3 estimates"
emmSummary(p, { adjust: "Tukey" })  // ERR unknown adjustment 'Tukey'   (tests do check)
```

## E7: refGrid options on a grid (t22)

```js
const f = lm("y ~ g + x", d), rg = refGrid(f);
emmeans(f,  "g", { at: { x: [100] } })  // 112.891 112.391 112.174
emmeans(rg, "g", { at: { x: [100] } })  //   6.065   5.565   5.348  (ignored)
emmeans(rg, "g", { offset: 50 })        //   6.065 ...               (fit: 56.065 ...)
emmeans(rg, "g", { regrid: "log" })     //   6.065 ...               (fit: 1.803 ...)
```

## E8 / E9 / E10: calls that take far too long (t13, t24, t25)

```
contrast(emmeans(lm("y ~ g"), "g"), "pairwise"):  k=100 1664 ms, k=200 25656 ms, k=400 > 180 s
jointTests(lm(y ~ A + B + C + D [+ E])), 4 levels each:  showconf false 11 / 19 ms;  true 552 ms / 34431 ms
pairs(emmeans(lm(y ~ A + B), "~ A | B")):  nB=80 284 ms, nB=160 3785 ms, nB=320 70713 ms
```

## E11 / E12 (t11, t16)

```js
lm("y ~ g + x", { ..., x: all 3 })        -> emtrends(f, "g", { var: "x" }): ERR the step 'deltaVar' must be finite and non-zero
emtrends(lm("y ~ g * x", d), "~ g", { var: "x", counterfactuals: "g" }) -> ERR 'x' is not a variable of the model
```

## Checked, no problem found

- Grid rows after dropped rows: naAction "omit" and "exclude", NaN in the response, a covariate or a factor, weight 0
  (for lm, glm and lmer). The covariate means and the frequencies use the rows of the fit. Rows with weight 0 are
  counted in the means, as in R's model frame. Frequencies are weighted.
- Empty cells and rank deficiency (y ~ A*B + x with a missing cell): NA in the grid, in emmeans, pairs, emtrends, glm
  type "response" and jointTests ("e" note). A constant covariate at another `at` value gives NA (lm, glm, lmer).
- The fit, the options and the grid are not changed (deeply frozen inputs). Two calls on the same fit, or on the same
  grid, give identical results (lm, glm, lmer).
- crossAdjust rejects unknown methods. poly contrasts stay orthogonal up to 26 levels.

Confirmed findings: 12.
