# 1.35.1 P2k probe: which method forecast() of a short series uses (fuzz1351-timeseries-fcstl: "Mean" for up to 3
# values, ets from 4). Series of 1 to 6 values (rising 20, 21.3, 19.6, 22.1, 20.8, 21.7, or constant 20), with no
# missing value, the second missing, the last missing, or the first two missing; frequency 1, 4 and 12. Each line: the
# length, the missing pattern, constant or not, the frequency, then the method, the first forecast, its 80% limits,
# or R's error.
z <- c(20, 21.3, 19.6, 22.1, 20.8, 21.7)
for (f in c(1, 4, 12)) for (n in 1:6) for (cst in c(FALSE, TRUE)) for (miss in c("none", "second", "last", "first2")) {
  if (miss == "second" && n < 2) next
  if (miss == "first2" && n < 3) next
  if (miss == "last" && n < 2) next
  x <- if (cst) rep(20, n) else z[seq_len(n)]
  if (miss == "second") x[2] <- NA
  if (miss == "last") x[n] <- NA
  if (miss == "first2") x[1:2] <- NA
  r <- tryCatch(suppressWarnings({
    fc <- forecast::forecast(ts(x, frequency = f), h = 2)
    paste(fc$method, "| mean", signif(fc$mean[1], 8), "| lower", signif(fc$lower[1, 1], 8), "| upper", signif(fc$upper[1, 1], 8))
  }), error = function(e) paste("error:", conditionMessage(e)))
  cat("n", n, "missing", miss, "constant", cst, "frequency", f, ":", r, "\n")
}
