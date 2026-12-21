# A1 item 1: forecast 9.1.0's auto.arima on LakeHuron prints ARIMA(1,1,1) as Inf (rStats.js: 221.057); the fit of that
# model by Arima (as auto.arima: CSS-ML, no drift), its coefficients, AICc and the moduli of its AR and MA roots
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
g <- function(v) sprintf("%.17g", v)
res <- list(forecast = as.character(packageVersion("forecast")))
for (meth in c("CSS-ML", "ML")) {
  f <- Arima(LakeHuron, order = c(1, 1, 1), method = meth)
  res[[meth]] <- list(coef = g(coef(f)), aicc = g(f$aicc), loglik = g(f$loglik), sigma2 = g(f$sigma2),
    arRoot = g(Mod(polyroot(c(1, -coef(f)["ar1"])))), maRoot = g(Mod(polyroot(c(1, coef(f)["ma1"])))))
}
cat(toJSON(res, auto_unbox = TRUE), "\n")
