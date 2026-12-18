# W3 batch 2, UNRESOLVED-metamv-8: vcalc with rvars and subgroup: when it stops with "There are k variables specified
# via 'rvars', but no cluster with this many rows." (designed cluster sizes, subgroup splits, number of rvars).
# Public calls only.
suppressPackageStartupMessages(library(metafor))
show <- function(label, expr) {
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { cat("  warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }), error = function(e) e)
  if (inherits(r, "error")) cat(label, ": error", conditionMessage(r), "\n") else { cat(label, ":\n"); print(round(as.matrix(r), 3)) }
}
d6 <- data.frame(v = rep(0.5, 6), cl = c(1, 1, 2, 2, 3, 3), a = c(1, 0.3, 1, 0.3, 1, 0.3), b = c(0.3, 1, 0.3, 1, 0.3, 1),
  sA = c(1, 2, 1, 2, 1, 2), sB = rep(1, 6), sD = c(1, 1, 1, 1, 1, 2))
show("A clusters 1 1 2 2 3 3, sub 1 2 1 2 1 2, 2 rvars", vcalc(v, cluster = cl, subgroup = sA, rvars = c(a, b), data = d6))
show("B the same, sub all 1", vcalc(v, cluster = cl, subgroup = sB, rvars = c(a, b), data = d6))
show("C no subgroup", vcalc(v, cluster = cl, rvars = c(a, b), data = d6))
show("D sub 1 1 1 1 1 2 (one cluster split)", vcalc(v, cluster = cl, subgroup = sD, rvars = c(a, b), data = d6))
d7 <- data.frame(v = c(0.1, 0.2, 0.3, 0.1, 0.2, 0.3, 0.4), st = c(1, 1, 2, 3, 3, 3, 3),
  r1 = c(1, 0.6, 1, 1, 0.8, 0.5, 0.5), r2 = c(NA, 1, NA, 0.8, 1, 0.5, 0.5), r3 = c(NA, NA, NA, 0.5, 0.5, 1, 0.8), r4 = c(NA, NA, NA, 0.5, 0.5, 0.8, 1),
  sF = c(1, 1, 1, 1, 1, 2, 2), sH = c(1, 2, 1, 1, 2, 1, 2), sJ = c(1, 1, 1, 1, 1, 1, 2))
show("E sizes 2 1 4, no subgroup, 4 rvars", vcalc(v, cluster = st, rvars = c(r1, r2, r3, r4), data = d7))
show("F sizes 2 1 4, sub 1 1 1 1 1 2 2, 4 rvars", vcalc(v, cluster = st, subgroup = sF, rvars = c(r1, r2, r3, r4), data = d7))
show("G sizes 2 1 4, sub 1 1 1 1 1 2 2, 2 rvars", vcalc(v, cluster = st, subgroup = sF, rvars = c(r1, r2), data = d7))
show("H sizes 2 1 4, sub 1 2 1 1 2 1 2, 2 rvars", vcalc(v, cluster = st, subgroup = sH, rvars = c(r1, r2), data = d7))
show("I sizes 2 1 4, sub 1 2 1 1 2 1 2, 4 rvars", vcalc(v, cluster = st, subgroup = sH, rvars = c(r1, r2, r3, r4), data = d7))
show("J sizes 2 1 4, sub 1 1 1 1 1 1 2, 4 rvars", vcalc(v, cluster = st, subgroup = sJ, rvars = c(r1, r2, r3, r4), data = d7))
show("K sizes 2 1 4, sub 1 1 1 1 1 1 2, 3 rvars", vcalc(v, cluster = st, subgroup = sJ, rvars = c(r1, r2, r3), data = d7))
