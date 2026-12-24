# Review: emmeans, emmGrid, emmLinalg, emmRma

Scripts t1.mjs ... t6.mjs in this folder reproduce everything (lib = stage1/lib/rstats.mjs).

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| E1 | models/emmGrid.ts:569, 624 (nullBasisOf :291) | lm/glm with a cell whose rows all have weight 0 (or 0 binomial trials): estimable means are NaN, non-estimable marginal means are reported | confirmed | high |
| E2 | models/emmeans.ts:2213 (emmGrid.ts:612, 1380) | counterfactuals with glm's `offset` option differ from the same model with offset() (the mean offset is used for every observation) | confirmed | high |
| E3 | models/emmGrid.ts:1331 (coxModel, ordinalModel give no rowWeights) | clm, polr, coxph: case weights ignored in the grid's frequencies; proportional/cells/outer means differ from the expanded data | confirmed | high |
| E4 | models/emmeans.ts:2444-2467 (emmGrid.ts:1184) | emtrends on a variable used as factor(x): trend 0, SE 0, no error | confirmed | medium |
| E5 | models/emmeans.ts:1686 | emmTest(joint) throws for del.eff contrasts of a model with offset(): rounding residue in the offsets | confirmed | medium |
| E6 | models/emmeans.ts:675-707 | polynomial contrasts for many levels are garbage (k=40: 8.35 for constant means) | confirmed | medium |
| S1 | models/emmeans.ts:679 | "poly" returns k-1 contrasts; emmeans' help page, from memory, has max.degree = min(6, k-1) | suspected | low |
| S2 | models/emmGrid.ts (mixedModel) | lmer (and glmer) prior weights ignored in grid frequencies while lm/glm sum them | suspected | medium |

## Confirmed

### E1 (high)
Data: y ~ A*B, 2x3 cells, 3 rows each, weights 0 on all rows of (a2,b3).
    emmSummary(emmeans(lm("y ~ A*B", d, {weights: w}), "~A*B")).data.emmean
    -> [NaN, NaN, 4.035, 6.063, NaN, NaN];  "~A" -> [3.892, 8.68]
    same data with those rows removed -> [2.957, 9.125, 4.035, 6.063, 4.684, NaN];  "~A" -> [3.892, NaN]
Expected: identical (a weight-0 row carries no information; D0518 and D1567 state this elsewhere). 8.68 is a mean over a cell without data.
glm gaussian with weights is the same, and so is binomial cbind with s=0,f=0 in one cell: a1b1, a2b1 -> null; "~A" a2 -> 0.982 (dropped row: null). jointTests gives other tables too.
Cause: nullBasisOf(fit.x / fit.model.x) regresses the aliased column on ALL rows of x, weight-0 rows included; there it is not dependent, so the null vector is wrong. Use only the rows of positive weight.

### E2 (high)
40 obs, poisson; A: glm("y ~ g + offset(lt)", {y,g,lt}); B: glm("y ~ g", {y,g}, {offset: lt}); equal coefficients.
    emmSummary(refGrid(fit, {counterfactuals: "g"})).data.rate
    A -> [10.200, 11.312, 5.455, 6.050]
    B -> [ 8.203,  8.203, 4.387, 4.387]
Expected: A = B. Hand: mean over all i of exp(b0 + lt_i) = 10.756, which A's two "g=a" values average to by actual group; the documented quantity is the mean of each observation's own prediction.
Cause: the `offset` argument is stored as its mean (model.staticOffset) and counterfactualGrid adds that to every observation. The mixed-model array offset (emmGrid.ts:724) takes the same path (not run).

### E3 (high)
y in 3 categories, A, B; aggregated rows with counts n versus the expanded rows.
    emmeans(clm("y ~ A + B", agg, {weights: n, levels}), "~A", {weights: "proportional"})  -> [0.06938, 0.27725]
    the same on the expanded data                                                       -> [0.08005, 0.28792]
    refGrid(...).weights: [3,3,3,3] vs [8,4,3,11]
polr: the same numbers. coxph (ties "breslow", identical coefficients): [-0.56702, -0.06704] vs [-0.61064, -0.11066].
Expected: identical; these are case weights and lm/glm grids do sum weights.
Cause: coxModel and ordinalModel set no rowWeights, so freq counts data rows (`model.rowWeights?.[i] ?? 1`). Same for "cells" and "outer".

### E4 (medium)
    emtrends(lm("y ~ g + factor(x)", {x,g,y}), "g", {var: "x"})   // x in 1..4, y about x^2
    -> x.trend [0, 0], SE [0, 0], df 43
Expected: an error (a factor has no slope; the fit's means differ strongly with x).
Cause: factor(x) is a factor grid variable whose levels are numbers, so the `typeof v0.levels[0] !== "number"` check passes, and buildGrid ignores extra.covAt for factors: both grids are the same.

### E5 (medium)
5 groups, o varying: e = emmeans(lm("y ~ g + offset(o)", d), "g")
    emmTest(contrast(e, "del.eff"), {joint: true})
    -> Error "emmTest: linearly dependent rows need null = 0 (and no offsets)"
Expected: F = 12.474 on 4 and 35 df, which "consec", "pairwise" and "eff" give on the same means.
Cause: the contrasts' offsets should cancel to 0 and leave ~1e-17; the test is `Math.abs(o) > 0`. Needs a tolerance relative to the grid's offsets.

### E6 (medium)
Factor with 40 levels, 2 obs each, every group mean exactly 100:
    emmSummary(contrast(emmeans(lm("y ~ g", d), "g"), "poly")).data
    -> "degree 39" estimate 8.35 (SE 4.4e7); k=50: 65.0; k=30: 7.7e-6; k=20 on linear data: 1e-9
Expected: 0 for every degree (orthogonal contrasts of a constant).
Cause: Gram-Schmidt on the raw monomials x^d is numerically dependent from about degree 25. A three-term recurrence (or max degree 6, see S1) avoids it.

## Suspected
- S1: k=8 gives 7 contrasts. Check against R's poly.emmc.
- S2: same data and weights: refGrid(lm).weights [8,3,20,9], refGrid(lmer).weights [8,3,2,9]; so "proportional"/"cells"/"outer" differ between the two. Which one R uses for merMod needs a run in R. glmer cbind trials likewise (not run).

## Swept-pattern notes (read, not run)
- emmSummary: unknown `type` acts as "link"; unknown names in `by` are filtered out silently.
- refGrid: unknown `wtNuis` acts as "proportional"; unknown `lmerDf` mixes Satterthwaite df with the unadjusted covariance; `at: {x: [null]}` is read as 0.
- emmeans: a `weights` vector with NaN or negative entries is accepted.

## Coverage
Read: emmLinalg.ts and emmRma.ts completely (no fault found in them); emmGrid.ts completely except parts of lines 1-60 types; emmeans.ts nearly completely (not read: emmTest's tail, jointTests' last ~20 lines, parts of regrid's doc and emtrends' response branch head); part of emmOrdinal.ts (lines 180-376, not assigned).
Ran: refGrid, emmeans, contrast (poly, eff, del.eff, consec, pairwise), emmSummary, emmTest(joint), jointTests, emtrends; fits lm, glm (gaussian, binomial, poisson), lmer, clm, polr, coxph.
Not covered: hand checks of averaging weights on unbalanced designs and adjustments/one-sided/equivalence p values were judged from the code only; nesting, manova, coxme, emmprep (my one probe failed in rma on a null yi before reaching emmprep), regrid and bias adjustment were not probed; emm plot functions (src/plot) not read; no letters-display function exists in these files.

Confirmed: 3 high, 3 medium, 0 low.
