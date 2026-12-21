# oracle-platform: amd64
# The ca package's mjca with subsetcat on two designed tables, for test/fixtures/mjcaSubset.json (1.48.0 A1, W3 mv-2 of
# 1.47.0; the experiments experiments/w148/a1/09-mjca-subset.R and 09b-mjca-adjusted-subset.R): the three lambdas
# without a subset and with two subsets; sv, inertias, masses, the row and column coordinates. test/mjcaSubset.test.ts
# checks the adjusted subset's total inertia, the Burt subset's sv, inertias and columns, and D1558 / D1559.
suppressPackageStartupMessages({ library(ca); library(jsonlite) })
g <- function(v) sprintf("%.17g", v)
rec <- function(d, lambda, sub) {
  f <- tryCatch(if (is.null(sub)) mjca(d, lambda = lambda) else mjca(d, lambda = lambda, subsetcat = sub), error = function(e) conditionMessage(e))
  if (is.character(f)) return(list(error = f))
  list(sv = g(f$sv), inertia.e = g(f$inertia.e), inertia.t = g(f$inertia.t), colnames = f$levelnames,
    rowcoord = g(as.numeric(f$rowcoord)), rowdim = dim(f$rowcoord), colcoord = g(as.numeric(f$colcoord)), coldim = dim(f$colcoord))
}
t3 <- data.frame(
  A = factor(c("a1", "a1", "a2", "a2", "a1", "a2", "a1", "a2", "a2", "a1", "a2", "a1")),
  B = factor(c("b1", "b2", "b3", "b1", "b2", "b3", "b3", "b2", "b1", "b1", "b3", "b2")),
  C = factor(c("c1", "c2", "c1", "c2", "c2", "c1", "c1", "c2", "c1", "c2", "c2", "c1")))
t4 <- data.frame(
  A = factor(c("a1", "a1", "a2", "a2", "a1", "a2", "a1", "a2", "a2", "a1", "a2", "a1", "a1", "a2", "a2", "a1")),
  B = factor(c("b1", "b2", "b3", "b1", "b2", "b3", "b3", "b2", "b1", "b1", "b3", "b2", "b1", "b2", "b3", "b3")),
  C = factor(c("c1", "c2", "c1", "c2", "c2", "c1", "c1", "c2", "c1", "c2", "c2", "c1", "c1", "c1", "c2", "c2")),
  D = factor(c("d1", "d1", "d2", "d2", "d1", "d2", "d2", "d1", "d1", "d2", "d1", "d1", "d2", "d2", "d1", "d2")))
out <- list(t3 = list(data = t3), t4 = list(data = t4))
for (lambda in c("indicator", "Burt")) out$t3[[lambda]] <- list(full = rec(t3, lambda, NULL), sub1 = rec(t3, lambda, c(1, 3, 4, 6, 7)), sub2 = rec(t3, lambda, c(1, 3, 4, 7)))
for (lambda in c("indicator", "Burt", "adjusted")) out$t4[[lambda]] <- list(full = rec(t4, lambda, NULL), sub1 = rec(t4, lambda, c(1, 3, 4, 6, 8)), sub2 = rec(t4, lambda, c(1, 3, 4, 6, 7, 8, 9)))
writeLines(toJSON(out, auto_unbox = TRUE, digits = NA), file.path("/out", "mjcaSubset.json"))
