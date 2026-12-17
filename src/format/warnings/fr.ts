// fr warning translations. Unknown warning text is deliberately left unchanged.
export const frWarnings: Readonly<Record<string, string>> = {
  "timeseries.arima.fixed-parameters": "Certains paramètres AR ont été fixés : transform.pars = FALSE a été défini",
  "optim.glm-fit.non-convergence": "glm.fit : l’algorithme n’a pas convergé",
  "optim.glm-fit.probabilities-boundary": "glm.fit : les probabilités ajustées étaient numériquement égales à 0 ou 1",
  "optim.glm-fit.rates-zero": "glm.fit : les taux ajustés étaient numériquement égaux à 0",
  "models.fisher-scoring.non-convergence": "la méthode des scores de Fisher n’a pas convergé",
  "models.newton-raphson.non-convergence": "les itérations de Newton-Raphson n’ont pas convergé : un coefficient peut être infini",
  "multivariate.lda.collinear": "les variables sont colinéaires",
  "multivariate.kmeans.empty-cluster": "cluster vide : essayez de meilleurs centres initiaux",
  "numerics.non-finite-as-na": "les valeurs non finies sont traitées comme NA",
  "meta.nan-produced": "des NaN ont été produits",
  "statistics.zero-standard-deviation": "l’écart-type est nul",
  "timeseries.dm.negative-variance": "La variance est négative. Essayez varestimator = bartlett. Poursuite avec un horizon h=1.",
};
