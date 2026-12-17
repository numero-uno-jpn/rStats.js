// en warning translations. Unknown warning text is deliberately left unchanged.
export const enWarnings: Readonly<Record<string, string>> = {
  "timeseries.arima.fixed-parameters": "some AR parameters were fixed: setting transform.pars = FALSE",
  "optim.glm-fit.non-convergence": "glm.fit: algorithm did not converge",
  "optim.glm-fit.probabilities-boundary": "glm.fit: fitted probabilities numerically 0 or 1 occurred",
  "optim.glm-fit.rates-zero": "glm.fit: fitted rates numerically 0 occurred",
  "models.fisher-scoring.non-convergence": "the Fisher scoring did not converge",
  "models.newton-raphson.non-convergence": "the Newton-Raphson iterations did not converge: a coefficient may be infinite",
  "multivariate.lda.collinear": "variables are collinear",
  "multivariate.kmeans.empty-cluster": "empty cluster: try a better set of initial centers",
  "numerics.non-finite-as-na": "treating non-finite values as NA",
  "meta.nan-produced": "NaNs produced",
  "statistics.zero-standard-deviation": "the standard deviation is zero",
  "timeseries.dm.negative-variance": "Variance is negative. Try varestimator = bartlett. Proceeding with horizon h=1.",
};
