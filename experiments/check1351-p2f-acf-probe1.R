# 1.35.1 P2f: R's ARMAacf on lag.max below 1 (pacf = TRUE with lag.max 0 crashes R: the first run of
# experiments/fuzz1351-timeseries-acf.R, "caught segfault"), one call at a time in its own process
args <- list(list(-1, FALSE), list(0, FALSE), list(0.5, FALSE), list(-1, TRUE), list(0.5, TRUE), list(1.5, TRUE))
for (a in args) {
  r <- tryCatch(paste(format(ARMAacf(0.5, lag.max = a[[1]], pacf = a[[2]]), digits = 4), collapse = " "), error = function(e) paste("error:", conditionMessage(e)))
  cat("lag.max", a[[1]], "pacf", a[[2]], ":", r, "\n")
}
