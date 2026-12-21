# 1.35.1 P1 (experiments/check1351-p1-log.md): fuzz1351-tests-pilot's powerCT and ssizeCT cases where R stops with
# "replacement has length zero" (ties, constant times, NA, scales) or "non-character argument" (one subject). Designed
# control groups (the experimental group fixed: times 1..4, all events), which shape makes R stop. Public calls only.
suppressPackageStartupMessages({ library(powerSurvEpi); library(survival) })
try1 <- function(label, tc, sc, te = c(1, 2, 3, 4), se = c(1, 1, 1, 1)) {
  dat <- data.frame(times = c(tc, te), status = c(sc, se), group = factor(c(rep("C", length(tc)), rep("E", length(te))), levels = c("C", "E")))
  r <- tryCatch(powerCT(Surv(times, status) ~ group, dat = dat, nE = 100, nC = 100, RR = 0.7)$power, error = function(e) paste("ERROR:", conditionMessage(e)))
  cat(sprintf("%-40s %s\n", label, format(r, digits = 10)))
}
try1("A all events 1:4", 1:4, c(1, 1, 1, 1))
try1("B first censored", 1:4, c(0, 1, 1, 1))
try1("C last censored", 1:4, c(1, 1, 1, 0))
try1("D first time event+censoring", c(1, 1, 2, 3), c(1, 0, 1, 1))
try1("E last time event+censoring", c(1, 2, 3, 3), c(1, 1, 1, 0))
try1("F one time, mixed", c(2, 2, 2, 2), c(1, 0, 1, 1))
try1("G one time, all events", c(2, 2, 2, 2), c(1, 1, 1, 1))
try1("H NA time", c(1, 2, NA, 4), c(1, 1, 1, 1))
try1("I middle tie event+censoring", c(1, 2, 2, 4), c(1, 1, 0, 1))
try1("J two times", c(1, 1, 2, 2), c(1, 1, 1, 1))
try1("K last two censored", 1:4, c(1, 1, 0, 0))
try1("L one control subject", 3, 1)
try1("M scaled 1e300 of A", (1:4) * 1e300, c(1, 1, 1, 1), (1:4) * 1e300)
try1("N offset 1e8 of A", (1:4) + 1e8, c(1, 1, 1, 1), (1:4) + 1e8)
