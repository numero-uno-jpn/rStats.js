# 1.25.0 experiment 4: nominal_test's NA rows (experiment 2.9) with the default control; Theta for a numeric nominal
# effect; the objective of clmm at given parameters (iter.max = 0) and with a tight inner tolerance (log 4)
suppressPackageStartupMessages({ library(ordinal); library(jsonlite) })
out <- list(); W <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { W[[length(W) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
tab <- function(a) list(rows = rownames(a), v = lapply(a, unname))
set.seed(2); wz <- wine; wz$z <- round(rnorm(72), 2)
out$nomZtestDefault <- try1(tab(nominal_test(clm(rating ~ temp + z, data = wz))))
out$nomExistingDefault <- try1(tab(nominal_test(clm(rating ~ temp + contact, scale = ~ contact, data = wine))))
out$nomNomDefault <- try1(tab(nominal_test(clm(rating ~ temp, nominal = ~ contact, data = wine))))
tight <- clm.control(gradTol = 1e-13, relTol = 1e-13, maxIter = 1000L)
out$nomTightAgain <- try1(tab(nominal_test(clm(rating ~ temp + contact, data = wine, control = tight))))
out$scaTightAgain <- try1(tab(scale_test(clm(rating ~ temp + contact, data = wine, control = tight))))
mz <- clm(rating ~ temp, nominal = ~ z, data = wz)
out$ThetaZ <- mz$Theta; out$alphaMatZ <- mz$alpha.mat
mz2 <- clm(rating ~ temp, nominal = ~ z + contact, data = wz)
out$ThetaZ2 <- mz2$Theta
# clmm's objective at given parameters: the optimiser stopped before its first step
p0 <- c(-1.6, 1.5, 4.2, 6.1, 3, 1.8, log(1.1))
for (q in c(1, 5, -7)) {
  f <- try1(clmm(rating ~ temp + contact + (1 | judge), data = wine, start = p0, nAGQ = q, Hess = FALSE,
    control = clmm.control(iter.max = 0, eval.max = 1, gradTol = 1e-12, maxIter = 500)))
  out[[paste0("obj", q)]] <- if (is.list(f) && !is.null(f$error)) f else list(logLik = as.numeric(logLik(f)), par = unname(coef(f)), ranef = unname(as.matrix(ranef(f)$judge)), condVar = unname(as.matrix(condVar(f)$judge)), optIter = f$optRes$iterations)
}
p1 <- c(-1.6, 1.5, 4.2, 6.1, 3, 1.8, 1.0, 0.2, 0.1)
f <- try1(clmm(rating ~ temp + contact + (1 + temp | judge), data = wine, start = p1, Hess = FALSE,
  control = clmm.control(iter.max = 0, eval.max = 1, gradTol = 1e-12, maxIter = 500)))
out$objSlope <- if (is.list(f) && !is.null(f$error)) f else list(logLik = as.numeric(logLik(f)), par = unname(coef(f)), vc = unname(VarCorr(f)$judge), ranef = unname(as.matrix(ranef(f)$judge)))
p2 <- c(-1.6, 1.5, 4.2, 6.1, 3, 1.8, 1.1, 0.4)
f <- try1(clmm(rating ~ temp + contact + (1 | judge) + (1 | bottle), data = wine, start = p2, Hess = FALSE,
  control = clmm.control(iter.max = 0, eval.max = 1, gradTol = 1e-12, maxIter = 500)))
out$objCrossed <- if (is.list(f) && !is.null(f$error)) f else list(logLik = as.numeric(logLik(f)), par = unname(coef(f)), ranef = lapply(ranef(f), function(d) unname(as.matrix(d))))
f <- try1(clmm(rating ~ temp + contact + (1 | judge), data = wine, start = c(-1.6, 1.5, 4.2, 6.1, 3, 1.8, log(1.1)), link = "probit", threshold = "equidistant", Hess = FALSE,
  control = clmm.control(iter.max = 0, eval.max = 1, gradTol = 1e-12, maxIter = 500)))
out$objProbitErr <- if (is.list(f) && !is.null(f$error)) f else list(logLik = as.numeric(logLik(f)))
f <- try1(clmm(rating ~ temp + contact + (1 | judge), data = wine, start = c(-1, 1.4, 1.7, 1.0, log(0.6)), link = "probit", threshold = "equidistant", Hess = FALSE,
  control = clmm.control(iter.max = 0, eval.max = 1, gradTol = 1e-12, maxIter = 500)))
out$objProbitEqui <- if (is.list(f) && !is.null(f$error)) f else list(logLik = as.numeric(logLik(f)), ranef = unname(as.matrix(ranef(f)$judge)))
out$warnings <- W
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
