# UNRESOLVED-ts-10 (fcarima, case 836 of seed 1351005): auto.arima(stepwise = FALSE, lambda = 0, biasadj = TRUE) of a
# series with negative values warns "NaNs produced". Black-box: where does the warning come from?
# Run: cat experiments/check1351-ts10-probe1.R | Rscript --vanilla -
suppressPackageStartupMessages(library(forecast))
show <- function(label, expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("error:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  cat(label, "| warnings:", if (length(w)) paste(unique(w), collapse = " / ") else "none", "| value:", format(head(unlist(v), 4), digits = 8), "\n")
}
x <- c(0.17, -5.2, -0.451, 8.146, 8.57, 8.77, 10.6, 0.756, 8.815, 12.945, 6.01, 7.3)
show("BoxCox(x, 0)", BoxCox(x, 0))
show("BoxCox(abs(x), 0)", BoxCox(abs(x), 0))
show("BoxCox(x, 0.5)", BoxCox(x, 0.5))
show("auto.arima(x, lambda 0, stepwise FALSE)", auto.arima(x, lambda = 0, stepwise = FALSE)$arma)
show("auto.arima(x, lambda 0, stepwise TRUE)", auto.arima(x, lambda = 0)$arma)
show("auto.arima(abs(x), lambda 0, stepwise FALSE)", auto.arima(abs(x), lambda = 0, stepwise = FALSE)$arma)
show("Arima(x, c(0,0,0), lambda 0)", Arima(x, order = c(0, 0, 0), lambda = 0)$coef)
show("Arima(x, c(0,0,0), lambda 0, biasadj)", fitted(Arima(x, order = c(0, 0, 0), lambda = 0, biasadj = TRUE)))
