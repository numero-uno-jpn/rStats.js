# 1.35.1 P3 (tests group C, rma.mv post-fit): CS's rho below -1/(J - 1) (rStats.js's lower bound, the one of a
# positive semi-definite G; metafor's confint reaches -1) and the fits of hand-made cases 662 (two inner terms) and 652
# (inner, an outlier) of fuzz1351-tests-Cmvpost (experiments/check1351-cmvpost-log.md). Black-box probes.
# Run: Rscript --vanilla - < experiments/check1351-cmvpost-probe3.R
suppressPackageStartupMessages({ library(jsonlite); library(metafor) })
rec <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") })
  list(value = v, warnings = I(w))
}
cases <- list(
  c662 = data.frame(yi = c(0.088999999999999996, 0.80700000000000005, 0.012, 0.025000000000000001, 0.44600000000000001, -0.063, -0.029999999999999999, -0.043999999999999997, 0.5, -0.067000000000000004, 0.78500000000000003, 0.80800000000000005, 0.89400000000000002, 0.42199999999999999, 0.19500000000000001, 0.17799999999999999, 0.377, 0.308, 0.049000000000000002, 0.29299999999999998, 0.14599999999999999, 0.91900000000000004, 0.81100000000000005, 0.218, 0.029999999999999999, 0.24099999999999999, 0.53000000000000003, -0.052999999999999999), vi = c(0.022599999999999999, 0.092899999999999996, 0.016, 0.049399999999999999, 0.0814, 0.019099999999999999, 0.079600000000000004, 0.071400000000000005, 0.026100000000000002, 0.052999999999999999, 0.021399999999999999, 0.021399999999999999, 0.048899999999999999, 0.046699999999999998, 0.078700000000000006, 0.077499999999999999, 0.0106, 0.047800000000000002, 0.0344, 0.033399999999999999, 0.025999999999999999, 0.038699999999999998, 0.063200000000000006, 0.0109, 0.021299999999999999, 0.075800000000000006, 0.077700000000000005, 0.0436), study = c(1, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8, 9, 9, 9), inner = c("a", "b", "d", "b", "d", "b", "c", "b", "c", "d", "b", "c", "d", "a", "b", "c", "d", "a", "b", "c", "d", "a", "b", "c", "d", "a", "b", "d"), arm = c("t", "c", "t", "t", "c", "t", "c", "t", "c", "t", "t", "c", "t", "t", "c", "t", "c", "t", "c", "t", "c", "t", "c", "t", "c", "t", "c", "t"), stringsAsFactors = FALSE),
  c652 = data.frame(yi = c(-0.13100000000000001, -0.5, -0.33600000000000002, 0.35999999999999999, 0.035999999999999997, -0.38400000000000001, 0.42799999999999999, 0.024, 0.39500000000000002, 1.093, 0.48299999999999998, 0.16, -0.40300000000000002, 0.41299999999999998, 0.41999999999999998, 0.025999999999999999, 0.014, 0.0060000000000000001, 0.308, 135.43700000000001, 0.47099999999999997, 0.19700000000000001), vi = c(0.080299999999999996, 0.056899999999999999, 0.089999999999999997, 0.018100000000000002, 0.040599999999999997, 0.077200000000000005, 0.041399999999999999, 0.064699999999999994, 0.025600000000000001, 0.081900000000000001, 0.033500000000000002, 0.011900000000000001, 0.069699999999999998, 0.062799999999999995, 0.0146, 0.028199999999999999, 0.067500000000000004, 0.0141, 0.0545, 0.095899999999999999, 0.017100000000000001, 0.0109), study = c(1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 6, 7, 7, 7), inner = c("a", "c", "d", "a", "b", "c", "d", "a", "b", "c", "d", "a", "b", "c", "b", "c", "a", "b", "d", "b", "c", "d"), arm = c("t", "c", "t", "t", "c", "t", "c", "t", "c", "t", "c", "t", "c", "t", "t", "c", "t", "c", "t", "t", "c", "t"), stringsAsFactors = FALSE))
st <- function(f) list(sigma2 = f$sigma2, tau2 = f$tau2, rho = f$rho, gamma2 = f$gamma2, phi = f$phi, ll = as.numeric(logLik(f)), conv = f$optim$convergence)
out <- list()
d <- cases$c662
out$c662_default <- rec(st(rma.mv(yi, vi, random = list(~ inner | study, ~ arm | study), struct = c("CS", "CS"), data = d)))
out$c662_tight <- rec(st(rma.mv(yi, vi, random = list(~ inner | study, ~ arm | study), struct = c("CS", "CS"), data = d, control = list(rel.tol = 1e-12, iter.max = 5000, eval.max = 10000))))
for (r in c(-0.9, -0.5, -0.34, -0.2, 0, 0.276)) out[[sprintf("c662_rho%g", r)]] <- rec(st(rma.mv(yi, vi, random = list(~ inner | study, ~ arm | study), struct = c("CS", "CS"), rho = r, data = d)))
d <- cases$c652
out$c652_default <- rec(st(rma.mv(yi, vi, random = ~ inner | study, struct = "CS", data = d)))
for (r in c(-1, -0.9, -0.5, -0.34, -0.3)) out[[sprintf("c652_rho%g", r)]] <- rec(st(rma.mv(yi, vi, random = ~ inner | study, struct = "CS", rho = r, data = d)))
out$c652_J <- length(unique(d$inner))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), "\n")
