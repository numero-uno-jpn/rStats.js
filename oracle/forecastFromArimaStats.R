# oracle-platform: amd64
# oracle-image: rstats-oracle-amd64:4.6.2-w147b
# forecast 9.1.0's forecast() of stats::arima fits for test/fixtures/forecastFromArimaStats.json (1.48.0 A1, RC4-1 of
# 1.47.0's review: experiments/w148/a1/02-rc41-arima-17.R): the coefficients, sigma2 and the forecasts' means and
# intervals to 17 digits, and the same from fits whose coefficients are fixed at those estimates
# (transform.pars = FALSE), so that the test fixes the fit and compares forecastFromArima's arithmetic tightly.
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
y <- c(112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114, 140)
g <- function(v) sprintf("%.17g", v)
rec <- function(order, level) {
  fit <- arima(y, order = order)
  fc <- forecast(fit, h = 3, level = level)
  fx <- arima(y, order = order, fixed = unname(coef(fit)), transform.pars = FALSE)
  fcx <- forecast(fx, h = 3, level = level)
  list(order = order, level = level, coef = g(coef(fit)), names = names(coef(fit)), sigma2 = g(fit$sigma2), loglik = g(fit$loglik),
    mean = g(fc$mean), lower = g(unname(as.matrix(fc$lower))), upper = g(unname(as.matrix(fc$upper))),
    fixed = list(sigma2 = g(fx$sigma2), mean = g(fcx$mean), lower = g(unname(as.matrix(fcx$lower))), upper = g(unname(as.matrix(fcx$upper)))))
}
out <- list(forecast = as.character(packageVersion("forecast")), y = y, ar1 = rec(c(1, 0, 0), 95), arima211 = rec(c(2, 1, 1), c(80, 95)))
writeLines(toJSON(out, auto_unbox = TRUE, pretty = TRUE), file.path("/out", "forecastFromArimaStats.json"))
