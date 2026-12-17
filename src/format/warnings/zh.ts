// zh warning translations. Unknown warning text is deliberately left unchanged.
export const zhWarnings: Readonly<Record<string, string>> = {
  "timeseries.arima.fixed-parameters": "部分 AR 参数已固定：已将 transform.pars 设置为 FALSE",
  "optim.glm-fit.non-convergence": "glm.fit：算法未能收敛",
  "optim.glm-fit.probabilities-boundary": "glm.fit：拟合概率在数值上为 0 或 1",
  "optim.glm-fit.rates-zero": "glm.fit：拟合率在数值上为 0",
  "models.fisher-scoring.non-convergence": "Fisher 评分迭代未能收敛",
  "models.newton-raphson.non-convergence": "Newton–Raphson 迭代未能收敛：某个系数可能为无穷大",
  "multivariate.lda.collinear": "变量之间存在共线性",
  "multivariate.kmeans.empty-cluster": "出现空聚类：请尝试更好的初始中心",
  "numerics.non-finite-as-na": "将非有限值视为 NA",
  "meta.nan-produced": "产生了 NaN",
  "statistics.zero-standard-deviation": "标准差为零",
  "timeseries.dm.negative-variance": "方差为负。请尝试 varestimator = bartlett。继续使用预测期 h=1。",
};
