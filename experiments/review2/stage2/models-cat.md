# Review: categorical-response models (src/models)

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F1 | polr.ts:641 | `polr` silently ignores every `offset()` not written as `+ offset(name)` | confirmed | high |
| F2 | clmm.ts:962 | `clmmPredict(newdata, conditional)` gives population predictions for a logical grouping factor | confirmed | medium |
| F3 | clm.ts:649-655 | `clm` cannot fit a call in `nominal` (`log(x)`, `factor(k)`, `I()`); `clmNominalTest` gives a NaN row for such a term | confirmed | medium |
| F4 | clmm.ts:966 | conditional prediction on newdata is NaN (factor slope) or throws (`log(t)` slope) | confirmed | medium |
| F5 | polr.ts:932 | `polrPredict(newdata)` throws for a `factor(k)` term | confirmed | medium |
| F6 | emmOrdinal.ts:189 | `emmeans` on a `polr` fit with `offset(o)` in the formula throws a TypeError | confirmed | medium |
| F7 | bradleyterry.ts:309,341 | `btm` with `(1 \| ..)` fails when one contest has a missing outcome or is 0-0 | confirmed | medium |
| F8 | multinom.ts:223,229 | `multinom` overflows the call stack for long data (130,000 rows) | confirmed | medium |
| F9 | tobit.ts:257 | `tobitSummary` Wald df counts aliased coefficients | confirmed | medium |
| F10 | emmOrdinal.ts:324-331 | emmeans linear.predictor: location offset not divided by the scale when `scale` holds only an offset | confirmed | low |
| S1 | loglin.ts:504 | `loglmAnova` does not order the fits: larger model first gives negative df and NaN p (`multinomAnova` sorts; MASS may too) | suspected | low |

## Confirmed
Data for F1, F3, F5, F6, F9: `d={y:[a,b,a,c,b,a,c,b,c,a,c,b], x:1..12, o:[.5,-.2,.9,.1,-.7,.3,.8,-.4,.2,.6,-.9,0], q:[0,1,0,0,1,1,0,1,1,0,0,1]}`, levels a<b<c.

**F1** `polr(f,d).coefficients.x` against `clm(f,d).beta.x` (same model):
- `y ~ x + offset(o)`: 0.20709 / 0.20709 (right)
- `y ~ offset(o) + x`: 0.17308 (= fit without offset) / 0.20709
- `y ~ x + offset(2*o)` (also `offset(log(t))`, `offset(I(o*2))`): 0.17308 / 0.24327
- `y ~ x + offset(o) + offset(q)`: 0.20709 (second dropped) / 0.18070
No warning. Cause: `offsetFormula` is a regex for one `+ offset(identifier)`; `design()` computes `d.offset` for the others and `polrFit` never reads it (polr.ts:765).

**F2** y = a a a b a b a c b b c b b c b c c c a c, x = i%5, b = i>=10 (boolean), `clmm("y ~ x + (1|b)")`; row 10.
ranef FALSE -0.826, TRUE 0.818; `clmmPredict({newdata:{x:[0],b:[true]},conditional:true})` = [0.239,0.416,0.345], identical to the population prediction; the same row without newdata, conditional: [0.122,0.334,0.544] (expected).
Cause: the label is `String(true)` = "true", the fit's levels are "TRUE"/"FALSE"; unmatched levels get 0 silently. Also: a grouping column absent from newdata is skipped without a warning.

**F3** `clm("y ~ 1", d, {nominal:"~ log(x)"})` -> RangeError `object 'x' not found` (same `~ factor(k)`, `~ I(z*2)`; the same terms work in `scale`). `clmNominalTest(clm("y ~ x + log(z)"))` gives NaN row, warning `log(z): object 'z' not found`. Cause: the Theta grid builds `nd["log(x)"]=[0]` and passes it to `predictionMatrix`, which re-evaluates the call and needs `x`.

**F4** `clmm("y ~ x + g + (g|s)")`, `clmmPredict({newdata:{x,g:["q"],s},conditional:true})` -> [NaN,NaN,NaN], no warning (without newdata: [0.48,0.36,0.16]). `(0+log(t)|s)` -> `object 'log(t)' not found`. Cause: the random-effect column is looked up in newdata by its model-matrix name (`nd["gq"]`, `nd["log(t)"]`) instead of being rebuilt.

