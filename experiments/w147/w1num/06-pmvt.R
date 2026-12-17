# W1 numerics item 5 (D1120): mvtnorm's two-dimensional pmvt, the TSDoc example and the far tail. Public calls only.
suppressPackageStartupMessages(library(mvtnorm))
p <- function(...) { r <- pmvt(...); cat(format(c(r), digits = 17), format(attr(r, "error"), digits = 3), "\n") }
p(lower = c(-2, -2), upper = c(2, 2), df = 10, corr = matrix(c(1, 0.5, 0.5, 1), 2))
p(lower = c(7.923, 7.412), upper = c(Inf, Inf), df = 21, corr = diag(2))
p(lower = c(7.923, 7.412), upper = c(Inf, Inf), df = 21, corr = diag(2), maxpts = 1e6, abseps = 0)
p(lower = c(5.6, 6.6), upper = c(Inf, Inf), df = 21, corr = matrix(c(1, -0.8, -0.8, 1), 2))
