# clusteredge probe 1: which call corrupts R's memory when classInt's bclust style meets values near 1e300
# (fuzz1351-multivariate-clusteredge: R aborted in a later gc() after bclust's hclust failed with "NA/NaN/Inf in
# foreign function call (arg 10)"). Each step is followed by gc() calls; the step before a crash is the culprit.
# Public calls only. Written for rStats.js (no ported code).
suppressPackageStartupMessages({ library(e1071); library(classInt) })
step <- function(name, expr) {
  message("step ", name)
  r <- tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
  if (is.character(r)) message("  ", r)
  for (g in 1:5) invisible(gc())
  message("  gc ok")
}
set.seed(1)
x <- round(rnorm(40, 10, 3), 3) * 1e300
step("kmeans 20 centers", stats::kmeans(x, 20, iter.max = 10))
step("dist + hclust", stats::hclust(stats::dist(matrix(x)), method = "average"))
step("bclust", e1071::bclust(x, centers = 5, verbose = FALSE))
step("classIntervals bclust", classIntervals(x, 5, style = "bclust", verbose = FALSE))
message("END")
