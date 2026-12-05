# 1.35.1 P3 (tests group C): netmeta's Q.heterogeneity and Q.inconsistency on networks of one design (case 75 of
# fuzz1351-tests-Cnet: two studies of B:C after a missing comparison left out, R's NA) (experiments/check1351-cnet-log.md)
# Run: Rscript --vanilla - < experiments/check1351-cnet-probe4.R
suppressPackageStartupMessages({ library(jsonlite); library(netmeta) })
quiet <- function(expr) { v <- NULL; invisible(capture.output(v <- expr)); v }
q <- function(...) { f <- quiet(netmeta(...)); list(Q = f$Q, dfQ = f$df.Q, Qh = f$Q.heterogeneity, dfh = f$df.Q.heterogeneity, Qi = f$Q.inconsistency, dfi = f$df.Q.inconsistency) }
out <- list(
  two_studies_one_design = q(c(0.1, 0.3), c(0.2, 0.25), c("B", "B"), c("C", "C"), c("s1", "s2")),
  three_studies_one_design = q(c(0.1, 0.3, 0.2), c(0.2, 0.25, 0.3), c("B", "B", "B"), c("C", "C", "C"), c("s1", "s2", "s3")),
  two_designs_tree = q(c(0.1, 0.3, 0.2), c(0.2, 0.25, 0.3), c("A", "A", "B"), c("B", "B", "C"), c("s1", "s2", "s3")),
  case75_tau = q(c(NA, 0, 0), c(0.111, 0.187, 0.184), c("A", "B", "B"), c("B", "C", "C"), c("s01", "s02", "s03"), tau.preset = sqrt(2)),
  case75 = q(c(NA, 0, 0), c(0.111, 0.187, 0.184), c("A", "B", "B"), c("B", "C", "C"), c("s01", "s02", "s03")),
  one_design_multi = q(c(0.1, 0.3, 0.2, 0.15, 0.25, 0.1), c(0.2, 0.25, 0.3, 0.2, 0.25, 0.3), c("A", "A", "B", "A", "A", "B"), c("B", "C", "C", "B", "C", "C"), c("s1", "s1", "s1", "s2", "s2", "s2")))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null", na = "string"), "\n")
