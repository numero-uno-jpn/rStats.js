# 1.35.1 P1 (third part): rma.mv with intercept = FALSE and no moderators fits the intercept (fuzz1351-tests-metamv).
# Does rma.uni (and rma.glmm) do the same? dat.bcg's log risk ratios. Public calls only.
suppressPackageStartupMessages(library(metafor))
d <- escalc(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)
w <- character(0)
f <- withCallingHandlers(rma(yi, vi, data = d, intercept = FALSE), warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") })
cat(sprintf("rma.uni: p %d beta %.15g tau2 %.15g warnings: %s\n", f$p, f$beta[1], f$tau2, paste(w, collapse = "; ")))
g <- rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg, intercept = FALSE, method = "EE")
cat(sprintf("rma.glmm EE: p %d beta %.15g\n", g$p, g$beta[1]))
