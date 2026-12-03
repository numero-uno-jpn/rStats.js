# 1.35.0 metafor, the rest, experiment 1: the estimators PMM, GENQ and GENQM of rma.uni (log 1). bcg (RR) with and
# without a moderator, user weights (GENQ needs them), the fields of the fits, the tolerance of the root search.
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); if (is.list(r)) r$warnings <- w; r }
info <- function(f) list(beta = unname(as.vector(f$beta)), se = unname(f$se), ci.lb = unname(f$ci.lb), ci.ub = unname(f$ci.ub),
  vb = unname(as.matrix(f$vb)), tau2 = f$tau2, se.tau2 = f$se.tau2, QE = f$QE, QM = f$QM, I2 = f$I2, H2 = f$H2, R2 = f[["R2"]],
  weights = unname(weights(f)), fitstats = unname(as.matrix(fitstats(f))), print = capture.output(print(f)))
d <- escalc("RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)
out$bcg <- list(yi = as.vector(d$yi), vi = as.vector(d$vi), ablat = d$ablat, n = dat.bcg$tpos + dat.bcg$tneg + dat.bcg$cpos + dat.bcg$cneg)
n <- out$bcg$n
tight <- list(tol = 1e-12)
for (m in c("PMM", "GENQ", "GENQM", "PM")) {
  out[[m]] <- try1(info(rma(yi, vi, data = d, method = m)))
  out[[paste0(m, "tight")]] <- try1(info(rma(yi, vi, data = d, method = m, control = tight)))
  out[[paste0(m, "w")]] <- try1(info(rma(yi, vi, data = d, method = m, weights = n, control = tight)))
  out[[paste0(m, "mods")]] <- try1(info(rma(yi, vi, mods = ~ ablat, data = d, method = m, weights = n, control = tight)))
  out[[paste0(m, "ci")]] <- try1(unname(as.matrix(confint(rma(yi, vi, data = d, method = m, weights = n, control = tight))$random)))
}
# GENQ with weights 1/vi (DL) and 1 (HE)
out$GENQdl <- try1(info(rma(yi, vi, data = d, method = "GENQ", weights = 1 / vi)))
out$GENQhe <- try1(info(rma(yi, vi, data = d, method = "GENQ", weights = rep(1, 13))))
out$DL <- try1(info(rma(yi, vi, data = d, method = "DL")))
out$HE <- try1(info(rma(yi, vi, data = d, method = "HE")))
# user weights with other estimators (beta from the weights?)
out$REMLw <- try1(info(rma(yi, vi, data = d, method = "REML", weights = n)))
out$DLw <- try1(info(rma(yi, vi, data = d, method = "DL", weights = n)))
out$EEw <- try1(info(rma(yi, vi, data = d, method = "EE", weights = n)))
# GENQM with weights 1/vi: the median-unbiased DL
out$GENQMdl <- try1(info(rma(yi, vi, data = d, method = "GENQM", weights = 1 / vi, control = tight)))
out$PMMmods <- try1(info(rma(yi, vi, mods = ~ ablat, data = d, method = "PMM", control = tight)))
out$PMMmodsT <- try1(info(rma(yi, vi, mods = ~ ablat, data = d, method = "PMM", test = "knha", control = tight)))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
