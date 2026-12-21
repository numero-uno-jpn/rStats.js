# A1 item 1: forecast 9.1.0's ets on short series with one missing value at chosen places (designed: the place,
# the model, alpha fixed or free), against rStats.js's filter that skips the missing value (D0812, D0957); 9.0.2 warned
# "1 missing value deleted" for a missing value among the first observations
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
cat(toJSON(list(forecast = as.character(packageVersion("forecast")), base = base, fits = out), auto_unbox = TRUE), "\n")
