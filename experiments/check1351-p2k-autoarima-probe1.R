# 1.35.1 P2k probe 1: forecast's auto.arima with the levels of its integer options that the covering arrays of
# fuzz1351-timeseries-fcarima left out (negative, fractional, above an integer) and of alpha (test.args) outside (0, 1),
# one option at a time on one series (40 values of frequency 4 with a seasonal wave), stepwise and not. Each line: the
# option, its value, stepwise, then the model (arma), the coefficients (6 digits), the log-likelihood, the warnings, or
# R's error.
x <- c(21.172, 22.517, 20.106, 18.873, 21.649, 22.778, 19.761, 18.299, 21.026, 23.006, 20.468, 18.652, 20.437, 22.381,
  19.918, 17.716, 20.884, 22.663, 20.231, 18.988, 21.592, 23.389, 20.879, 19.204, 21.453, 22.512, 19.738, 18.477, 20.703,
  22.893, 20.615, 18.882, 21.299, 23.172, 20.152, 18.517, 20.926, 22.718, 20.433, 19.011)
y <- ts(x, frequency = 4)
show <- function(label, args) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch({
    f <- do.call(forecast::auto.arima, c(list(y), args))
    paste("arma", paste(f$arma, collapse = " "), "coef", paste(names(f$coef), signif(f$coef, 6), collapse = " "), "loglik", signif(f$loglik, 8))
  }, error = function(e) paste("error:", conditionMessage(e))),
  warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  cat(label, ":", r, if (length(w)) paste("| warnings:", paste(unique(w), collapse = " / ")) else "", "\n")
}
keys <- c("d", "D", "max.p", "max.q", "max.P", "max.Q", "max.order", "max.d", "max.D", "start.p", "start.q", "start.P",
  "start.Q", "nmodels")
for (sw in c(TRUE, FALSE)) {
  show(paste("default stepwise", sw), list(stepwise = sw))
  for (k in keys) for (v in c(-1, 0.5, 1.5, 2.5)) {
    if (k == "nmodels" && !sw) next
    a <- list(stepwise = sw)
    a[[k]] <- v
    show(paste(k, v, "stepwise", sw), a)
  }
  for (v in c(-1, 0, 1, 2)) show(paste("alpha", v, "stepwise", sw), list(stepwise = sw, test.args = list(alpha = v)))
}