**F5** `polrPredict(polr("y ~ factor(q)",d), {newdata:{q:[0,1]},type:"probs"})` -> `object 'factor(q)' not found`; clm and multinom predict it. Cause: the factorLevels check lacks multinom's skip for non-name terms.

**F6** `emmeans(polr("y ~ factor(q) + offset(o)",d),"q")` -> `undefined is not iterable`. Cause: `nd[m.offsetColumn]` is read from the reference grid, which has no such column (clm takes the offset through predictionMatrix).

**F7** `btm` with `outcome:["w1","w2"]`, formula `z[..] + (1 | ..)`, 6 players, 15 pairs: fits (sigma 0.64). Adding one row with `w1:NaN` (or `w1:0,w2:0`) -> `btm: PQL failed: the working weights vanish (separated outcomes...)`. A missing outcome should drop the row, as it does without `(1|..)`. Cause: `y`, `n` hold NaN (or 0/0) and `working`/`crossProducts` sum over all K rows; only the glm start drops them. (dfResidual = K - p would also count such rows.)

**F8** `multinom("y ~ x", {y, x})`: n = 100,000 converges; n = 130,000 -> `Maximum call stack size exceeded`. Cause: `Math.hypot(...v)` over a column (polr.ts has a comment on exactly this).

**F9** x = 1..12, y = [0,0,1,2,1.5,3,4,3.5,5,6,5.5,7]: `tobit("y ~ x + x2")` with x2 = 2x: `tobitSummary(...).wald` = {statistic 224.29, df 2}; without x2 the same statistic has df 1. Expected df 1 (one estimable slope; D1301 says the test is of the estimable coefficients). Cause: `df = p - 1` counts the NaN coefficient. (The no-intercept p-1 is the documented D0762.)

**F10** `clm("y ~ g + offset(o)", d, {scale:"~ offset(ls)"})`, `emmeans(..., {mode:"linear.predictor", by:"cut"})`: linfct = 0.97042·θ-row (= 1/σ), offset = -0.03844 = -mean(o). Expected -mean(o)/σ = -0.03730, since η = (θ - xβ - o)/σ. The `latent` mode likewise ignores a scale offset when there are no scale coefficients. Only with offsets of this kind.

## One-line notes (patterns swept separately)
- btm: lengths of contest covariate / outcome columns against player columns are not checked.
- polrPredict: `null` in a newdata offset column is read as 0 (`Number(null)`).
- Doc only: clmPredict's TSDoc says cum.prob intervals are on the logit scale; the code (and R) use Wald limits.

## Checked and found right
- clm: logLik = hand value and zero gradient for 5 links x 4 threshold structures with nominal, scale, weights, offset; vcov = inverse numerical Hessian; profile limits satisfy the LR equation; profile invariant to x*1e±8; nominal/scale test refits with offset = explicit fits; emmeans prob = predict.
- clmm: logLik = own numerical integration for quadrature (nAGQ 10 and -15; Laplace differs only by its approximation).
- betareg: logLik and zero gradient for logit/probit/cloglog/cauchit/loglog x log/identity/sqrt with weights (log mean link fails to start on this data). BC/BR cloglog-loglog asymmetry is documented D0768. A precision `offset()` errors with an odd message (`object 'offset(o)' not found`).
- multinom: logLik and gradient with weights and decay. btm: gradient with draws, home effect, refcat, 3 links. tobit: logLik/gradient with both limits and weights. polr: profile limits invariant to scale; offset option = formula offset. loglin: zero-cell case.

## Coverage
Read: clmCore, clm (all but some option/type blocks of the start), clmm, multinom, loglin, betareg, tobit, bradleyterry, emmOrdinal (code, comments stripped for most); polr (comments stripped; all of it). Ran the fit, predict, summary, confint, anova functions named above. Not covered: clmAnova Type I-III tables against hand values, clmSlice/clmConvergence, ranef condVar, clmm with several terms against integration, disconnected Bradley-Terry players, qvcalc/worstErrors, betareg residual types by hand, separated/degenerate inputs.

Scripts: t1-t12.mjs, repro.mjs, r2.mjs in this folder.

Confirmed: high 1, medium 8, low 1 (suspected: 1 low).
