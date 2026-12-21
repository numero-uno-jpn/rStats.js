# A1 item 2 (mv-2, 09b): ca's mjca with lambda = "adjusted" on a designed table of 4 variables (2, 3, 2, 2 categories,
# 16 rows; 09's table of 3 variables gave "non-conformable arguments" for every adjusted analysis), without a subset and
# with two subsets, beside the Burt analyses of the same subsets: sv, inertias, the inertia of the subset Burt matrix,
# to tell R's rule for the adjusted subset inertias
suppressPackageStartupMessages({ library(ca); library(jsonlite) })
g <- function(v) sprintf("%.17g", v)
d <- data.frame(
  A = factor(c("a1", "a1", "a2", "a2", "a1", "a2", "a1", "a2", "a2", "a1", "a2", "a1", "a1", "a2", "a2", "a1")),
  B = factor(c("b1", "b2", "b3", "b1", "b2", "b3", "b3", "b2", "b1", "b1", "b3", "b2", "b1", "b2", "b3", "b3")),
  C = factor(c("c1", "c2", "c1", "c2", "c2", "c1", "c1", "c2", "c1", "c2", "c2", "c1", "c1", "c1", "c2", "c2")),
  D = factor(c("d1", "d1", "d2", "d2", "d1", "d2", "d2", "d1", "d1", "d2", "d1", "d1", "d2", "d2", "d1", "d2")))
rec <- function(lambda, sub) {
  f <- tryCatch(if (is.null(sub)) mjca(d, lambda = lambda) else mjca(d, lambda = lambda, subsetcat = sub), error = function(e) conditionMessage(e))
  if (is.character(f)) return(list(error = f))
  list(sv = g(f$sv), inertia.e = g(f$inertia.e), inertia.t = g(f$inertia.t), colnames = f$levelnames,
    colcoord = g(as.numeric(f$colcoord)), coldim = dim(f$colcoord), colinertia = g(f$colinertia))
}
# categories: a1 a2 b1 b2 b3 c1 c2 d1 d2 = 1..9
out <- list(data = d)
for (lambda in c("indicator", "Burt", "adjusted")) out[[lambda]] <- list(full = rec(lambda, NULL), sub1 = rec(lambda, c(1, 3, 4, 6, 8)), sub2 = rec(lambda, c(1, 3, 4, 6, 7, 8, 9)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA), "\n")
