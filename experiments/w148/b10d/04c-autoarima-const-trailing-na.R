# B10d item 4: a constant series with an NA at the end (does the constant rule still apply?)
suppressPackageStartupMessages(library(forecast))
for (x in list(c(20.1, 20.1, NA), c(5, 5, 5, NA, NA), c(NA, 5, 5, 5), c(5, NA, 5, 5))) {
  f <- tryCatch(auto.arima(x), error = function(e) conditionMessage(e))
  cat(paste(x, collapse = " "), "->", if (is.character(f)) paste("ERROR:", f) else paste(paste(arimaorder(f), collapse = ","), format(coef(f), digits = 12), "nobs", f$nobs, "sigma2", f$sigma2, "loglik", f$loglik), "\n")
}
