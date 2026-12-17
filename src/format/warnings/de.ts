// de warning translations. Unknown warning text is deliberately left unchanged.
export const deWarnings: Readonly<Record<string, string>> = {
  "timeseries.arima.fixed-parameters": "Einige AR-Parameter wurden fixiert: transform.pars = FALSE wurde gesetzt",
  "optim.glm-fit.non-convergence": "glm.fit: Der Algorithmus ist nicht konvergiert",
  "optim.glm-fit.probabilities-boundary": "glm.fit: Die angepassten Wahrscheinlichkeiten waren numerisch 0 oder 1",
  "optim.glm-fit.rates-zero": "glm.fit: Die angepassten Raten waren numerisch 0",
  "models.fisher-scoring.non-convergence": "Das Fisher-Scoring-Verfahren ist nicht konvergiert",
  "models.newton-raphson.non-convergence": "Die Newton-Raphson-Iterationen sind nicht konvergiert: Ein Koeffizient könnte unendlich sein",
  "multivariate.lda.collinear": "Die Variablen sind kollinear",
  "multivariate.kmeans.empty-cluster": "Leerer Cluster: Versuchen Sie bessere Startzentren",
  "numerics.non-finite-as-na": "Nicht endliche Werte werden als NA behandelt",
  "meta.nan-produced": "NaN-Werte wurden erzeugt",
  "statistics.zero-standard-deviation": "Die Standardabweichung ist null",
  "timeseries.dm.negative-variance": "Die Varianz ist negativ. Versuchen Sie varestimator = bartlett. Fortsetzung mit Horizont h=1.",
};
