# Block J1 changelog lines

- contrast/pairs/emmSummary/emmConfint/regrid/emmPlotData: contrasts of a log2(y) or log10(y) model on the response scale were back-transformed with exp (0.95331 where the ratio of the means is 0.89574); now 2^d and 10^d.
- emmeans/refGrid/emmipData: the frequencies of lmer and glmer grids counted rows, not weights ("proportional", "outer", "cells", wtNuis; counterfactual groups); now the summed prior weights, as lm and glm.
- emmeans/refGrid: the same for coxme case weights.
- refGrid/emmeans/emmipData of clm, clmm, polr: `offset` had the wrong sign in mode linear.predictor, lost `rescale` in latent, and was ignored with a scale model; now it replaces the model's offset in eta = theta - x beta - o.
- emmSummary/emmConfint: tukey over families joining several sets of pairwise comparisons (by: null) used the family of one set; now sidak with R's note.
- jointTests: grid options given with a grid were ignored; now an error.
- refGrid/emmeans with counterfactuals: `at` of other variables was ignored; now an error.
- emmSummary: log(y, 10), log(y, b) on type "response" returned log-scale values; now back-transformed (and contrasts are ratios).
- modelTables (means, no intercept): the grand mean was added twice (14.3125 for a group mean of 6.625).
- drop1/step/stepAIC without an intercept: dropping the first factor tested the later factor's contrast columns (h: F 4.595, RSS 64.393); now the formula without the term (F 0.1223, RSS 25.953).
- lm formulas: a logical compared with "TRUE"/"FALSE" was never equal.
- lm/glm (and other design-based fits): `levels` of a column did not reach factor(g) or I(g == "a").
- anova (lm): an F test for models with other offset() terms that are not nested; now NaN.
- predict/glmPredict/emmeans: factor(g) with a level only in dropped rows stopped with a wrong error.
- lm/glm/lmer/glmer: "" in a weights column given by name was a TypeError; now the row is dropped.
- poly(x, z, 2, raw = TRUE) fitted one row; now an error.
- factor(g) < "b" compared text; now an error.
