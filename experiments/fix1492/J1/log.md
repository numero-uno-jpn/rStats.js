# Block J1 (emm and lm items of experiments/review3/), in order of time

Base 9c4d1c390. Tests: test/fix1492-review-emm.test.ts (new), test/fix1492-review-formula.test.ts (added to).

## emm
- E1 fixed: contrastTransform back-transforms with the base of the response's logarithm (EmmTransform.logBase). summary,
  confint, regrid of pairs, emmPlotData and contrasts of contrasts all use that transformation; tested. emtrends and
  jointTests make no ratios.
- E2 fixed: lmer/glmer prior weights are the grid's rowWeights (glmer: structure.weights, so cbind trials count, as
  glm). Also changes counterfactual group weights of weighted lmer/glmer fits (as lm/glm, D1046). emmipData/emmPlotData
  take the grid, tested for lmer.
- E3 fixed: coxme weights from formulaParts (array or column name) at the fit's rows.
- E4 fixed: R experiment 01-ordinal-offset (R adds offset to theta - x beta, contrary to its own `at`; not copied).
  Probability modes still leave the offset out (D1549, deliberate).
- E5 fixed: R experiment 02-family-by-null: R changes tukey to sidak with a note. rStats.js does it when a family joins
  rows of several combinations of the grid's by variables.
- E6 fixed: error, as emmeans' with a grid (by and showconf stay).
- E7 fixed: error. (covReduce, covKeep given with counterfactuals are still ignored where they concern only averaged
  variables: not looked at further.)
- E8 fixed: log(y, b) and log(y, base = b) with a number or exp(number). A base given by a name is still not recognised.
- E9 no change: with covReduce = z ~ x the user asks z to depend on x, and the difference quotient along that dependence
  (bx + bz dz/dx) is a defensible reading; the help does not say which. Open for the user.

## lm
- L1 fixed: grand mean not added to tables that sum the first factor term of a fit without intercept. y ~ x + g - 1
  (numeric first) has no group-mean reading; the same rule is applied to it.
- L2 fixed for drop1/step/stepAIC (marginalDesign in formulaPredict.ts; models with an intercept take the old path).
  Anova type II NOT changed: first tried (same function, order-independent table), but test/carAnova.test.ts case 22
  (y ~ A + B - 1, car's values: A with 3 df) contradicts it; reverted. Open for the user: drop1 and Anova II now differ
  for such a fit. lmerStep's elimination of fixed terms was not looked at.
- L3 fixed. L13 fixed (error).
- L4 fixed in design() (fit time only): lm, glm and every fit on design(). coxph already honoured it.
- L5 fixed (lm). glm already adds the offsets' difference; lmerAnova requires equal offsets.
- L6 NOT changed. R confirmed (03-lm-zero-intercept: extractAIC 6, 4.70 against 2, 2.68). The change (n = rows of
  positive weight) was tried and reverted: test/step.test.ts compares with R on weight-0 data (lm_weights0,
  lm_weights0_stay, lm_weights0_forward, poisson_weights0, drop1_lm_w0, drop1_lm_w0_F, extractAIC) and D0750 records it
  as kept on purpose. Open for the user.
- L7 fixed: predictionMatrix retries with the fit's levels for factor calls; a value not among them: "has new level".
- L11 fixed (model frame and rowValues). Outside this block: coxph and survreg with "" in a weights column named by a
  string stop with "Invalid weights, must be >0" (survivalFormula): not touched.
- L12 fixed (error).
- L8, L9, L10: fixed before (8078f56de), left.
