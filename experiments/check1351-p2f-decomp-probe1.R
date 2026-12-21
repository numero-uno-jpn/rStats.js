# 1.35.1 P2f: designed inputs for the kinds of the first run of experiments/fuzz1351-timeseries-decomp.R (public calls
# only): mstl's shortest seasonal series, stl's windows below 1 and jumps of 0, mstl of a series near 1e300 and the same
# series divided by 1e300, decompose of short series
show <- function(label, expr) {
  r <- tryCatch(paste(format(expr, digits = 15), collapse = " "), error = function(e) paste("error:", conditionMessage(e)))
  cat(label, ":", r, "\n")
}
set.seed(1351201)
for (m in c(4, 12)) for (n in c(2 * m - 2, 2 * m - 1, 2 * m, 2 * m + 1)) {
  x <- round(rnorm(n) + sin(2 * pi * seq_len(n) / m), 3)
  show(paste("mstl m", m, "n", n, "columns"), colnames(forecast::mstl(ts(x, frequency = m))))
  show(paste("decompose m", m, "n", n, "figure"), decompose(ts(x, frequency = m))$figure)
}
y <- round(rnorm(24) + sin(2 * pi * seq_len(24) / 4), 3)
yt <- ts(y, frequency = 4)
show("stl s.window 7 trend", stl(yt, 7)$time.series[1:4, "trend"])
show("stl s.window 0 trend", stl(yt, 0)$time.series[1:4, "trend"])
show("stl s.window 1 trend", stl(yt, 1)$time.series[1:4, "trend"])
show("stl t.window 0 trend", stl(yt, 7, t.window = 0)$time.series[1:4, "trend"])
show("stl t.window 1 trend", stl(yt, 7, t.window = 1)$time.series[1:4, "trend"])
show("stl l.window 0 trend", stl(yt, 7, l.window = 0)$time.series[1:4, "trend"])
show("stl l.window 1 trend", stl(yt, 7, l.window = 1)$time.series[1:4, "trend"])
show("stl s.jump 0 trend", stl(yt, 7, s.jump = 0)$time.series[1:4, "trend"])
show("stl s.jump 1 trend", stl(yt, 7, s.jump = 1)$time.series[1:4, "trend"])
show("stl t.jump 0 trend", stl(yt, 7, t.jump = 0)$time.series[1:4, "trend"])
show("stl t.jump 1 trend", stl(yt, 7, t.jump = 1)$time.series[1:4, "trend"])
show("stl l.jump 0 trend", stl(yt, 7, l.jump = 0)$time.series[1:4, "trend"])
show("stl l.jump 1 trend", stl(yt, 7, l.jump = 1)$time.series[1:4, "trend"])
show("stl inner 0.5", stl(yt, 7, inner = 0.5)$time.series[1:4, "trend"])
show("stl inner 0", stl(yt, 7, inner = 0)$time.series[1:4, "trend"])
show("stl outer -1", stl(yt, 7, outer = -1)$time.series[1:4, "trend"])
show("stl outer 0.5", stl(yt, 7, outer = 0.5)$time.series[1:4, "trend"])
x198 <- c(-2.145e+300, -2.6429999999999998e+300, -5.1230000000000007e+300, -7.207e+300, -5.0100000000000002e+300, 4.2321300000000007e+302, -7.1740000000000011e+300, -9.851000000000002e+300, -6.9870000000000007e+300, -5.4930000000000004e+300, -1.9970000000000001e+300, -3.296e+300, -1.8430000000000001e+300, -3.2700000000000001e+299, 1.451e+300, 0)
show("mstl x198 trend", forecast::mstl(ts(x198))[1:6, "Trend"])
show("mstl x198 / 1e300 trend", forecast::mstl(ts(x198 / 1e300))[1:6, "Trend"])
show("decompose n 1", decompose(ts(0))$figure)
