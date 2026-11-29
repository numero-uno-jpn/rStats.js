# 1.25.0 experiment 3: clmm on the wine data: the parameters, names, covariance, random effects, conditional
# variances, VarCorr, quadrature, random slopes, crossed and nested terms, anova (log 3)
suppressPackageStartupMessages({ library(ordinal); library(jsonlite) })
out <- list(); W <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { W[[length(W) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
info <- function(f) list(names = names(coef(f)), coef = unname(coef(f)), logLik = as.numeric(logLik(f)),
  df = attr(logLik(f), "df"), vcov = unname(vcov(f)), vcovNames = rownames(vcov(f)), alpha = f$alpha, beta = f$beta,
  stDev = f$stDev, tau = f$tau, Niter = f$Niter, condH = f$cond.H, gradient = f$gradient, optPar = f$optRes$par, optObjective = f$optRes$objective, optCode = f$optRes$convergence, optIter = f$optRes$iterations, optMessage = f$optRes$message,
  ranef = lapply(ranef(f), function(d) list(rows = rownames(d), cols = colnames(d), v = unname(as.matrix(d)))),
  condVar = lapply(condVar(f), function(d) unname(as.matrix(d))),
  varCorr = lapply(VarCorr(f), function(m) list(v = unname(as.matrix(m)), sd = attr(m, "stddev"), dimnames = dimnames(m))),
  summary = unname(coef(summary(f))), summaryRows = rownames(coef(summary(f))), summaryCols = colnames(coef(summary(f))),
  fitted = unname(fitted(f)), nobs = nobs(f), edf = f$edf, AIC = AIC(f), Hessian = unname(f$Hessian),
  print = capture.output(print(summary(f))))
tightC <- clmm.control(gradTol = 1e-10, rel.tol = 1e-15, eval.max = 5000, iter.max = 5000)
out$m1 <- try1(info(clmm(rating ~ temp + contact + (1 | judge), data = wine)))
out$m1tight <- try1(info(clmm(rating ~ temp + contact + (1 | judge), data = wine, control = tightC)))
for (q in c(3, 5, 10, -10)) out[[paste0("agq", q)]] <- try1(info(clmm(rating ~ temp + contact + (1 | judge), data = wine, nAGQ = q, control = tightC)))
out$probitEqui <- try1(info(clmm(rating ~ temp + contact + (1 | judge), data = wine, link = "probit", threshold = "equidistant", control = tightC)))
out$slope <- try1(info(clmm(rating ~ temp + contact + (1 + temp | judge), data = wine, control = tightC)))
out$crossed <- try1(info(clmm(rating ~ temp + contact + (1 | judge) + (1 | bottle), data = wine, control = tightC)))
out$nested <- try1(info(clmm(rating ~ temp + contact + (1 | judge/bottle), data = wine, control = tightC)))
wv <- wine; wv$w <- rep(c(1, 2), 36)
out$weights <- try1(info(clmm(rating ~ temp + contact + (1 | judge), data = wv, weights = w, control = tightC)))
m0 <- clmm(rating ~ temp + (1 | judge), data = wine)
m1 <- clmm(rating ~ temp + contact + (1 | judge), data = wine)
a <- anova(m0, m1); out$anova <- list(rows = rownames(a), cols = colnames(a), v = lapply(a, unname))
c0 <- clm(rating ~ temp + contact, data = wine)
a <- try1(anova(c0, m1)); out$anovaClm <- if (is.data.frame(a)) list(rows = rownames(a), v = lapply(a, unname)) else a
out$methodsPredict <- try1(predict(m1))
out$warnings <- W
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
