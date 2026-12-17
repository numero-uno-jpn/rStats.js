// pt warning translations. Unknown warning text is deliberately left unchanged.
export const ptWarnings: Readonly<Record<string, string>> = {
  "timeseries.arima.fixed-parameters": "Alguns parâmetros AR foram fixados: transform.pars = FALSE foi definido",
  "optim.glm-fit.non-convergence": "glm.fit: o algoritmo não convergiu",
  "optim.glm-fit.probabilities-boundary": "glm.fit: as probabilidades ajustadas foram numericamente 0 ou 1",
  "optim.glm-fit.rates-zero": "glm.fit: as taxas ajustadas foram numericamente 0",
  "models.fisher-scoring.non-convergence": "o método de pontuação de Fisher não convergiu",
  "models.newton-raphson.non-convergence": "as iterações de Newton–Raphson não convergiram: um coeficiente pode ser infinito",
  "multivariate.lda.collinear": "as variáveis são colineares",
  "multivariate.kmeans.empty-cluster": "cluster vazio: tente centros iniciais melhores",
  "numerics.non-finite-as-na": "valores não finitos são tratados como NA",
  "meta.nan-produced": "foram produzidos NaN",
  "statistics.zero-standard-deviation": "o desvio padrão é zero",
  "timeseries.dm.negative-variance": "A variância é negativa. Tente varestimator = bartlett. Continuando com horizonte h=1.",
};
