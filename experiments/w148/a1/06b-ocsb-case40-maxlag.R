# A1 item 1 (06b: maxlag 1 and 2 added): test/fixtures/stl.json's nsdiffs case 40 (13 values, frequency 4), where forecast 9.1.0's
# nsdiffs(test = "ocsb") is 0 (9.0.2 and rStats.js: 1); the stl oracle's log showed 9.1.0's warning "The chosen
# seasonal unit root test encountered an error ..." for one series
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
cap <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  list(value = v, warnings = w)
}
y <- ts(c(2.198271811325559, 0.4871145331717536, -1.4712970888103223, -1.377894398321665, 1.8013246213776672, -0.31136729354746784, 1.544154148651591, 1.0656964129749589, 4.342155006056596, 0.8488802154662136, -0.3543117338341436, 1.3427436173421388, 2.353851272509793), frequency = 4)
o <- function(x, ...) { t <- ocsb.test(x, ...); list(statistic = sprintf("%.17g", t$statistics), critical = sprintf("%.17g", t$critical), lag = t$lag.order) }
res <- list(forecast = as.character(packageVersion("forecast")), ocsb_aic1 = cap(o(y, lag.method = "AIC", maxlag = 1)), ocsb_aic2 = cap(o(y, lag.method = "AIC", maxlag = 2)), n_rows_lag3 = length(y) - 4 - 1 - 3,
  nsdiffs = cap(nsdiffs(y, test = "ocsb")),
  ocsb_default = cap(o(y)),
  ocsb_aic3 = cap(o(y, lag.method = "AIC", maxlag = 3)),
  d1_ocsb_default = cap(o(diff(y, lag = 4))),
  d1_ocsb_aic3 = cap(o(diff(y, lag = 4), lag.method = "AIC", maxlag = 3)))
cat(toJSON(res, auto_unbox = TRUE), "\n")
