# oracle-platform: amd64
# oracle-image: rstats-oracle-amd64:4.6.2-w147b
# forecast 9.1.0's ets on a short series with one missing value at chosen places (none, 2, 3, 12), for the models ANN,
# AAN and MNN with alpha fixed at 0.3 or free, for test/fixtures/etsMissing.json (1.48.0 A1; the experiment
# experiments/w148/a1/03-ets-na-91.R): R's estimates, log-likelihood, fitted values and forecasts, against which
# test/etsMissing.test.ts checks D0957 (where 9.0.2 warned "1 missing value deleted") and D1557 (R's multiplicative
# log-likelihood adds -log|yhat| at a missing time).
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
g <- function(v) sprintf("%.17g", v)
base <- c(20, 18, 17, 14, 22, 26, 24, 20, 19, 21, 23, 24, 26, 25, 22, 21, 20, 18, 19, 17)
rec <- function(where, model, alpha) {
  y <- base; if (where > 0) y[where] <- NA
  w <- character(0)
  fit <- withCallingHandlers(tryCatch(
    if (is.na(alpha)) ets(y, model = model, damped = FALSE) else ets(y, model = model, alpha = alpha, damped = FALSE),
    error = function(e) conditionMessage(e)), warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  if (is.character(fit)) return(list(where = where, model = model, alpha = alpha, error = fit, warnings = w))
  list(where = where, model = model, alpha = alpha, par = g(fit$par), parNames = names(fit$par), loglik = g(fit$loglik),
    sigma2 = g(fit$sigma2), n = length(fit$x), nobs = sum(!is.na(fit$x)), fitted = g(as.numeric(fitted(fit))),
    states1 = g(as.numeric(fit$states[1, ])), mean = g(as.numeric(forecast(fit, h = 2)$mean)), warnings = w)
}
out <- list()
for (where in c(0, 2, 3, 12)) for (model in c("ANN", "AAN", "MNN")) for (alpha in c(0.3, NA)) out[[length(out) + 1]] <- rec(where, model, alpha)
writeLines(toJSON(list(forecast = as.character(packageVersion("forecast")), base = base, fits = out), auto_unbox = TRUE), file.path("/out", "etsMissing.json"))
