# A1 item 6 (RC4-1): stats::arima fits of test/forecastFromArimaStats.test.ts with their coefficients, sigma2 and
# forecast::forecast's means and intervals to 17 digits, and the same forecasts from fits whose coefficients are fixed
# at those estimates (so that a test can fix the fit and compare the forecast arithmetic tightly)
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
y <- c(112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114, 140)
g <- function(v) sprintf("%.17g", v)
rec <- function(order, level) {
  fit <- arima(y, order = order)
  fc <- forecast(fit, h = 3, level = level)
  fx <- arima(y, order = order, fixed = unname(coef(fit)), transform.pars = FALSE)
  fcx <- forecast(fx, h = 3, level = level)
  list(order = order, coef = g(coef(fit)), names = names(coef(fit)), sigma2 = g(fit$sigma2), loglik = g(fit$loglik),
    mean = g(fc$mean), lower = g(unname(as.matrix(fc$lower))), upper = g(unname(as.matrix(fc$upper))),
    fixed = list(sigma2 = g(fx$sigma2), mean = g(fcx$mean), lower = g(unname(as.matrix(fcx$lower))), upper = g(unname(as.matrix(fcx$upper)))))
}
out <- list(forecast = as.character(packageVersion("forecast")), ar1 = rec(c(1, 0, 0), 95), arima211 = rec(c(2, 1, 1), c(80, 95)))
cat(toJSON(out, auto_unbox = TRUE, pretty = TRUE), "\n")
