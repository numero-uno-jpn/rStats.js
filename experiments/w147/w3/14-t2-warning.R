# UNRESOLVED-htestA-9: when PMCMRplus' tamhaneT2Test(welch = FALSE) warns "Sample sizes or standard errors are not
# balanced. T2 test is recommended.": groups with exact sizes and SDs (scaled normal draws), the size ratio and the
# standard-error ratio varied apart. Public calls only.
suppressPackageStartupMessages(library(PMCMRplus))
grp <- function(n, s, m) { set.seed(n * 7 + round(s * 100)); z <- rnorm(n); m + s * (z - mean(z)) / sd(z) }
warns <- function(ns, ss) {
  x <- unlist(Map(function(n, s, i) grp(n, s, i), ns, ss, seq_along(ns))); g <- factor(rep(seq_along(ns), ns))
  w <- character(0); withCallingHandlers(tamhaneT2Test(x, g, welch = FALSE), warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") })
  any(grepl("not balanced", w))
}
show <- function(ns, ss) { se <- ss / sqrt(ns); cat(sprintf("n %s sd %s | n ratio %.4f se ratio %.4f | warns %s\n", paste(ns, collapse = ","), paste(format(ss, digits = 4), collapse = ","), max(ns) / min(ns), max(se) / min(se), warns(ns, ss))) }
for (r in c(1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.5)) show(c(6, 6, 24), c(1, 1, 2 * r))
for (r in c(1, 1.5, 2, 3)) show(c(6, 6, 7), c(1, 1, r * sqrt(7 / 6)))
for (m in c(8, 9, 10, 12)) show(c(6, 6, m), c(1, 1, sqrt(m / 6)))
for (m in c(8, 9)) show(c(6, 6, m), c(1, 1, 1))
for (r in c(1, 1.3, 1.4, 1.45, 1.5, 1.6)) show(c(10, 10, round(10 * r)), c(1, 1, 1))
show(c(6, 6, 24), c(1, 1, 1)); show(c(6, 6, 24), c(1, 1, 0.5)); show(c(6, 24, 24), c(1, 1, 1)); show(c(6, 9), c(1, 1)); show(c(6, 9), c(1, sqrt(1.5)))
