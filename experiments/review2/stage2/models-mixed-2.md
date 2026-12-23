# Review: mixed-model follower functions (lib/src/models/)

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F1 | mixedConfint.ts:131, 237 | lmer profile limits are wrong (too narrow) when the fitted correlation is ±1 (singular fit) | confirmed | high |
| F2 | lmerAnova.ts:253 | lmerAnova of REML fits: the ML refit can stop in a local minimum at theta 0; wrong logLik, AIC, Chisq, p | confirmed | medium |
| F3 | lmerHypotheses.ts:235-244 | type II: a term of numeric / full-dummy variables with no margins (`x:z`, `A:x`) counts as contained in an unrelated factor, so it is not adjusted for it | confirmed by the definition of type II; lmerTest may do the same | medium |
| F4 | mixedStructure / mixedPredict (fit stage) | a call in a random-effects term (`(I(x^2)|g)`, `(0+factor(c)|g)`, `(1|factor(g))`) is "object not found" unless the fixed part has the same call | confirmed | medium |
| F5 | lmerStep.ts:88, 95 | each refit wraps the offset again: final formula `offset(offset(offset(offset(z))))` | confirmed | low |

## F1 (high)
    g = 8 groups g0..g7 of 5 rows; x = 0..4 in each
    y = [0.75,2.22,2.58,2.48,3.35,0.8,-0.06,4.18,3.29,2.67,2.77,1.74,3.43,5.46,4.62,2.77,3.63,3.29,3.7,1.13,1.1,0.39,2.13,0.74,3.37,6.31,3.63,4.6,4.98,5.74,0.77,1.73,1.23,0.84,3.76,1.77,3.04,2.1,1.02,2.81]
    confintLmer(lmer("y ~ x + (x|g)", {y,x,g}))     // fitted cor -1, no warning

| parameter | returned | correct limit |
|---|---|---|
| .sig02 upper | 0.4648 | 0.5516 |
| .sigma lower | 0.8653 | 0.8412 |
| x | [0.0678, 0.6075] | [0.0543, 0.6210] |

Why: direct ML likelihood (own code, d3.mjs) and the library's own offset refit agree. `lmer("y ~ 1 + (x|g)", d, {REML:false, offset: 0.06778*x})` raises the deviance by only 3.552 over the ML fit, not 3.841, so that value is inside the interval (j.mjs).
Also seen on other data (6 groups of 4, d2.mjs `nearzero`; seed 3 of d3.mjs, upper .sig02 0.4054 for 0.4256). Roots are exact (|d| < 1e-5) for non-singular fits, weights, offsets and zero variance. Two glmer singular fits were also exact.
Cause (read, not patched): a nuisance correlation starts at atanh(±(1-1e-12)) ≈ ∓14, where d tanh ≈ 2e-12, so the gradient is 0 and the minimiser never moves it. `profileAt` releases only standard deviations at 0 from the boundary (l.237), not correlations at ±1.

## F2 (medium)
    d = {y:[3.38,-10.12,-9.39,4.76,5.28], x:[5.4,3.5,2.6,8.7,6], g:["g0","g1","g1","g2","g2"]}
    lmerAnova([lmer("y ~ 1 + (1|g)",d), lmer("y ~ x + (1|g)",d)])
    // -2 logLik of model 2 = 27.160, Chisq 0
Expected -2 logLik 21.944 (direct likelihood at sd 7.009, sigma 0.265), so Chisq about 5.2 higher. A second case (y [0.6,-0.7,-0.91,-2.04,-1.23], x [5.9,5,6.6,4.1,2.1], same g) gives 11.218 for 9.794 (h.mjs).
Cause: `refitLogLik` calls lmerWithCriterion without the start theta. confintLmer passes `internals.theta` for exactly this reason. D0553 documents "the exact ML optimum". `lmer(..., {REML:false})` itself also returns theta 0 here (fitting reviewer's area).
Both cases are tiny (5 rows).

## F3 (medium)
    lmer("y ~ B + x:z + (1|g)", d); lmerAnova(fit, {type})       // data: f.mjs + z = (i%7)+1, script f4.mjs
    type I (x:z last)  x:z F = 6.20835
    type III           x:z F = 6.20835
    type II            x:z F = 5.00336
x:z is one column and B involves neither x nor z, so type II must adjust x:z for B, i.e. equal t² of its coefficient (6.208). The same for `y ~ A:x + B`: II 6.076, against I, III and lmerContest on the three A:x columns 5.840.
Cause: `contrasted` keeps only variables coded 1; x and z are coded 2 here, so the list is empty, and every factor B then "contains" the term (empty subset, equal empty numeric set). The numeric set should come from all the term's variables.

## F4 (medium, a wrong error)
    lmer("y ~ x + (I(x^2)|g)", {y,x,g})        // Error: object 'I(x^2)' not found
    lmer("y ~ x + (1|factor(g))", {y,x,g})     // Error: object 'factor(g)' not found
`(scale(x)|g)` works when `scale(x)` is also in the fixed part, and `(factor(c)|g)` with factor(c) there. D0451 says these calls are supported in mixed models. This belongs to the fitting reviewer.

## F5 (low)
    lmerStep(lmer("y ~ A + x + z + offset(z) + (x|g) + (1|g:C)", d)).formula
    // "y ~ A + x + offset(offset(offset(offset(z)))) + (1 | g)"
Numbers and predictions equal the explicit fit's. Only the returned formula string is wrong: `offsetVariables` already returns "offset(z)" and l.88 wraps it again.

## Patterns swept elsewhere (one line each)
- refitLmer (internal, used by bootMerLmer): y of another length is not checked.
- lmerPredict/glmerPredict: `offset(col)` in newdata is read through `Number(v)` (a string "" would be 0).

## Coverage
Read completely: mixedPredict, mixedSimulate, mixedBoot (code; doc comments stripped), mixedConfint, mixedControl, mixedSubset, lmerTest (code to the end of lmerContest), lmerStep (except the first 50 lines, piecesOf), lmerAnova, lmerHypotheses, kenwardRoger, glmerAnova, glmerSummary (the last nine with comment lines stripped).

Ran and found no fault:
- predict: formula offsets (expressions, two, with an offset option as array or column), poly/scale/factor, slopes, ||, nesting, partial reForm, new and missing levels
- simulate and bootstrap: weights, offsets, naAction, response transforms, factor and cbind responses, refit against explicit fit
- Kenward-Roger se and df against an independent implementation (matches to 1e-11); Satterthwaite likewise on a non-singular crossed fit
- type I/II/III with interactions, covariates, empty cells, other contrasts (apart from F3)
- ranova and lmerStep refits (weights, offset, subset, contrasts, levels, rows)

Not covered: confint boot intervals against an independent bootstrap; glmerAnova and glmerSummary numerics (read only); lsMeans beyond one call; mixedControl options beyond reading; extreme scales.

Confirmed: high 1, medium 3, low 1.
