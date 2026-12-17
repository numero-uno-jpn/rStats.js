// es warning translations. Unknown warning text is deliberately left unchanged.
export const esWarnings: Readonly<Record<string, string>> = {
  "timeseries.arima.fixed-parameters": "Algunos parámetros AR se fijaron: se estableció transform.pars = FALSE",
  "optim.glm-fit.non-convergence": "glm.fit: el algoritmo no convergió",
  "optim.glm-fit.probabilities-boundary": "glm.fit: las probabilidades ajustadas fueron numéricamente 0 o 1",
  "optim.glm-fit.rates-zero": "glm.fit: las tasas ajustadas fueron numéricamente 0",
  "models.fisher-scoring.non-convergence": "el método de puntuación de Fisher no convergió",
  "models.newton-raphson.non-convergence": "las iteraciones de Newton-Raphson no convergieron: un coeficiente puede ser infinito",
  "multivariate.lda.collinear": "las variables son colineales",
  "multivariate.kmeans.empty-cluster": "clúster vacío: pruebe con mejores centros iniciales",
  "numerics.non-finite-as-na": "se tratan los valores no finitos como NA",
  "meta.nan-produced": "se produjeron NaN",
  "statistics.zero-standard-deviation": "la desviación estándar es cero",
  "timeseries.dm.negative-variance": "La varianza es negativa. Pruebe varestimator = bartlett. Se continúa con horizonte h=1.",
};
