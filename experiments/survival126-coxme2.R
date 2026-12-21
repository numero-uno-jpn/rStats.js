# 1.26.0 experiment 2: coxme beyond one intercept: random slopes (correlated and not), shrinkage terms (x | 1),
# crossed terms, strata, Breslow ties, case weights, counting-process data, the sparse rule (which levels), anova
# with two fixed terms, predict, vinit, the order of the random effects, errors (log 2)
suppressPackageStartupMessages({ library(coxme); library(survival); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
info <- function(f) {
  v <- as.matrix(f$variance)
  list(fixef = as.list(fixef(f)), ranef = lapply(ranef(f), function(r) if (is.matrix(r)) list(m = unname(r), rn = rownames(r), cn = colnames(r)) else as.list(r)),
    varcorr = lapply(VarCorr(f), function(r) if (is.matrix(r)) list(m = unname(r), rn = rownames(r), cn = colnames(r)) else as.list(r)),
    vcov = unname(as.matrix(vcov(f))), variance = unname(v), loglik = unname(f$loglik), df = unname(f$df),
    iter = unname(f$iter), lp = unname(f$linear.predictor), n = unname(f$n),
    predLp = unname(predict(f, type = "lp")), predRisk = unname(predict(f, type = "risk")),
    print = capture.output(print(f)))
}
tight <- list(method = "BFGS", control = list(reltol = 1e-13))
lung2 <- subset(lung, !is.na(inst) & !is.na(ph.ecog))
lung2$age10 <- (lung2$age - 60) / 10
out$lungN <- c(nrow(lung2), length(unique(lung2$inst)))
# random slope with a random intercept (correlated by default?), and without the intercept
out$slope <- try1(info(coxme(Surv(time, status) ~ ph.ecog + (1 + age10 | inst), data = lung2, optpar = tight)))
out$slopeFixed <- try1(info(coxme(Surv(time, status) ~ ph.ecog + (1 + age10 | inst), data = lung2,
  vfixed = list(inst = c(0.05, 0.02, 0.3)))))
out$slopeOnly <- try1(info(coxme(Surv(time, status) ~ ph.ecog + (age10 | inst), data = lung2, optpar = tight)))
out$slopeUncor <- try1(info(coxme(Surv(time, status) ~ ph.ecog + (1 | inst) + (age10 | inst), data = lung2, optpar = tight)))
# shrinkage of covariates (no grouping): one variance for the columns
out$shrink <- try1(info(coxme(Surv(time, status) ~ age10 + (ph.ecog | 1), data = lung2, optpar = tight)))
out$shrinkFixed <- try1(info(coxme(Surv(time, status) ~ age10 + (ph.ecog | 1), data = lung2, vfixed = 0.3)))
# crossed terms: institution and sex
out$crossed <- try1(info(coxme(Surv(time, status) ~ ph.ecog + (1 | inst) + (1 | sex), data = lung2, optpar = tight)))
out$crossedFixed <- try1(info(coxme(Surv(time, status) ~ ph.ecog + (1 | inst) + (1 | sex), data = lung2, vfixed = c(0.1, 0.2))))
# strata, Breslow, weights
out$strata <- try1(info(coxme(Surv(time, status) ~ ph.ecog + strata(sex) + (1 | inst), data = lung2, vfixed = 0.1)))
out$breslow <- try1(info(coxme(Surv(time, status) ~ ph.ecog + (1 | inst), data = lung2, vfixed = 0.1, ties = "breslow")))
lw <- lung2; lw$w <- rep(c(1, 2, 0.5), length.out = nrow(lw))
out$weights <- try1(info(coxme(Surv(time, status) ~ ph.ecog + (1 | inst), data = lw, weights = w, vfixed = 0.1)))
out$fixedInst <- try1(info(coxme(Surv(time, status) ~ ph.ecog + (1 | inst), data = lung2, vfixed = 0.1)))
out$tightInst <- try1(info(coxme(Surv(time, status) ~ ph.ecog + (1 | inst), data = lung2, optpar = tight)))
# counting process (cgd), 128 subjects: the sparse rule applies
out$cgd <- try1(info(coxme(Surv(tstart, tstop, status) ~ treat + age + (1 | id), data = cgd, vfixed = 0.5)))
out$cgdDense <- try1(info(coxme(Surv(tstart, tstop, status) ~ treat + age + (1 | id), data = cgd, vfixed = 0.5, sparse = c(1000, 0.02))))
# the sparse rule with unequal groups: 60 groups, three of them large (more than 2 % of the rows)
set.seed(7)
g <- c(rep(1:3, each = 40), rep(4:60, each = 4))
sd <- data.frame(g = g, x = rnorm(length(g)))
sd$time <- rexp(nrow(sd), exp(0.5 * sd$x + rnorm(60, sd = 0.5)[sd$g]))
sd$status <- rbinom(nrow(sd), 1, 0.8)
out$sparseData <- sd
out$sparseMixed <- try1(info(coxme(Surv(time, status) ~ x + (1 | g), data = sd, vfixed = 0.3)))
out$sparseMixedDense <- try1(info(coxme(Surv(time, status) ~ x + (1 | g), data = sd, vfixed = 0.3, sparse = c(1000, 0.02))))
out$sparseMixed5 <- try1(info(coxme(Surv(time, status) ~ x + (1 | g), data = sd, vfixed = 0.3, sparse = c(50, 0.05))))
# anova with two fixed terms and one model (sequential), and two coxme fits
m2 <- coxme(Surv(time, status) ~ ph.ecog + age10 + (1 | inst), data = lung2, optpar = tight)
m1 <- coxme(Surv(time, status) ~ ph.ecog + (1 | inst), data = lung2, optpar = tight)
a1 <- try1(anova(m2)); out$anovaSeq <- try1(list(t = lapply(as.data.frame(a1), unname), rows = rownames(a1), names = names(a1)))
a2 <- try1(anova(m1, m2)); out$anova12 <- try1(list(t = lapply(as.data.frame(a2), unname), rows = rownames(a2), names = names(a2)))
out$m2 <- try1(info(m2))
# vinit, and errors
out$vinit <- try1(info(coxme(Surv(time, status) ~ ph.ecog + (1 | inst), data = lung2, vinit = 0.3)))
out$noRandom <- try1(coxme(Surv(time, status) ~ ph.ecog, data = lung2))
out$noFixed <- try1(info(coxme(Surv(time, status) ~ (1 | inst), data = lung2, vfixed = 0.1)))
out$newdata <- try1(predict(m1, newdata = lung2[1:3, ]))
# the order of nested random effects: the names
e3 <- coxme(Surv(y, uncens) ~ trt + (1 | center/trt), data = eortc, vfixed = list(0.02, 0.1))
out$nestedNames <- lapply(ranef(e3), names)
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
