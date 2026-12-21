# 1.35.1 P2j probe 1: which arima options crash R (a segfault in the covering-array run: method ML, kappa -1, order
# (1, 0, 1), seasonal list(order = c(1, 0, 0), period = -1), fixed). Each case runs in a process of its own (a crash
# aborts R): the line CASE <- "A" ... is put before this file.
set.seed(1)
x <- ts(round(20 + as.vector(stats::filter(rnorm(40), 0.5, "recursive")), 3))
f <- switch(CASE,
  A = function() stats::arima(x, order = c(1, 0, 1), seasonal = list(order = c(1, 0, 0), period = -1)),
  B = function() stats::arima(x, order = c(1, 0, 1), seasonal = list(order = c(1, 0, 0), period = 0)),
  C = function() stats::arima(x, order = c(1, 0, 1), seasonal = list(order = c(1, 0, 0), period = 0.5)),
  D = function() stats::arima(x, order = c(1, 1, 0), kappa = -1),
  E = function() stats::arima(x, order = c(1, 0, 1), kappa = -1, method = "ML"),
  F = function() stats::arima(x, order = c(1, 0, 0), seasonal = list(period = 4)),
  G = function() stats::arima(x, order = c(0, 1, 1), kappa = 0),
  H = function() stats::arima(x, order = c(1, 0, 0), seasonal = list(order = c(0, 0, 0), period = -1)),
  I = function() stats::arima(x, order = c(1, 0, 0), seasonal = list(order = c(0, 1, 0), period = -1)),
  J = function() stats::arima(x, order = c(1, 0, 0), seasonal = list(order = c(0, 0, 1), period = 0.5)))
r <- tryCatch({ v <- f(); paste("coef", paste(signif(v$coef, 8), collapse = " "), "sigma2", signif(v$sigma2, 8), "loglik", signif(v$loglik, 8)) },
  error = function(e) paste("error:", conditionMessage(e)), warning = function(w) paste("warning:", conditionMessage(w)))
cat(CASE, r, "\n")
