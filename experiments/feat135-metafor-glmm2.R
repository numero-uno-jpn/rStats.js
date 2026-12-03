# 1.35.0 metafor, the rest, experiment 9: rma.glmm's experimental measures RR and RD (UM.FS, UM.RS) and PLN and PR
# (single groups): the parts of the fits (as experiment 4 of 1.27.0), EE and ML, a moderator, the warnings, and the
# escalc values of PLN and PR (log 4).
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); if (is.list(r)) r$warnings <- w; r }
info <- function(f) list(beta = unname(as.vector(f$beta)), se = unname(f$se), zval = unname(f$zval), pval = unname(f$pval),
  ci.lb = unname(f$ci.lb), ci.ub = unname(f$ci.ub), vb = unname(as.matrix(f$vb)), tau2 = f$tau2, sigma2 = f$sigma2,
  QE.Wld = f$QE.Wld, QEp.Wld = f$QEp.Wld, QE.LRT = f$QE.LRT, QEp.LRT = f$QEp.LRT, QM = f$QM, QMp = f$QMp, I2 = f$I2, H2 = f$H2,
  k = f$k, p = f$p, fitstats = unname(as.matrix(fitstats(f))), yi = unname(as.vector(f$yi)), vi = unname(as.vector(f$vi)),
  names = rownames(f$beta))
b <- dat.bcg
out$bcg <- list(ai = b$tpos, bi = b$tneg, ci = b$cpos, di = b$cneg, ablat = b$ablat)
for (m in c("RR", "RD")) for (md in c("UM.FS", "UM.RS")) for (me in c("ML", "EE"))
  out[[paste0(m, md, me)]] <- try1(info(rma.glmm(measure = m, ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, model = md, method = me)))
out$RRmods <- try1(info(rma.glmm(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, mods = ~ ablat, data = b)))
for (m in c("PLN", "PR")) for (me in c("ML", "EE")) out[[paste0(m, me)]] <- try1(info(rma.glmm(measure = m, xi = tpos, ni = tpos + tneg, data = b, method = me)))
out$PLNmods <- try1(info(rma.glmm(measure = "PLN", xi = tpos, ni = tpos + tneg, mods = ~ ablat, data = b)))
out$PLNagq1 <- try1(info(rma.glmm(measure = "PLN", xi = tpos, ni = tpos + tneg, data = b, nAGQ = 1)))
out$escPLN <- try1(as.list(escalc("PLN", xi = tpos, ni = tpos + tneg, data = b)[, c("yi", "vi")]))
out$escPR <- try1(as.list(escalc("PR", xi = tpos, ni = tpos + tneg, data = b)[, c("yi", "vi")]))
# a zero count (PLN), and proportions near 1 (PR)
x0 <- c(0, 3, 5, 2, 8, 1); n0 <- c(20, 25, 30, 15, 40, 22)
out$zero <- list(xi = x0, ni = n0)
for (m in c("PLN", "PR")) out[[paste0("zero", m)]] <- try1(info(rma.glmm(measure = m, xi = x0, ni = n0)))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
