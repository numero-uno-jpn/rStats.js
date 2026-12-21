# 1.26.0 experiment 1: coxme with a random intercept: the parts of the fit, the extractors, the printout, vfixed
# (the objective at a given variance), a candidate formula of the integrated partial likelihood, the sparse
# approximation, a tight optimiser, nested terms (log 1)
suppressPackageStartupMessages({ library(coxme); library(survival); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
info <- function(f) {
  v <- as.matrix(f$variance)
  list(fixef = as.list(fixef(f)), ranef = lapply(ranef(f), as.list), varcorr = lapply(VarCorr(f), as.list),
    vcov = unname(as.matrix(vcov(f))), variance = unname(v), loglik = unname(f$loglik), df = unname(f$df),
    iter = unname(f$iter), u = unname(f$u), means = unname(f$means), scale = unname(f$scale),
    lp = unname(f$linear.predictor), n = unname(f$n), llPen = as.numeric(logLik(f)), llPenDf = attr(logLik(f), "df"),
    llInt = as.numeric(logLik(f, type = "integrated")), llIntDf = attr(logLik(f, type = "integrated"), "df"),
    predLp = unname(predict(f, type = "lp")), predRisk = unname(predict(f, type = "risk")),
    print = capture.output(print(f)))
}
# the log partial likelihood at given linear predictors (a coxph fit with only an offset)
plAt <- function(eta, data, form) as.numeric(coxph(form, data = cbind(data, eta = eta), ties = "efron")$loglik)
rats2 <- rats
out$ratsN <- c(nrow(rats), length(unique(rats$litter)))
f1 <- coxme(Surv(time, status) ~ rx + (1 | litter), data = rats)
out$rats <- try1(info(f1))
# the same, with the sparse approximation off (sparse needs more levels than this)
f1d <- coxme(Surv(time, status) ~ rx + (1 | litter), data = rats, sparse = c(1000, 0.02))
out$ratsDense <- try1(info(f1d))
# the optimiser run to a tight tolerance
f1t <- coxme(Surv(time, status) ~ rx + (1 | litter), data = rats, sparse = c(1000, 0.02),
  optpar = list(method = "BFGS", control = list(reltol = 1e-13)))
out$ratsTight <- try1(info(f1t))
# the objective at given variances (sparse off and on)
out$vfixed <- lapply(c(0.05, 0.2, 0.5, 1, 2), function(th) {
  g <- coxme(Surv(time, status) ~ rx + (1 | litter), data = rats, vfixed = th, sparse = c(1000, 0.02))
  gsp <- coxme(Surv(time, status) ~ rx + (1 | litter), data = rats, vfixed = th)
  b <- ranef(g)[[1]]; idx <- match(as.character(rats$litter), names(b))
  eta <- fixef(g) * rats$rx + b[idx]
  pl <- plAt(eta, rats, Surv(time, status) ~ offset(eta))
  v <- as.matrix(g$variance); q <- length(b)
  vbb <- v[(q + 1):nrow(v), (q + 1):nrow(v), drop = FALSE]
  # log|H_bb| = log|V_betabeta| - log|V| (V = H^-1, the Schur complement)
  logHbb <- as.numeric(determinant(vbb)$modulus) - as.numeric(determinant(v)$modulus)
  list(theta = th, info = info(g), sparseLoglik = unname(gsp$loglik), sparseFixef = unname(fixef(gsp)),
    sparseDf = unname(gsp$df), sparseVcov = unname(as.matrix(vcov(gsp))), pl = pl, penalty = sum(b^2) / (2 * th),
    logHbb = logHbb, cand = pl - sum(b^2) / (2 * th) - 0.5 * q * log(th) - 0.5 * logHbb)
})
# the fixed-effects fit for the comparison and anova
c1 <- coxph(Surv(time, status) ~ rx, data = rats)
out$coxph <- list(coef = unname(coef(c1)), loglik = c1$loglik)
an <- try1(anova(c1, f1d))
out$anova2 <- try1(list(table = lapply(as.data.frame(an), function(x) unname(x)), names = names(an), rows = rownames(an), print = capture.output(print(an))))
an1 <- try1(anova(f1d))
out$anova1 <- try1(list(table = lapply(as.data.frame(an1), function(x) unname(x)), names = names(an1), rows = rownames(an1), print = capture.output(print(an1))))
# eortc: 37 centres (dense), and a nested term
e2 <- coxme(Surv(y, uncens) ~ trt + (1 | center), data = eortc)
out$eortc <- try1(info(e2))
out$eortcTight <- try1(info(coxme(Surv(y, uncens) ~ trt + (1 | center), data = eortc,
  optpar = list(method = "BFGS", control = list(reltol = 1e-13)))))
e3 <- coxme(Surv(y, uncens) ~ trt + (1 | center/trt), data = eortc)
out$eortcNested <- try1(info(e3))
out$eortcNestedTight <- try1(info(coxme(Surv(y, uncens) ~ trt + (1 | center/trt), data = eortc,
  optpar = list(method = "BFGS", control = list(reltol = 1e-13)))))
out$eortcNestedFixed <- try1(info(coxme(Surv(y, uncens) ~ trt + (1 | center/trt), data = eortc,
  vfixed = list(0.02, 0.1))))
out$eortcN <- c(nrow(eortc), length(unique(eortc$center)))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
