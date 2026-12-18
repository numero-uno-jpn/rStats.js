# W3 batch 2, UNRESOLVED-meta-4: where rma's QE without intercept departs from the weighted RSS of lm (designed: the
# outlier's size, one study left out at a time, a permutation, simple data). Public calls only.
suppressPackageStartupMessages(library(metafor))
g <- function(x) formatC(x, digits = 12, format = "g")
yi <- c(0.547, 0.298, 0.16, 132.33429, 0.558, 0.174, -0.229, 0.155, 0.639, -0.372)
vi <- c(0.0773, 0.18, 0.1441, 0.0508, 0.0355, 0.1892, 0.0878, 0.0193, 0.0906, 0.0723)
x <- c(-0.11, 0.25, -0.5, -0.43, -0.14, 1, 0.4, -0.67, 0.5, -1.7)
cmp <- function(y, v, z, label) {
  r <- rma(y, v, mods = ~ 0 + z, method = "EE")
  f <- lm(y ~ 0 + z, weights = 1 / v)
  cat(label, ": rma QE", g(r$QE), " lm RSS", g(sum(residuals(f)^2 / v)), " ratio", g(r$QE / sum(residuals(f)^2 / v)), "\n")
}
for (o in c(0.5, 5, 132.33429)) { y2 <- yi; y2[4] <- o; cmp(y2, vi, x, paste("outlier", o)) }
for (j in 1:10) cmp(yi[-j], vi[-j], x[-j], paste("without", j))
p <- c(3, 1, 2, 10, 4, 5, 9, 6, 8, 7); cmp(yi[p], vi[p], x[p], "permuted")
cmp(c(1, 2, 3), c(1, 1, 1), c(1, 1, 2), "simple 3")
cmp(c(1, 2, 3, 10), c(1, 1, 1, 1), c(1, -1, 2, 1), "simple 4")
cmp(c(1, 2, 3, 10), c(0.1, 0.2, 0.3, 0.4), c(1, -1, 2, 1), "simple 4, unequal vi")
