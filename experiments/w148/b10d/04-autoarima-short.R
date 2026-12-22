# B10d item 4: forecast 9.1.0's auto.arima on one, two and three values (and an NA beside one value)
suppressPackageStartupMessages(library(forecast))
run <- function(lab, x, ...) {
  w <- character(0)
  f <- withCallingHandlers(tryCatch(auto.arima(x, ...), error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  if (is.character(f)) cat(lab, f, "\n") else {
    cat(lab, "order", paste(arimaorder(f), collapse = ","), "coef", paste(names(coef(f)), format(coef(f), digits = 15), collapse = " "),
        "sigma2", format(f$sigma2, digits = 15), "loglik", format(f$loglik, digits = 15), "aic", format(f$aic, digits = 15), "aicc", format(f$aicc, digits = 15), "\n")
    p <- tryCatch(forecast(f, h = 2), error = function(e) NULL)
    if (!is.null(p)) cat("   forecast", format(as.numeric(p$mean), digits = 15), "lower80", format(as.numeric(p$lower[, 1]), digits = 15), "\n")
  }
  if (length(w)) cat("   warnings:", paste(w, collapse = " | "), "\n")
}
run("one 5", 5)
run("one -2.5", -2.5)
run("one 5 + NA", c(NA, 5))
run("two", c(3, 5))
run("three", c(3, 5, 4))
run("one, seasonal ts", ts(5, frequency = 4))
run("one 5, stepwise FALSE", 5, stepwise = FALSE)
run("one 5, lambda 0", 5, lambda = 0)
run("zero", numeric(0))
