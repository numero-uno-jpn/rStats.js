# W3 batch 2, UNRESOLVED-surv-1: crr with times of exactly 0 (designed: 12 subjects, times 1..12 with a failure of
# each cause and a censoring moved to 0 in turn and together), against the same with 0 replaced by 1e-300 and by 0.5
# (below every other time): is crr's fit continuous at 0? Public calls only.
suppressPackageStartupMessages(library(cmprsk))
g <- function(x) paste(sprintf("%.10g", x), collapse = " ")
t0 <- c(3, 1, 4, 1.5, 5, 9, 2, 6, 5.5, 3.5, 8, 7)
fs <- c(1, 2, 0, 1, 2, 1, 2, 0, 1, 2, 0, 1)
x <- cbind(x1 = c(0.31, 0.62, -0.6, 0.13, 1.46, -0.63, 1.52, -0.95, -0.62, -0.71, 0.39, 0.45), x2 = c(1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1))
fit <- function(t) { f <- NULL; invisible(capture.output(f <- crr(t, fs, x, failcode = 1, cencode = 0))); f }
for (rows in list(c(1), c(2), c(3), c(1, 3), c(1, 2, 3), c(1, 4))) {
  for (v in c(0, 1e-300, 0.5)) {
    t <- t0; t[rows] <- v
    f <- fit(t)
    cat("rows", rows, "(status", fs[rows], ") at", v, ": coef", g(f$coef), "loglik", g(f$loglik), "\n")
  }
}
