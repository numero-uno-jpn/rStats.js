# 1.35.1 P2k probe: the scale of stlm's residuals and its fitted values with a Box-Cox lambda and biasadj
# (fuzz1351-timeseries-fcstl: R's residuals near 1e-9 for a series near 1e8 with lambda 0, all fitted values NA with
# biasadj and a missing value). One clean series (24 values of frequency 4), with lambda 0.5, 0 and -1, biasadj FALSE
# and TRUE, ets and arima, and the same series with its fifth value missing. Each line: the settings, the first three
# fitted values, the first three residuals, the transformed series minus the transformed fitted values at the same
# places (the plain back-transform's inverse), and the variance of the residuals.
x <- c(21.172, 22.517, 20.106, 18.873, 21.649, 22.778, 19.761, 18.299, 21.026, 23.006, 20.468, 18.652, 20.437, 22.381,
  19.918, 17.716, 20.884, 22.663, 20.231, 18.988, 21.592, 23.389, 20.879, 19.204)
for (miss in c(FALSE, TRUE)) for (lam in c(0.5, 0, -1)) for (ba in c(FALSE, TRUE)) for (meth in c("ets", "arima")) {
  y <- x
  if (miss) y[5] <- NA
  r <- tryCatch(suppressWarnings({
    s <- forecast::stlm(ts(y, frequency = 4), method = meth, lambda = lam, biasadj = ba)
    f <- as.vector(stats::fitted(s)); e <- as.vector(stats::residuals(s))
    tr <- as.vector(forecast::BoxCox(y, lam)) - as.vector(forecast::BoxCox(f, lam))
    paste("fitted", paste(signif(f[1:3], 10), collapse = " "), "| residuals", paste(signif(e[1:3], 8), collapse = " "),
      "| boxcox(y) - boxcox(fitted)", paste(signif(tr[1:3], 8), collapse = " "), "| var", signif(stats::var(e, na.rm = TRUE), 8))
  }), error = function(e) paste("error:", conditionMessage(e)))
  cat("missing", miss, "lambda", lam, "biasadj", ba, meth, ":", r, "\n")
}
