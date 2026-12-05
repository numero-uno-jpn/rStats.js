# 1.35.1 P2k probe: the variance of ets with missing values (check1351-p2k-forecast-short1.txt: forecast()'s ets
# intervals wider in R than in rStats.js when a value is missing, the point forecasts equal). ANN and AAN on series of
# 6, 12 and 30 values (a fixed rising sample) with no value, one value (the second or the last) or three values
# missing. Each line: the model, n, the missing pattern, then alpha, sigma2, the log-likelihood, the sum of the squared
# residuals (observed), the number of observed residuals, the first forecast and its 80% lower limit.
z <- c(20, 21.3, 19.6, 22.1, 20.8, 21.7, 21.2, 22.6, 21.9, 23.1, 22.4, 23.8, 22.9, 24.1, 23.5, 24.9, 24.2, 25.3, 24.8, 26.1,
  25.4, 26.7, 25.9, 27.2, 26.6, 27.9, 27.1, 28.4, 27.8, 29.0)
for (mod in c("ANN", "AAN")) for (n in c(6, 12, 30)) for (miss in c("none", "second", "last", "three")) {
  x <- z[seq_len(n)]
  if (miss == "second") x[2] <- NA
  if (miss == "last") x[n] <- NA
  if (miss == "three") x[c(2, 4, 5)] <- NA
  r <- tryCatch(suppressWarnings({
    f <- forecast::ets(ts(x), model = mod, damped = FALSE)
    e <- stats::residuals(f)
    fc <- forecast::forecast(f, h = 1, level = 80)
    paste("alpha", signif(f$par[["alpha"]], 8), "sigma2", signif(f$sigma2, 8), "loglik", signif(f$loglik, 8), "sse", signif(sum(e^2, na.rm = TRUE), 8),
      "nres", sum(!is.na(e)), "mean", signif(fc$mean[1], 8), "lower", signif(fc$lower[1, 1], 8))
  }), error = function(e) paste("error:", conditionMessage(e)))
  cat(mod, "n", n, "missing", miss, ":", r, "\n")
}
