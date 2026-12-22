# A1 item 1: the warning and error texts of forecast that rStats.js gives (src/timeseries/ets.ts, autoArima.ts,
# forecastArima.ts, forecastUtils.ts, stl.ts, forecastSimple.ts), each triggered by a designed call, on forecast 9.1.0
# and 9.0.2 (9.1.0 restyled some: experiments/fuzz1351-timeseries-urtest.json)
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
cap <- function(expr) {
  w <- character(0)
  e <- withCallingHandlers(tryCatch({ force(expr); NULL }, error = function(e) conditionMessage(e)),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  list(warnings = w, error = e)
}
set.seed(1)
x48 <- 10 + cumsum(rnorm(48)) / 4 + rep(c(1, -1, 2, -2), 12)
xs <- 10 + sin(1:60 / 3) + rnorm(60) / 10
out <- list(
  forecast = as.character(packageVersion("forecast")),
  ets_freq25 = cap(ets(ts(xs, frequency = 25))),
  ets_forbidden = cap(ets(ts(x48, frequency = 4), model = "AAM", restrict = TRUE)),
  ets_nonseasonal = cap(ets(x48, model = "ANA")),
  ets_damping = cap(ets(c(3, 4, 5), damped = TRUE)),
  ets_horizon = cap(forecast(ets(x48, model = "ANN"), h = 0)),
  auto_one = cap(auto.arima(5)),
  auto_D2 = cap(auto.arima(ts(x48, frequency = 4), D = 2)),
  auto_d2D1 = cap(auto.arima(ts(x48, frequency = 4), d = 2, D = 1)),
  auto_guerrero = cap(auto.arima(ts(x48 - 12, frequency = 4), lambda = "auto")),
  auto_alpha = cap(auto.arima(x48, alpha = 0.5)),
  boxcox_guerrero = cap(BoxCox.lambda(ts(x48 - 12, frequency = 4))),
  ndiffs_alpha = cap(ndiffs(x48, alpha = 0.001)),
  nsdiffs_freq1 = cap(nsdiffs(x48)),
  nsdiffs_freq05 = cap(nsdiffs(ts(x48, frequency = 0.5))),
  ocsb_freq1 = cap(ocsb.test(x48)),
  fourier_K = cap(fourier(ts(x48, frequency = 4), K = 3)),
  dm_negative = cap(dm.test(c(1, -1, 1, -1, 1, -1, 1, -1, 1, -1), c(0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5), h = 3)),
  dm_zero = cap(dm.test(rep(1, 10), rep(1, 10))),
  holt_one = cap(holt(5)),
  holt_damped_simple = cap(holt(x48, damped = TRUE, initial = "simple")),
  thetaf_na = cap(thetaf(c(NA, NA, x48[3:48]))),
  ses_na = cap(ses(c(NA, x48[2:48]))),
  ets_na = cap(ets(c(x48[1:2], NA, x48[4:48])))
)
cat(toJSON(out, auto_unbox = TRUE, null = "null"), "\n")
