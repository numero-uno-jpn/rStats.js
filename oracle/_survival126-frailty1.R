# 1.26.0 experiment 5: coxph with a frailty term: the gamma (em, aic, df, fixed) and gaussian (reml, aic, df, fixed)
# frailties, sparse and not, the parts of the fit (coefficients, frail, theta, var and var2, df, loglik, history), the
# printout, the penalty at the solution (from a coxph fit with only an offset) (log 5)
suppressPackageStartupMessages({ library(survival); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
info <- function(f, data, grp) {
  h <- f$history[[1]]
  fr <- f$frail
  eta <- f$linear.predictors
  pl <- coxph(Surv(time, status) ~ offset(eta), data = cbind(data, eta = eta))$loglik
  list(coef = unname(coef(f)), names = names(coef(f)), frail = unname(fr), theta = h$theta, cLoglik = h$c.loglik,
    history = if (is.null(h$history)) NULL else unname(h$history), done = h$done, var = unname(f$var), var2 = unname(f$var2),
    df = unname(f$df), loglik = unname(f$loglik), iter = unname(f$iter), penalty = unname(f$penalty),
    lp = unname(eta), means = unname(f$means), pl = pl, nevent = f$nevent, n = f$n,
    summaryCoef = unname(summary(f)$coefficients), summaryRows = rownames(summary(f)$coefficients),
    summaryCols = colnames(summary(f)$coefficients), print = capture.output(print(f)))
}
r <- rats
out$gammaEm <- try1(info(coxph(Surv(time, status) ~ rx + frailty(litter), data = r), r))
out$gammaEmTight <- try1(info(coxph(Surv(time, status) ~ rx + frailty(litter, eps = 1e-12), data = r, control = coxph.control(eps = 1e-13, iter.max = 100, outer.max = 100)), r))
out$gammaFixed <- lapply(c(0.1, 0.5, 1, 2), function(th) try1(info(coxph(Surv(time, status) ~ rx + frailty(litter, theta = th), data = r, control = coxph.control(eps = 1e-13, iter.max = 100)), r)))
out$gammaFixedDefault <- try1(info(coxph(Surv(time, status) ~ rx + frailty(litter, theta = 1), data = r), r))
out$gammaDf <- try1(info(coxph(Surv(time, status) ~ rx + frailty(litter, df = 10), data = r), r))
out$gammaAic <- try1(info(coxph(Surv(time, status) ~ rx + frailty(litter, method = "aic"), data = r), r))
out$gammaNonSparse <- try1(info(coxph(Surv(time, status) ~ rx + frailty(litter, theta = 1, sparse = FALSE), data = r, control = coxph.control(eps = 1e-13, iter.max = 100)), r))
out$gaussReml <- try1(info(coxph(Surv(time, status) ~ rx + frailty(litter, distribution = "gaussian"), data = r), r))
out$gaussRemlTight <- try1(info(coxph(Surv(time, status) ~ rx + frailty(litter, distribution = "gaussian"), data = r, control = coxph.control(eps = 1e-13, iter.max = 100, outer.max = 100)), r))
out$gaussFixed <- lapply(c(0.1, 0.5, 1, 2), function(th) try1(info(coxph(Surv(time, status) ~ rx + frailty.gaussian(litter, theta = th), data = r, control = coxph.control(eps = 1e-13, iter.max = 100)), r)))
out$gaussFixedNonSparse <- try1(info(coxph(Surv(time, status) ~ rx + frailty.gaussian(litter, theta = 1, sparse = FALSE), data = r, control = coxph.control(eps = 1e-13, iter.max = 100)), r))
out$gaussDf <- try1(info(coxph(Surv(time, status) ~ rx + frailty.gaussian(litter, df = 10), data = r), r))
out$gaussAic <- try1(info(coxph(Surv(time, status) ~ rx + frailty.gaussian(litter, method = "aic"), data = r), r))
# fewer groups (not sparse by default: 5 or fewer), the lung institutions (18 levels) and kidney (38 subjects)
l <- subset(lung, !is.na(inst))
out$lungDf4 <- try1(info(coxph(Surv(time, status) ~ age + frailty(inst, df = 4), data = l), l))
out$lungGauss <- try1(info(coxph(Surv(time, status) ~ age + frailty.gaussian(inst), data = l), l))
k <- kidney
out$kidney <- try1(info(coxph(Surv(time, status) ~ age + sex + frailty(id), data = k), k))
out$kidneyGauss <- try1(info(coxph(Surv(time, status) ~ age + sex + frailty(id, dist = "gauss"), data = k), k))
l5 <- subset(lung, !is.na(ph.ecog)); l5$g <- l5$ph.ecog + 1
out$small <- try1(info(coxph(Surv(time, status) ~ age + frailty(g, theta = 0.3), data = l5, control = coxph.control(eps = 1e-13, iter.max = 100)), l5))
out$smallGauss <- try1(info(coxph(Surv(time, status) ~ age + frailty.gaussian(g, theta = 0.3), data = l5, control = coxph.control(eps = 1e-13, iter.max = 100)), l5))
# Breslow ties and strata
out$breslow <- try1(info(coxph(Surv(time, status) ~ rx + frailty(litter, theta = 1), data = r, ties = "breslow", control = coxph.control(eps = 1e-13, iter.max = 100)), r))
out$strata <- try1(info(coxph(Surv(time, status) ~ rx + strata(sex) + frailty(litter, theta = 1), data = r, control = coxph.control(eps = 1e-13, iter.max = 100)), r))
out$anova <- try1(capture.output(print(anova(coxph(Surv(time, status) ~ rx + frailty(litter), data = r)))))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
