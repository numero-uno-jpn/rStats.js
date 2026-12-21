# 1.34.0 X3c (experiments/check134-X3c-log.md): probe: BoxCox.lambda's value for series with a zero or a negative
# value, both methods, and lower bounds (the help page could not be printed: the tools package is not allowed).
suppressPackageStartupMessages(library(forecast))
x0 <- ts(c(0, 1, 2, 3, 2, 1, 2, 3), frequency = 4)
cat("zero guerrero", BoxCox.lambda(x0), "\n")
cat("zero loglik", BoxCox.lambda(x0, method = "loglik"), "\n")
cat("neg guerrero", BoxCox.lambda(ts(c(-1, 1, 2, 3, 2, 1, 2, 3), frequency = 4)), "\n")
cat("zero guerrero lower 0.5", BoxCox.lambda(x0, lower = 0.5), "\n")
cat("zero guerrero lower -0.5", BoxCox.lambda(x0, lower = -0.5), "\n")
cat("zero guerrero upper 1.5", BoxCox.lambda(x0, upper = 1.5), "\n")
cat("positive guerrero", BoxCox.lambda(ts(c(0.5, 1, 2, 3, 2, 1, 2, 3), frequency = 4)), "\n")
