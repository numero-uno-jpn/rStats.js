# 1.35.0 diag3: powerSurvEpi's powerCT on designed pilot data: lambda at the first control time when a control is
# censored at it (the fixture case with lambda_1 = 0.2 where the control events / at risk = 0.1), varying the
# experimental group and the control group's first time
suppressPackageStartupMessages({ library(powerSurvEpi); library(survival); library(jsonlite) })
run <- function(tC, sC, tE, sE) {
  dat <- data.frame(times = c(tC, tE), status = c(sC, sE), group = factor(c(rep("C", length(tC)), rep("E", length(tE))), levels = c("C", "E")))
  r <- powerCT(Surv(times, status) ~ group, dat = dat, nE = 100, nC = 100, RR = 0.7)
  list(tC = tC, sC = sC, tE = tE, sE = sE, lambda = r$mat.lambda[, 2], delta = r$mat.lambda[, 4], ev = r$mat.event)
}
out <- list(
  run(c(1, 1, 2, 3), c(1, 0, 1, 1), c(1, 2, 3), c(1, 1, 1)),
  run(c(1, 1, 2, 3), c(1, 0, 1, 1), c(5, 6, 7), c(1, 1, 1)),
  run(c(1, 1, 2, 3), c(1, 1, 1, 1), c(5, 6, 7), c(1, 1, 1)),
  run(c(1, 1, 1, 2, 3), c(1, 0, 0, 1, 1), c(5, 6, 7), c(1, 1, 1)),
  run(c(1, 2, 2, 3), c(1, 1, 0, 1), c(5, 6, 7), c(1, 1, 1)),
  run(c(1, 1, 2, 2, 3, 3), c(0, 1, 0, 1, 0, 1), c(5, 6, 7), c(1, 1, 1)),
  run(c(1, 1, 2, 2, 3, 3), c(1, 1, 1, 1, 1, 1), c(5, 6, 7), c(1, 1, 1)),
  run(c(2, 2, 3, 4), c(1, 0, 1, 1), c(1, 6, 7), c(1, 1, 1)))
cat(toJSON(out, digits = NA, auto_unbox = TRUE))
