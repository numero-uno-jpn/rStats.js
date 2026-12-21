# A1 item 2 (mv-2): ca's mjca with subsetcat on a small designed table (3 variables of 2, 3 and 2 categories, 12 rows;
# the subset leaves out one category of each of the first two variables, so that one row has no subset category),
# in the three lambdas, beside the same analyses without the subset: sv, inertias, masses and the row and column
# coordinates, to tell R's rules for the indicator subset (its values those of the full analysis in a fuzz case),
# the Burt subset's row coordinates and the adjusted subset's inertias
suppressPackageStartupMessages({ library(ca); library(jsonlite) })
g <- function(v) sprintf("%.17g", v)
d <- data.frame(
  A = factor(c("a1", "a1", "a2", "a2", "a1", "a2", "a1", "a2", "a2", "a1", "a2", "a1")),
  B = factor(c("b1", "b2", "b3", "b1", "b2", "b3", "b3", "b2", "b1", "b1", "b3", "b2")),
  C = factor(c("c1", "c2", "c1", "c2", "c2", "c1", "c1", "c2", "c1", "c2", "c2", "c1")))
# categories in order: a1 a2 b1 b2 b3 c1 c2 = 1..7; the subset leaves out a2 (2) and b3 (5): row 3 (a2 b3 c1) keeps c1,
# row 6 (a2 b3 c1) too; leaving out c1 (6) as well gives rows without any subset category
rec <- function(lambda, sub) {
  f <- tryCatch(if (is.null(sub)) mjca(d, lambda = lambda) else mjca(d, lambda = lambda, subsetcat = sub), error = function(e) conditionMessage(e))
  if (is.character(f)) return(list(error = f))
  list(sv = g(f$sv), inertia.e = g(f$inertia.e), inertia.t = g(f$inertia.t), rowmass = g(f$rowmass), colmass = g(f$colmass),
    colnames = f$levelnames, rowcoord = g(as.numeric(f$rowcoord)), rowdim = dim(f$rowcoord), colcoord = g(as.numeric(f$colcoord)),
    coldim = dim(f$colcoord), rowpcoord = g(as.numeric(f$rowpcoord)), colpcoord = g(as.numeric(f$colpcoord)),
    rowinertia = g(f$rowinertia), colinertia = g(f$colinertia))
}
out <- list(data = d)
for (lambda in c("indicator", "Burt", "adjusted")) {
  out[[lambda]] <- list(full = rec(lambda, NULL), sub1 = rec(lambda, c(1, 3, 4, 6, 7)), sub2 = rec(lambda, c(1, 3, 4, 7)))
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA), "\n")
