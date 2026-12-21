# 1.35.0 metafor, the rest, experiment 3: PMM, GENQ, GENQM and user weights: the functions that take the fit
# (confint with a tight tolerance, robust, weights, baujat, regtest), PMM with moderators and weights, the REML
# likelihood with weights, and the edges (scales, weights 1e+-200, ties, many studies) (log 1).
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); if (is.list(r)) r$warnings <- w; r }
info <- function(f) list(beta = unname(as.vector(f$beta)), se = unname(f$se), zval = unname(f$zval), pval = unname(f$pval), ci.lb = unname(f$ci.lb), ci.ub = unname(f$ci.ub),
  tau2 = f$tau2, se.tau2 = f$se.tau2, QE = f$QE, QEp = f$QEp, QM = f$QM, QMp = f$QMp, I2 = f$I2, H2 = f$H2, R2 = f[["R2"]], k = f$k)
ci <- function(f, ...) { r <- confint(f, control = list(tol = 1e-13), ...); list(random = unname(as.matrix(r$random)), ci.null = r[["ci.null"]]) }
d <- escalc("RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)
n <- dat.bcg$tpos + dat.bcg$tneg + dat.bcg$cpos + dat.bcg$cneg
tight <- list(tol = 1e-13)
# 1. confint with a tight tolerance
out$ci <- list(
  genq = try1(ci(rma(yi, vi, data = d, method = "GENQ", weights = n))),
  genqQP = try1(ci(rma(yi, vi, data = d, method = "GENQ", weights = n), type = "QP")),
  genqPL = try1(ci(rma(yi, vi, data = d, method = "GENQ", weights = n), type = "PL")),
  genqm = try1(ci(rma(yi, vi, data = d, method = "GENQM", weights = n, control = tight))),
  genqMods = try1(ci(rma(yi, vi, mods = ~ ablat, data = d, method = "GENQ", weights = n))),
  genqMods90 = try1(ci(rma(yi, vi, mods = ~ ablat, data = d, method = "GENQ", weights = n), level = 90)),
  pmm = try1(ci(rma(yi, vi, data = d, method = "PMM", control = tight))),
  pmmMods = try1(ci(rma(yi, vi, mods = ~ ablat, data = d, method = "PMM", control = tight))),
  pmmPL = try1(ci(rma(yi, vi, data = d, method = "PMM", control = tight), type = "PL")),
  remlW = try1(ci(rma(yi, vi, data = d, weights = n))),
  remlWPL = try1(ci(rma(yi, vi, data = d, weights = n), type = "PL")),
  mlWPL = try1(ci(rma(yi, vi, data = d, weights = n, method = "ML"), type = "PL")),
  dlWPL = try1(ci(rma(yi, vi, data = d, weights = n, method = "DL"), type = "PL")),
  remlGENQ = try1(ci(rma(yi, vi, data = d), type = "GENQ")),
  remlWGENQ = try1(ci(rma(yi, vi, data = d, weights = n), type = "GENQ")))
# 2. PMM with moderators: with and without weights (the coefficients)
out$pmmModsW <- try1(info(rma(yi, vi, mods = ~ ablat, data = d, method = "PMM", weights = n, control = tight)))
out$pmmModsNoW <- try1(info(rma(yi, vi, mods = ~ ablat, data = d, method = "PMM", control = tight)))
out$pmmModsWperc <- try1(unname(weights(rma(yi, vi, mods = ~ ablat, data = d, method = "PMM", weights = n, control = tight))))
out$pmMatW <- try1(info(rma(yi, vi, mods = cbind(d$ablat), data = d, method = "PMM", weights = n, control = tight)))
out$pmmYearW <- try1(info(rma(yi, vi, mods = ~ year, data = d, method = "PMM", weights = n, control = tight)))
out$genqmModsW <- try1(info(rma(yi, vi, mods = ~ ablat, data = d, method = "GENQM", weights = n, control = tight)))
out$remlModsW <- try1(info(rma(yi, vi, mods = ~ ablat, data = d, method = "REML", weights = n)))
out$pmModsW <- try1(info(rma(yi, vi, mods = ~ ablat, data = d, method = "PM", weights = n, control = tight)))
# 3. the functions taking a weighted fit
out$weightsPct <- try1(unname(weights(rma(yi, vi, data = d, method = "GENQ", weights = n))))
out$robust <- try1(info(robust(rma(yi, vi, mods = ~ ablat, data = d, method = "GENQ", weights = n), cluster = rep(1:7, length.out = 13))))
out$robustNoAdj <- try1(info(robust(rma(yi, vi, data = d, method = "GENQM", weights = n, control = tight), cluster = rep(1:5, length.out = 13), adjust = FALSE)))
out$baujat <- try1({ b <- baujat(rma(yi, vi, data = d, method = "GENQ", weights = n)); list(x = unname(b$x), y = unname(b$y)) })
out$regtest <- try1({ r <- regtest(rma(yi, vi, data = d, method = "GENQ", weights = n)); list(zval = r$zval, pval = r$pval, est = r$est, ci.lb = r$ci.lb, fit = info(r$fit)) })
out$regtestPMM <- try1({ r <- regtest(rma(yi, vi, data = d, method = "PMM", control = tight)); list(zval = r$zval, pval = r$pval, est = r$est, fit = info(r$fit)) })
# 4. edges
out$scaleUp <- try1(info(rma(d$yi * 1e150, d$vi * 1e300, method = "GENQM", weights = n, control = tight)))
out$scaleDown <- try1(info(rma(d$yi * 1e-150, d$vi * 1e-300, method = "GENQM", weights = n, control = tight)))
out$pmmUp <- try1(info(rma(d$yi * 1e150, d$vi * 1e300, method = "PMM", control = tight)))
out$pmmDown <- try1(info(rma(d$yi * 1e-150, d$vi * 1e-300, method = "PMM", control = tight)))
out$genqUp <- try1(info(rma(d$yi * 1e150, d$vi * 1e300, method = "GENQ", weights = n)))
out$genqDown <- try1(info(rma(d$yi * 1e-150, d$vi * 1e-300, method = "GENQ", weights = n)))
out$wBig <- try1(info(rma(yi, vi, data = d, method = "GENQM", weights = n * 1e200, control = tight)))
out$wSmall <- try1(info(rma(yi, vi, data = d, method = "GENQM", weights = n * 1e-200, control = tight)))
out$shift <- try1(info(rma(d$yi + 1e8, d$vi, method = "GENQ", weights = n)))
out$modBig <- try1(info(rma(yi, vi, mods = ~ I(ablat * 1e150), data = d, method = "GENQ", weights = n)))
out$modShift <- try1(info(rma(yi, vi, mods = ~ I(ablat + 1e8), data = d, method = "GENQM", weights = n, control = tight)))
out$ties <- try1(info(rma(rep(0.3, 6), c(0.01, 0.02, 0.03, 0.01, 0.02, 0.03), method = "GENQM", weights = 1:6, control = tight)))
out$tiesPMM <- try1(info(rma(rep(0.3, 6), c(0.01, 0.02, 0.03, 0.01, 0.02, 0.03), method = "PMM", control = tight)))
out$genqZeroVi <- try1(info(rma(c(0.1, 0.3, 0.2), c(0, 0.01, 0.02), method = "GENQ", weights = c(1, 1, 1))))
out$wAllZero <- try1(info(rma(yi, vi, data = d, method = "GENQ", weights = rep(0, 13))))
out$wOneLeft <- try1(info(rma(yi, vi, data = d, method = "GENQM", weights = c(1, rep(0, 12)), control = tight)))
out$wTwoLeft <- try1(info(rma(yi, vi, data = d, method = "GENQM", weights = c(1, 2, rep(0, 11)), control = tight)))
set.seed(135)
kk <- 200; vv <- round(runif(kk, 0.01, 0.2), 4); yy <- round(rnorm(kk, 0.2, sqrt(vv + 0.05)), 3); ww <- round(runif(kk, 1, 100))
out$many <- list(yi = yy, vi = vv, w = ww)
out$manyGENQM <- try1(info(rma(yy, vv, method = "GENQM", weights = ww, control = tight)))
out$manyPMM <- try1(info(rma(yy, vv, method = "PMM", control = tight)))
out$manyCI <- try1(ci(rma(yy, vv, method = "GENQ", weights = ww)))
out$small <- try1(ci(rma(c(0.036, -0.103, 0.073, 0.134, 0.058, -0.055, 0.28, 0.062), c(0.0339, 0.0435, 0.0616, 0.0917, 0.0282, 0.0909, 0.095, 0.0695), method = "GENQM", weights = 1 / c(0.0339, 0.0435, 0.0616, 0.0917, 0.0282, 0.0909, 0.095, 0.0695), control = tight)))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
