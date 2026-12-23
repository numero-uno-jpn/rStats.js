- lmer: with a covariate of a unit far from 1 or a minimum on the boundary it could return a local minimum (random
  slope: deviance 53.32 for 52.03; nested terms 37.20 for 36.84; 5-row ML fit, and lmerAnova's ML refit, -2 logL 27.16
  for 21.94). Further starts are tried and the lowest point is kept.
- glmer: the result depended on the unit of a random-slope covariate (logLik -129.31 "singular" or an error for
  -105.24); a minimum behind a barrier from theta = 0 was missed (theta 0 for 0.0585). Further starts.
- glmer: a binomial identity-link row of weight 0 with a mean outside [0, 1] failed the fit; it is ignored.
- simulateGlmer, bootMerGlmer, confintGlmer (boot): prior weights were ignored for Gamma and gaussian; the dispersion
  of row i is now sigma^2 / w_i, and a row of weight 0 is NaN.
- bootMerLmer, bootMerGlmer: a row of weight 0 failed per-row statistics in every replicate (parametric).
- confintLmer, confintGlmer (profile): limits too narrow at a fitted correlation of ±1.
- lmerSummary and the others with Satterthwaite's df: wrong, NaN or an error for a response near 1e-80 and below.
- ranova, lmerStep: the linear model's log-likelihood was NaN/-Inf near 1e-170 and 1e155 (p-values 1 or 0).
- lmerStep: the returned model lost naAction and the data object (predictions misaligned, lmerAnova with the starting
  fit an error).
- lmer, glmer: a call in a random-effects term that the fixed part did not have, (I(x^2)|g), (1|factor(g)), was
  "object not found".
- moderatedMediation (monteCarlo): a boolean moderator gave index 0; X:M, I(M^2) and other terms were silently left
  out; logistic models returned link-scale products. Now right for booleans, an error otherwise.
- simSlopes, johnsonNeyman: covariates interacting with the predictor were taken at 0; now at their means. A weighted
  fit's moderator values are the weighted mean and SD.
- balTab, weightSummary: wrong variance ratio or NaN ESS for weights near 1e±160 and beyond; balTab took negative or
  missing weights.
- trimWeights (count): with a NaN weight the cap depended on its position; now R's.
- mediate: a model fitted with intercept: false was refused.
- tableOneSmd: a NaN or null group was an error without levels.group; the unit is left out.
