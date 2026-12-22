# 1.48.0 A0: forecast's ocsb.test on the short series where rStats.js's nsdiffs failed (m = 4, 10 to 12 values):
# the statistic and the lag order with lag.method "AIC" and maxlag 3 (nsdiffs' call), and with fixed lags 0 to 3.
suppressPackageStartupMessages(library(forecast))
full <- sapply(0:47, function(i) 10 + i * 0.1 + c(0, 5, 2, -3)[i %% 4 + 1] + ((i * 37) %% 11) / 10)
for (n in c(10, 11, 12)) {
  y <- ts(full[1:n], frequency = 4)
  r <- tryCatch(ocsb.test(y, lag.method = "AIC", maxlag = 3), error = function(e) conditionMessage(e))
  if (is.character(r)) cat("n", n, "AIC 3: ERROR", r, "\n") else
    cat("n", n, "AIC 3: stat", format(unname(r$statistics), digits = 15), "lag", r$lag.order, "\n")
  for (L in 0:3) {
    r <- tryCatch(ocsb.test(y, lag.method = "fixed", maxlag = L), error = function(e) conditionMessage(e))
    if (is.character(r)) cat("n", n, "fixed", L, ": ERROR", r, "\n") else
      cat("n", n, "fixed", L, ": stat", format(unname(r$statistics), digits = 15), "lag", r$lag.order, "\n")
  }
}
