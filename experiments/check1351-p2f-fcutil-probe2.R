# 1.35.1 P2f (group fcutil): designed inputs for the kinds of the second comparison of
# experiments/fuzz1351-timeseries-fcutil.R (public calls only): checkresiduals' lag, df and missing values against
# Box.test, accuracy of a training series not longer than its seasonal lag
show <- function(label, expr) {
  w <- character(0)
  r <- withCallingHandlers(
    tryCatch(paste(format(expr, digits = 15), collapse = " "), error = function(e) paste("error:", conditionMessage(e))),
    warning = function(cond) { w <<- c(w, conditionMessage(cond)); invokeRestart("muffleWarning") })
  cat(label, ":", r, if (length(w) > 0) paste("[warnings:", paste(unique(w), collapse = " | "), "]") else "", "\n")
}
cr <- function(x, ...) { out <- utils::capture.output(t <- forecast::checkresiduals(x, plot = FALSE, ...)); c(t$statistic, t$parameter, t$p.value) }
bt <- function(x, lag, fitdf) { t <- Box.test(x, lag = lag, type = "Ljung-Box", fitdf = fitdf); c(t$statistic, t$parameter, t$p.value) }
x5 <- c(-0.21, 0.117, -0.183, NA, -0.21)
x5c <- c(-0.21, 0.117, -0.183, 0.3, -0.21)
x15 <- c(2, -2, 0, NA, 4, 0, -2, -2, -2, -4, 247.26, -4, 0, 4, 0)
x15c <- c(2, -2, 0, 1, 4, 0, -2, -2, -2, -4, 247.26, -4, 0, 4, 0)
xs <- list(x5 = x5, x5c = x5c)
for (nm in names(xs)) {
  x <- xs[[nm]]
  show(paste("checkresiduals", nm, "m 4 df 2"), cr(ts(x, frequency = 4), df = 2))
  for (L in 3:6) show(paste("Box.test", nm, "lag", L, "fitdf 2"), bt(x, L, 2))
  show(paste("Box.test na.omit", nm, "lag 5 fitdf 2"), bt(stats::na.omit(x), 5, 2))
  show(paste("checkresiduals", nm, "df 0.5"), cr(x, df = 0.5))
  show(paste("checkresiduals", nm, "df 0"), cr(x, df = 0))
  show(paste("checkresiduals", nm, "df -1"), cr(x, df = -1))
}
for (d in c(0.5, 1.5, 1.7, 2.5, 3.5)) show(paste("checkresiduals x15c df", d), cr(x15c, df = d))
for (d in 0:4) show(paste("checkresiduals x15c df", d), cr(x15c, df = d))
show("checkresiduals x15 m 12 df 0", cr(ts(x15, frequency = 12), df = 0))
show("checkresiduals x15c m 12 df 0", cr(ts(x15c, frequency = 12), df = 0))
for (L in 2:4) show(paste("Box.test x15 lag", L), bt(x15, L, 0))
show("Box.test na.omit x15 lag 3", bt(stats::na.omit(x15), 3, 0))
show("checkresiduals x15 df 0", cr(x15, df = 0))
show("checkresiduals NA", cr(NA_real_, df = 0))
show("checkresiduals NA df -1", cr(NA_real_, df = -1))
show("checkresiduals 3 values", cr(c(1, -2, 0.5)))
show("checkresiduals 1 value", cr(3))

set.seed(1351302)
y <- round(20 + rnorm(14), 3)
for (fr in c(4, 12)) for (n in c(fr - 1, fr, fr + 1, fr + 2)) {
  tr <- ts(y[1:n], frequency = fr)
  show(paste("accuracy meanf m", fr, "n", n, "MASE"), forecast::accuracy(forecast::meanf(tr, h = 2))[, "MASE"])
  show(paste("accuracy meanf m", fr, "n", n, "with test MASE"), forecast::accuracy(forecast::meanf(tr, h = 2), ts(y[n + 1:2], start = stats::tsp(tr)[2] + 1 / fr, frequency = fr))[, "MASE"])
}
