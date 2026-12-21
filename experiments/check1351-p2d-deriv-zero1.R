# 1.35.1 P2d: numDeriv's grad where central differences fall below 1e-20 (public calls; show.details prints the
# Richardson table)
suppressPackageStartupMessages(library(numDeriv))
cub <- function(cc) function(x) cc * x[1] * x[1] * x[1]
lin <- function(cc) function(x) cc * x[1]
for (k in list(list("cub 1.317 eps 1e-10", cub(1.317), 1e-10), list("lin 1e-17 eps 1e-4", lin(1e-17), 1e-4),
  list("lin 1e-25 eps 1e-4", lin(1e-25), 1e-4), list("cub 1e-13 eps 1e-4", cub(1e-13), 1e-4),
  list("cub 4.4e-12 eps 1e-4", cub(4.4e-12), 1e-4), list("cub 1 eps 1e-4", cub(1), 1e-4))) {
  cat("##", k[[1]], "\n")
  g <- grad(k[[2]], 0, method.args = list(eps = k[[3]], d = 0, zero.tol = 2, r = 4, show.details = TRUE))
  cat("result", sprintf("%.17g", g), "\n")
}
