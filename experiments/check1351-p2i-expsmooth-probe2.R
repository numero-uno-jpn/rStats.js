# 1.35.1 P2i (group expsmooth): predict.HoltWinters' n.ahead below 1 and fractional (public calls only; run on
# standard input)
show <- function(label, expr) {
  w <- character(0)
  r <- withCallingHandlers(
    tryCatch(paste(format(expr, digits = 15), collapse = " "), error = function(e) paste("error:", conditionMessage(e))),
    warning = function(cond) { w <<- c(w, conditionMessage(cond)); invokeRestart("muffleWarning") })
  cat(label, ":", r, if (length(w) > 0) paste("[warnings:", paste(unique(w), collapse = " | "), "]") else "", "\n")
}
set.seed(1351502)
x <- ts(round(20 + as.vector(stats::filter(rnorm(24), 0.5, "recursive")) + 2 * sin(2 * pi * (1:24) / 4), 3), frequency = 4)
fit <- stats::HoltWinters(x)
for (h in c(-1, 0, 0.5, 1, 1.5, 2.5)) show(paste("n.ahead", h), as.vector(stats::predict(fit, n.ahead = h)))
for (h in c(0, 0.5, 1.5)) show(paste("n.ahead", h, "interval"), as.vector(stats::predict(fit, n.ahead = h, prediction.interval = TRUE)))
# case 288 of experiments/fuzz1351-timeseries-expsmooth.json: R's optimum and its SSE (rStats.js's prediction 24.64662772784697)
y288 <- ts(c(20, 16, 12, 16, 16, 12, 12, 18, 563.78, 22, 18, 22, 22, 26, 22, 22), frequency = 4)
f288 <- stats::HoltWinters(y288)
show("case 288 alpha beta gamma SSE", c(f288$alpha, f288$beta, f288$gamma, f288$SSE))
show("case 288 prediction", as.vector(stats::predict(f288, n.ahead = 1)))
