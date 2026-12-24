# Second reading: categorical / ordinal models

Scripts are in this folder (t1-t8, v1-v8; c.mjs imports lib/rstats.mjs, h.mjs is my own Newton and numeric Hessian).

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| F1 | models/clmm.ts:324-325 (with mixedStructure.ts:431) | clmm with a single slope term (0 + x | s) and quadrature (abs(nAGQ) > 1) leaves every row with x = 0 out of the likelihood | confirmed | high |
| F2 | models/bradleyterry.ts:309,341 | btm with random effects fails ("separated outcomes") on one contest with a missing outcome or player, or a 0-0 row | confirmed | medium |
| F3 | models/emmOrdinal.ts:189 | emmeans on a polr fit with offset() in the formula crashes (TypeError) | confirmed | medium |
| F4 | models/polr.ts:832-837,1008 | polrSummary gives SE Inf, t 0 (x times 1e-200) or SE 0, t Inf (x times 1e200) without a warning; clmSummary is right | confirmed | medium |
| F5 | models/clmm.ts:966 | clmmPredict(conditional, newdata) returns all NaN, no warning, when the term has a factor slope (f | s) | confirmed | medium |
| F6 | models/tobit.ts:257 | tobitSummary with an aliased column: Wald df counts the aliased coefficient, wrong p | confirmed | medium |
| F7 | models/emmOrdinal.ts:324-329 | emmeans linear.predictor of clm with a location offset and an offset-only scale does not divide the offset by sigma | confirmed | medium |
| F8 | models/clm.ts:968 (TSDoc), docs/guide/03 line 133 | both say cum.prob intervals are on the logit scale; they are Wald on the probability scale and leave [0,1] | confirmed | low |
| S1 | models/polr.ts:1070 (and the fit's absolute steps) | polrConfint profile gives NaN with a warning for covariates times 1e8, 1e12 or 1e±200, or weights 1e-12; clmConfint succeeds on the same data (not silent) | confirmed | low |
| S2 | models/loglin.ts loglmAnova | fits given larger model first: negative deltas, p NaN, no sorting or warning (what R does here I do not know) | suspected | low |
| S3 | models/emmOrdinal.ts:183-190 | emmeans on polr fitted with the offset option uses offset 0 | suspected | low |

## Confirmed

F1. `clmm("y ~ 1 + (0 + x | s)", {y:["a","b","c","a","b","c"], s:["1","1","2","2","3","3"], x:[0,0,1,2,0,-1]}, {nAGQ:5})`
- Out: logLik -1.91. nAGQ 1: -6.59. Expected near -6.59: rows with x = 0 still contribute log P(category) from the thresholds.
- Larger (t1.mjs, n = 120, 24 rows at x = 0): nAGQ 20 reports logLik -67.14; a brute-force integral at those very estimates gives -117.88. Thresholds, beta and SD are all from the wrong likelihood; convergence code 0, no warning.
- Cause: the sparse Z omits zeros, so such a row has A[i].cols empty, and `if (A[i]!.cols.length > 0 ...) groupRows[...]` skips it. Such rows need to add w log P(t = 0) to logLik.
- glmer with the same kind of term looked plausible across nAGQ (v4.mjs); not checked by brute force.

F2. `btm({p1,p2,w1:[...,null],w2:[...,1]}, {player1:"p1",player2:"p2",outcome:["w1","w2"],formula:"~ x[..] + (1|..)",predictors:{x}})` (t2.mjs)
- Out: "btm: PQL failed: the working weights vanish (separated outcomes, no finite estimates)". Without the added row: converges (beta 0.290, sigma 0.508). The same message for an added 0-0 row or a missing player.
- Expected: the row left out, as the fixed-effects path does and as dataUsage and the comments say.
- Cause: fitPql receives all K rows; y = NaN for them (win/n), which poisons the cross products.

F3. `emmeans(polr("y ~ g + offset(o)", e, {levels:{y:["a","b","c"]}}), "g")` with e = {y:[a,a,b,b,c,a,c,c], g:[u,v,...], o:[0,1,0,1,1,0,0,1]}
- Out: TypeError "undefined is not iterable". The same call with clm works.
- Cause: the reference grid is built from m.rhs, from which offset() was removed, so nd[m.offsetColumn] is undefined.

F4. `polr("y ~ x", {y:[a,a,b,b,c,a,c,c], x:[0..7].map(v => v*1e-200)})`, then polrSummary
- Out: [8.80e199, Infinity, 0]. clmSummary: [8.80e199, 4.81e199, 1.83, 0.0675].
- Expected: SE is a representable number and t does not depend on units (differences D0831 and D1279 promise polr is unit-free).
- Cause: polr stores the covariance in the original units (variance about 1e399 overflows) and takes sqrt afterwards. polrConfint wald and polrVcov share it.

F5. `clmmPredict(clmm("y ~ x + (f | s)", d), {newdata:{x:[1,1],s:["s3","s4"],f:["u","v"]}, conditional:true})` (v3.mjs)
- Out: values all NaN, warnings []. Without newdata the same fit gives conditional probabilities.
- Cause: the term's column "fv" is looked up as a newdata column; absent gives NaN. A comment says factor slopes are not supported, but no error or documentation says so.

F6. `tobitSummary(tobit("y ~ x + x2", d))` with x2 = 2x (t3.mjs)
- Out: wald {statistic 35.4207, df 2, p 2.03e-8}. y ~ x: {35.4207, df 1, p 2.66e-9}.
- Expected: df 1, one estimable slope is tested (D1301: "the Wald test of the estimable coefficients"). D0762 (df p-1 without intercept) is a different, documented case.
- Cause: `const df = p - 1` instead of the number of coefficients in `keep`.

F7. `f = clm("y ~ g + offset(o)", d, {scale:"~ offset(so)", ...})`, o = 1, so = 0.7; emmeans(f, ["cut","g"], {mode:"linear.predictor"}) (t6.mjs)
- Out: A, a|b: -1.709. clmPredict linear.predictor at the same point: -1.206. Difference 0.503 = 1 - exp(-0.7).
- Cause: hasScale is pS > 0, false for an offset-only scale; the linear path divides the gradient by sigma but sets `offset = -rows.offset`.
- The latent mode on the same kind of fit also ignores the scale offset (a scale with a term divides by it).

F8. `clmPredict(clm("y ~ x", d), {newdata:{x:[0]}, type:"cum.prob", interval:true}).upr1` gives [[1.13, 1.008, 1]] (v5.mjs). The function's TSDoc and guide 03 say logit-scale limits. The code and the result-type docs are Wald limits (deliberate, as R): the two text places are stale.

## Coverage
Read completely (doc comments mostly skipped in clmm, multinom, loglin, betareg, tobit, bradleyterry): polr, clm, clmCore, clmm, multinom, loglin, betareg, tobit, bradleyterry, emmOrdinal.

Run against independent calculations, agreeing: polr and clm (4 links, weights; nominal + scale; 3 threshold structures; Summary, Vcov, Predict with SE, Anova, Confint profile, Nominal/ScaleTest, Convergence, Slice); clmm scalar intercept with weights and nAGQ 9 (logLik, gradient, SE, conditional predict), clmmAnova; multinom (decay 0 and 0.7, SE, predict, Anova, Summary, Confint); betareg ML with precision model and weights, BC/BR weighted = expanded; tobit with two limits and weights; loglin and loglm against glm poisson; qvcalc against own least squares; btm fixed (score equations), btAbilities; emmeans of clm, polr, clmm in prob, mean.class, exc.prob against the predict functions.

Run but not checked independently: polrConfint wald, betaregPredict quantile/probability, the betaregResiduals types, loglmResiduals values, worstErrors, countsToBinomial (hand), clmm vcov beyond SE.

Not covered: btm PQL estimates and random-effects SE against an independent fit; clmm crossed/correlated-slope terms by brute force; cauchit/probit btm; emmeans latent with rescale.

Confirmed findings: high 1, medium 6, low 2.
