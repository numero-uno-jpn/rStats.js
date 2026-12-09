# clusteredge probe 9: the sd of e1071's naiveBayes table on fuzz1351-multivariate-clusteredge case 790 (a predictor plus 1e15):
# R's sd() of each class on the data, on the data less 1e15 (exact), and naiveBayes's. Public calls only.
# Written for rStats.js (no ported code).
suppressPackageStartupMessages(library(e1071))
g <- c(7.37, 1.377, 6.189, 0.839, 2.143, 4.713, 3.637, 1.448, 3.226, 2.771, 4.702, 3.169, 2.846, 2.48, 5.5169999999999995, 2.213, 5.1419999999999995, 3.4, 9.254999999999999, 4.8)
y <- c("a", "a", "a", "a", "a", "b", "b", "a", "a", "b", "b", "b", "a", "b", "b", "a", "b", "b", "b", "b")
x <- g + 1e15
for (cl in sort(unique(y))) {
  v <- x[y == cl]
  cat(sprintf("class %s: sd %.17g, sd less 1e15 %.17g, var %.17g, var less %.17g\n", cl, sd(v), sd(v - 1e15), var(v), var(v - 1e15)))
}
m <- naiveBayes(data.frame(g = x), factor(y))
cat("naiveBayes sds:", sprintf("%.17g", m$tables$g[, 2]), "\n")
