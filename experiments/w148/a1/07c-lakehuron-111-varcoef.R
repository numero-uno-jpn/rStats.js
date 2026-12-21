# A1 item 1 (07c): forecast 9.1.0's auto.arima prints LakeHuron's ARIMA(1,1,1) as Inf (07b, also outside the stepwise
# path) while Arima fits it (07). Hypothesis: the fit's coefficient covariance (var.coef) is not usable (NaN or a
# negative variance); its diagonal, its eigenvalues and the fit's convergence code, by CSS-ML and by ML
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
g <- function(v) sprintf("%.17g", v)
res <- list(forecast = as.character(packageVersion("forecast")))
for (meth in c("CSS-ML", "ML")) {
  f <- Arima(LakeHuron, order = c(1, 1, 1), method = meth)
  res[[meth]] <- list(varcoef = g(as.numeric(f$var.coef)), eigen = g(eigen(f$var.coef, symmetric = TRUE, only.values = TRUE)$values),
    code = f$code, nobs = f$nobs, aicc = g(f$aicc))
}
cat(toJSON(res, auto_unbox = TRUE), "\n")
