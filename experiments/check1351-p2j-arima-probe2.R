# 1.35.1 P2j probe 2: when R's arima says "too few non-missing observations" (the covering-array run: one value, two
# values with one missing, four values with a seasonal difference of period 4). Series of 1 to 6 values (one missing
# where marked), orders and differences, the method default (CSS-ML) and ML.
set.seed(2)
z <- round(20 + rnorm(8), 3)
specs <- list(list(o = c(0, 0, 0)), list(o = c(1, 0, 0)), list(o = c(0, 1, 0)), list(o = c(0, 1, 1)), list(o = c(1, 0, 1)),
  list(o = c(0, 0, 0), s = c(0, 1, 0)), list(o = c(1, 0, 0), s = c(0, 1, 0)))
for (n in 1:6) for (miss in c(FALSE, TRUE)) for (sp in specs) for (m in c("CSS-ML", "ML", "CSS")) {
  if (miss && n < 2) next
  x <- z[seq_len(n)]
  if (miss) x[2] <- NA
  s <- if (is.null(sp$s)) c(0, 0, 0) else sp$s
  r <- tryCatch({ f <- suppressWarnings(stats::arima(ts(x, frequency = 2), order = sp$o, seasonal = list(order = s, period = 2), method = m)); paste("ok nobs", f$nobs) },
    error = function(e) paste("error:", conditionMessage(e)))
  cat("n", n, "miss", miss, "order", paste(sp$o, collapse = ""), "seasonal", paste(s, collapse = ""), m, ":", r, "\n")
}
