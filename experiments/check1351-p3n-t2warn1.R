# 1.35.1 P3n: probe 1 of PMCMRplus' tamhaneT2Test(welch = FALSE) warning "Sample sizes or standard errors are not
# balanced. T2 test is recommended.": when it appears, from group sizes and standard deviations designed apart.
# Run: Rscript --vanilla - < experiments/check1351-p3n-t2warn1.R. Public calls only.
suppressPackageStartupMessages(library(PMCMRplus))
std <- function(n) { z <- qnorm(ppoints(n)); (z - mean(z)) / sd(z) }
warned <- function(sizes, sds) {
  x <- unlist(Map(function(n, s, j) s * std(n) + j, sizes, sds, seq_along(sizes)))
  g <- factor(rep(seq_along(sizes), sizes))
  w <- character(0)
  withCallingHandlers(tamhaneT2Test(x, g, welch = FALSE), warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") })
  length(w) > 0
}
cat("equal sizes 6, sds 1 1 k:\n")
for (k in c(1, 1.2, 1.4, 1.5, 1.6, 1.8, 2, 2.5, 3, 5, 10)) cat(" k", k, warned(c(6, 6, 6), c(1, 1, k)), "\n")
cat("equal sds, sizes 6 6 m:\n")
for (m in c(2, 3, 4, 5, 7, 8, 9, 10, 12, 15, 20)) cat(" m", m, warned(c(6, 6, m), c(1, 1, 1)), "\n")
cat("se balance: sizes 6 6 24 with sds 1 1 2 (se equal):", warned(c(6, 6, 24), c(1, 1, 2)), "\n")
cat("sizes 4 4 with sds 1 k (two groups):\n")
for (k in c(1.5, 2, 3)) cat(" k", k, warned(c(4, 4), c(1, k)), "\n")
