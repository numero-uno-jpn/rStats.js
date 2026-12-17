// ja warning translations. Unknown warning text is deliberately left unchanged.
export const jaWarnings: Readonly<Record<string, string>> = {
  "timeseries.arima.fixed-parameters": "一部の AR パラメータが固定されたため、transform.pars = FALSE に設定しました",
  "optim.glm-fit.non-convergence": "glm.fit: アルゴリズムが収束しませんでした",
  "optim.glm-fit.probabilities-boundary": "glm.fit: 当てはめ確率が数値的に 0 または 1 になりました",
  "optim.glm-fit.rates-zero": "glm.fit: 当てはめ率が数値的に 0 になりました",
  "models.fisher-scoring.non-convergence": "Fisher スコアリングが収束しませんでした",
  "models.newton-raphson.non-convergence": "Newton–Raphson 法が収束しませんでした。係数が無限大である可能性があります",
  "multivariate.lda.collinear": "変数間に完全な線形従属があります",
  "multivariate.kmeans.empty-cluster": "空のクラスターがあります。初期中心を変更してください",
  "numerics.non-finite-as-na": "有限でない値を NA として扱っています",
  "meta.nan-produced": "NaN が生成されました",
  "statistics.zero-standard-deviation": "標準偏差が 0 です",
  "timeseries.dm.negative-variance": "分散が負です。varestimator = bartlett を試してください。予測期間 h = 1 で続行します",
};
