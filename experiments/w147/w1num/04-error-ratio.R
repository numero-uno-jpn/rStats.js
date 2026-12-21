# W1 numerics item 4 (D1364): mcr's mcreg with an error ratio that is not positive, by regression method. Public calls only.
suppressPackageStartupMessages(library(mcr))
x <- c(1.1, 2.3, 2.9, 4.2, 5.1, 5.8, 7.2, 8.1, 8.8, 10.2); y <- c(1.3, 2.1, 3.2, 4.0, 5.4, 6.1, 6.9, 8.4, 9.1, 9.9)
show <- function(label, e) {
  cat("==", label, "\n")
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { cat("WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(err) { cat("ERROR:", conditionMessage(err), "\n"); NULL })
  if (!is.null(r)) print(r)
}
for (m in c("Deming", "WDeming", "PaBa", "LinReg")) for (er in c(-1, 0, 1)) {
  show(paste(m, er), getCoefficients(mcreg(x, y, method.reg = m, error.ratio = er, method.ci = "jackknife")))
}
