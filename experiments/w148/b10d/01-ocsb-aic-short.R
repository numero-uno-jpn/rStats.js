# B10d item 1: forecast 9.1.0's ocsb.test lag.method "AIC" (maxlag 3) on short series, m = 4, n = 9 to 22:
# the AIC choice and the fixed fits at every lag (which lags can be fitted, and the error where not).
suppressPackageStartupMessages(library(forecast))
full <- sapply(0:47, function(i) 10 + i * 0.1 + c(0, 5, 2, -3)[i %% 4 + 1] + ((i * 37) %% 11) / 10)
show <- function(r) if (is.character(r)) paste("ERROR", r) else paste("stat", format(unname(r$statistics), digits = 15), "lag", r$lag.order)
for (n in 9:22) {
  y <- ts(full[1:n], frequency = 4)
  for (meth in c("AIC", "BIC", "AICc")) cat("n", n, meth, show(tryCatch(ocsb.test(y, lag.method = meth, maxlag = 3), error = function(e) conditionMessage(e))), "\n")
  for (L in 0:3) cat("n", n, "fixed", L, show(tryCatch(ocsb.test(y, lag.method = "fixed", maxlag = L), error = function(e) conditionMessage(e))), "\n")
}
