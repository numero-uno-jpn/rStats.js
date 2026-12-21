# 1.34.0 X3c (experiments/check134-X3c-log.md): the remaining time series functions on degenerate data: arima0 and
# predict on a constant series, a spike, a line and three points; Box-Cox at 0, negative values and constant series
# (BoxCox, InvBoxCox, BoxCox.lambda); diffinv of an empty series, a lag longer than the series, two differences of one
# value; stlm and its forecast, seasadj of mstl, predict.HoltWinters on constant and spiked series; runs.test on one
# value or alternating values; the forecasting helpers rwf (drift on two points), snaive with less than a season,
# holt, hw and stlf on constants, ma with an order longer than the series, fourier with K = frequency / 2, na.interp
# with one value. Each call records R's value, its warnings, or its error (time limit 60 s; printed output to stderr).
suppressPackageStartupMessages({ library(jsonlite); library(forecast); library(tseries) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v) || is.logical(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
cst <- rep(3, 24)
spike <- replace(rep(3, 24), 10, 5)
lin <- as.numeric(1:24)
seas <- rep(c(1, 2, 3, 2), 6)
out <- list(version = R.version.string)
a0 <- function(f) list(coef = unname(f$coef), sigma2 = f$sigma2, loglik = f$loglik, aic = f$aic)
out$arima0 <- list(
  const_ar1 = run(a0(arima0(cst, order = c(1, 0, 0)))),
  const_mean = run(a0(arima0(cst, order = c(0, 0, 0)))),
  spike_ar1 = run(a0(arima0(spike, order = c(1, 0, 0)))),
  line_d1 = run(a0(arima0(lin, order = c(0, 1, 0)))),
  line_ar1 = run(a0(arima0(lin, order = c(1, 0, 0)))),
  three = run(a0(arima0(c(1, 3, 2), order = c(1, 0, 0)))),
  spike_ma1 = run(a0(arima0(spike, order = c(0, 0, 1)))))
pa <- function(p) list(pred = as.vector(p$pred), se = as.vector(p$se))
out$predict <- list(
  arima_spike_ar1 = run(pa(predict(arima(spike, order = c(1, 0, 0)), n.ahead = 3))),
  arima_const_mean = run(pa(predict(arima(cst, order = c(0, 0, 0)), n.ahead = 2))),
  arima_line_d1 = run(pa(predict(arima(lin, order = c(0, 1, 0)), n.ahead = 2))),
  arima0_spike_ar1 = run(pa(predict(arima0(spike, order = c(1, 0, 0)), n.ahead = 3))),
  hw_const = run({ f <- HoltWinters(ts(cst, frequency = 4), alpha = 0.5, beta = FALSE, gamma = FALSE); as.vector(predict(f, 3)) }),
  hw_spike_pi = run({ f <- HoltWinters(spike, alpha = 0.3, beta = FALSE, gamma = FALSE); p <- predict(f, 2, prediction.interval = TRUE); list(fit = as.vector(p[, "fit"]), upr = as.vector(p[, "upr"]), lwr = as.vector(p[, "lwr"])) }))
out$boxcox <- list(
  zero_lambda0 = run(BoxCox(c(0, 1, 2), 0)),
  neg_lambda0 = run(BoxCox(c(-1, 1, 2), 0)),
  neg_lambda_half = run(BoxCox(c(-1, 1, 2), 0.5)),
  lambda1 = run(BoxCox(c(-1, 0, 2), 1)),
  inv_lambda0 = run(InvBoxCox(c(-Inf, 0, 1), 0)),
  inv_out_of_range = run(InvBoxCox(c(-3, 0, 1), 0.5)),
  lambda_const_guerrero = run(BoxCox.lambda(ts(cst, frequency = 4))),
  lambda_const_loglik = run(BoxCox.lambda(ts(cst, frequency = 4), method = "loglik")),
  lambda_zero_value = run(BoxCox.lambda(ts(c(0, 1, 2, 3, 2, 1, 2, 3), frequency = 4))),
  lambda_short = run(BoxCox.lambda(c(1, 2, 3))),
  lambda_two = run(BoxCox.lambda(c(1, 2))),
  lambda_two_periods_loglik = run(BoxCox.lambda(ts(c(0.5, 1, 2, 3, 2, 1, 2, 3), frequency = 4), method = "loglik")),
  lambda_nine_m4 = run(BoxCox.lambda(ts(c(0.5, 1, 2, 3, 2, 1, 2, 3, 4), frequency = 4))))
out$diffinv <- list(
  empty = run(diffinv(numeric(0))),
  empty_xi = run(diffinv(numeric(0), xi = 5)),
  lag_gt_n = run(diffinv(c(1, 2), lag = 3)),
  two_diff_one = run(diffinv(1, differences = 2)),
  two_diff_xi = run(diffinv(c(1, 2), differences = 2, xi = c(3, 4))))
fc <- function(f) list(mean = as.vector(f$mean), lower = as.vector(f$lower), upper = as.vector(f$upper))
out$stlm <- list(
  const = run(fc(forecast(stlm(ts(cst, frequency = 4)), h = 3))),
  seasonal_exact = run(fc(forecast(stlm(ts(seas, frequency = 4)), h = 3))),
  const_arima = run(fc(forecast(stlm(ts(cst, frequency = 4), method = "arima"), h = 3))),
  seasadj_const = run(as.vector(seasadj(mstl(ts(cst, frequency = 4))))),
  seasadj_seasonal = run(as.vector(seasadj(mstl(ts(seas, frequency = 4))))))
rt <- function(t) list(statistic = unname(t$statistic), p = t$p.value)
out$runs <- list(
  one_value = run(rt(runs.test(factor(rep("a", 6), levels = c("a", "b"))))),
  alternating = run(rt(runs.test(factor(rep(c("a", "b"), 4))))),
  two_runs = run(rt(runs.test(factor(rep(c("a", "b"), each = 4))))),
  two_obs = run(rt(runs.test(factor(c("a", "b"))))))
out$helpers <- list(
  rwf_drift_two = run(fc(rwf(c(1, 3), h = 2, drift = TRUE))),
  rwf_drift_const = run(fc(rwf(cst, h = 2, drift = TRUE))),
  naive_const = run(fc(naive(cst, h = 2))),
  snaive_short = run(fc(snaive(ts(c(1, 2, 3), frequency = 4), h = 2))),
  holt_const = run(fc(holt(cst, h = 2))),
  hw_const = run(fc(hw(ts(rep(3, 16), frequency = 4), h = 2))),
  stlf_const = run(fc(stlf(ts(cst, frequency = 4), h = 2))),
  ma_gt_n = run(as.vector(ma(c(1, 2, 3), order = 5))),
  ma_eq_n = run(as.vector(ma(c(1, 2, 3), order = 3))),
  ma_even_two = run(as.vector(ma(c(1, 2, 3, 4), order = 2))),
  fourier_half = run(as.vector(fourier(ts(1:8, frequency = 4), K = 2))),
  fourier_too_big = run(as.vector(fourier(ts(1:8, frequency = 4), K = 3))),
  nainterp_one = run(as.vector(na.interp(c(NA, 2, NA, NA)))),
  nainterp_none = run(as.vector(na.interp(c(1, 2, 3)))),
  nainterp_seasonal_short = run(as.vector(na.interp(ts(c(1, NA, 3, 4, 5, NA, 7), frequency = 4)))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA), "\n")
