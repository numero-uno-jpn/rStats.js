# B10d item 4: one observed value with an NA after it (the case of test/check1351Fixes-p2f.test.ts) and between values
suppressPackageStartupMessages(library(forecast))
for (x in list(c(20.1, NA), c(NA, 20.1), c(NA, 20.1, NA), c(20.1, NA, 20.1, NA, NA), c(1, NA, 3))) {
  f <- tryCatch(auto.arima(x), error = function(e) conditionMessage(e))
  cat(paste(x, collapse = " "), "->", if (is.character(f)) paste("ERROR:", f) else paste(paste(arimaorder(f), collapse = ","), format(coef(f), digits = 12), "nobs", f$nobs, "sigma2", f$sigma2), "\n")
}
