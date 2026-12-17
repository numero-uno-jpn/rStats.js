// ko warning translations. Unknown warning text is deliberately left unchanged.
export const koWarnings: Readonly<Record<string, string>> = {
  "timeseries.arima.fixed-parameters": "일부 AR 매개변수가 고정되어 transform.pars = FALSE로 설정했습니다",
  "optim.glm-fit.non-convergence": "glm.fit: 알고리즘이 수렴하지 않았습니다",
  "optim.glm-fit.probabilities-boundary": "glm.fit: 적합 확률이 수치상 0 또는 1입니다",
  "optim.glm-fit.rates-zero": "glm.fit: 적합 비율이 수치상 0입니다",
  "models.fisher-scoring.non-convergence": "Fisher 스코어링이 수렴하지 않았습니다",
  "models.newton-raphson.non-convergence": "Newton–Raphson 반복이 수렴하지 않았습니다. 계수가 무한대일 수 있습니다",
  "multivariate.lda.collinear": "변수 간에 다중공선성이 있습니다",
  "multivariate.kmeans.empty-cluster": "빈 군집이 있습니다. 더 나은 초기 중심을 시도하세요",
  "numerics.non-finite-as-na": "유한하지 않은 값을 NA로 처리합니다",
  "meta.nan-produced": "NaN이 생성되었습니다",
  "statistics.zero-standard-deviation": "표준편차가 0입니다",
  "timeseries.dm.negative-variance": "분산이 음수입니다. varestimator = bartlett을 시도하세요. 예측 구간 h=1로 계속합니다",
};
