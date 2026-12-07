# 1.35.1 P2f (group expsmooth): designed inputs for the kinds of the first comparison of
# experiments/fuzz1351-timeseries-expsmooth.R (public calls only): ets with fixed smoothing parameters outside [0, 1],
# nmse, h below 1 in the forecasts, HoltWinters' and croston's parameter checks
show <- function(label, expr) {
  w <- character(0)
  r <- withCallingHandlers(
    tryCatch(paste(format(expr, digits = 15), collapse = " "), error = function(e) paste("error:", conditionMessage(e))),
    warning = function(cond) { w <<- c(w, conditionMessage(cond)); invokeRestart("muffleWarning") })
  cat(label, ":", r, if (length(w) > 0) paste("[warnings:", paste(unique(w), collapse = " | "), "]") else "", "\n")
}
set.seed(1351401)
x <- ts(round(20 + as.vector(stats::filter(rnorm(40), 0.5, "recursive")) + 2 * sin(2 * pi * (1:40) / 4), 3), frequency = 4)
fit_of <- function(f) c(f$method, round(f$par[intersect(c("alpha", "beta", "gamma", "phi"), names(f$par))], 6))
for (a in c(-1, 0, 0.5, 1, 2)) {
  show(paste("ets ANN alpha", a), fit_of(forecast::ets(x, model = "ANN", alpha = a)))
  show(paste("ets ZZZ alpha", a), fit_of(forecast::ets(x, alpha = a)))
}
for (b in c(-1, 0, 0.5, 2)) show(paste("ets AAN alpha 0.5 beta", b), fit_of(forecast::ets(x, model = "AAN", damped = FALSE, alpha = 0.5, beta = b)))
for (p in c(-1, 0, 0.5, 2)) show(paste("ets AAN damped phi", p), fit_of(forecast::ets(x, model = "AAN", damped = TRUE, phi = p)))
for (p in c(0.5, 2)) show(paste("ets AAN damped NULL phi", p), fit_of(forecast::ets(x, model = "AAN", phi = p)))
for (g in c(-1, 0, 0.5, 2)) show(paste("ets AAA gamma", g), fit_of(forecast::ets(x, model = "AAA", damped = FALSE, gamma = g)))
show("ets AAA alpha 0.5 beta 0.5 gamma 0.5", fit_of(forecast::ets(x, model = "AAA", damped = FALSE, alpha = 0.5, beta = 0.5, gamma = 0.5)))
show("ets AAA alpha 0.2 beta 0.5", fit_of(forecast::ets(x, model = "AAA", damped = FALSE, alpha = 0.2, beta = 0.5)))
for (k in c(-1, 0, 0.5, 1, 30, 31)) show(paste("ets nmse", k), forecast::ets(x, model = "ANN", nmse = k)$amse)
show("ets AAA", fit_of(forecast::ets(x, model = "AAA")))
show("ets AAN", fit_of(forecast::ets(x, model = "AAN")))
show("ets MAM", fit_of(forecast::ets(x, model = "MAM")))
f <- forecast::ets(x, model = "ANN")
for (h in c(-1, 0, 0.5, 1.5)) show(paste("forecast.ets h", h), forecast::forecast(f, h = h)$mean)
for (h in c(-1, 0, 0.5, 1.5)) show(paste("ses h", h), forecast::ses(x, h = h)$mean)
for (a in c(-1, 0, 1, 2)) show(paste("ses alpha", a), forecast::ses(x, alpha = a, h = 1)$mean)
for (a in c(-1, 0, 1, 2)) show(paste("HoltWinters alpha", a), forecast::accuracy(stats::fitted(stats::HoltWinters(x, alpha = a))[, 1], x[5:40])[, "ME"])
show("HoltWinters beta 2", stats::HoltWinters(x, beta = 2)$SSE)
show("HoltWinters gamma -1", stats::HoltWinters(x, gamma = -1)$SSE)
for (a in c(-1, 0, 1, 2)) show(paste("croston alpha", a), forecast::croston(ifelse(x < 20, 0, x), alpha = a)$mean[1])
show("MMN forecast", forecast::forecast(forecast::ets(x, model = "MMN"), h = 3, npaths = 100)$lower)
set.seed(2); show("MMN forecast seed 2", forecast::forecast(forecast::ets(x, model = "MMN"), h = 3, npaths = 50)$lower)
set.seed(2); show("MMN forecast seed 2 simulate", forecast::forecast(forecast::ets(x, model = "MMN"), h = 3, npaths = 50, simulate = TRUE)$lower)
