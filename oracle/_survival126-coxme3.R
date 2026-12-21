# 1.26.0 experiment 3: coxme's sparse rule with two terms and with slopes, the order of the terms, a variance at the
# boundary (no group effect), anova of one fit with two terms (at the top level), the null data set of experiment 2
# (log 3)
suppressPackageStartupMessages({ library(coxme); library(survival); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
info <- function(f) {
  v <- as.matrix(f$variance)
  list(fixef = as.list(fixef(f)), ranef = lapply(ranef(f), function(r) if (is.matrix(r)) list(m = unname(r), rn = rownames(r), cn = colnames(r)) else as.list(r)),
    varcorr = lapply(VarCorr(f), function(r) if (is.matrix(r)) list(m = unname(r), rn = rownames(r), cn = colnames(r)) else as.list(r)),
    vcov = unname(as.matrix(vcov(f))), variance = unname(v), loglik = unname(f$loglik), df = unname(f$df),
    iter = unname(f$iter), lp = unname(f$linear.predictor), n = unname(f$n), print = capture.output(print(f)))
}
set.seed(11)
n <- 400
d <- data.frame(g1 = sample(1:80, n, replace = TRUE), g2 = sample(1:60, n, replace = TRUE), s = rep(1:2, n / 2),
  x = rnorm(n))
d$time <- rexp(n, exp(0.4 * d$x + rnorm(80, sd = 0.4)[d$g1] + rnorm(60, sd = 0.3)[d$g2] + d$x * rnorm(80, sd = 0.3)[d$g1]))
d$status <- rbinom(n, 1, 0.75)
out$data <- d
# two sparse terms, in both orders; a small term before a sparse one
out$two <- try1(info(coxme(Surv(time, status) ~ x + (1 | g1) + (1 | g2), data = d, vfixed = list(g1 = 0.2, g2 = 0.1))))
out$twoRev <- try1(info(coxme(Surv(time, status) ~ x + (1 | g2) + (1 | g1), data = d, vfixed = list(g2 = 0.1, g1 = 0.2))))
out$twoDense <- try1(info(coxme(Surv(time, status) ~ x + (1 | g1) + (1 | g2), data = d, vfixed = list(g1 = 0.2, g2 = 0.1), sparse = c(1000, 0.02))))
out$smallFirst <- try1(info(coxme(Surv(time, status) ~ x + (1 | s) + (1 | g1), data = d, vfixed = list(s = 0.2, g1 = 0.2))))
# a correlated intercept and slope with 80 groups (sparse), and a slope alone
out$slopeSparse <- try1(info(coxme(Surv(time, status) ~ x + (1 + x | g1), data = d,
  vfixed = list(g1 = c(Intercept = 0.2, x = 0.1, cor = 0.3)))))
out$slopeDense <- try1(info(coxme(Surv(time, status) ~ x + (1 + x | g1), data = d, sparse = c(1000, 0.02),
  vfixed = list(g1 = c(Intercept = 0.2, x = 0.1, cor = 0.3)))))
out$slopeOnlySparse <- try1(info(coxme(Surv(time, status) ~ x + (x | g1), data = d, vfixed = list(g1 = 0.1))))
out$slopeOnlyDense <- try1(info(coxme(Surv(time, status) ~ x + (x | g1), data = d, vfixed = list(g1 = 0.1), sparse = c(1000, 0.02))))
# the default fit (variances estimated) with 80 sparse groups
out$fitSparse <- try1(info(coxme(Surv(time, status) ~ x + (1 | g1), data = d)))
out$fitDenseTight <- try1(info(coxme(Surv(time, status) ~ x + (1 | g1), data = d, sparse = c(1000, 0.02),
  optpar = list(method = "BFGS", control = list(reltol = 1e-13)))))
# no group effect: the variance runs to the boundary
set.seed(5)
z <- data.frame(g = rep(1:10, each = 20), x = rnorm(200))
z$time <- rexp(200, exp(0.5 * z$x)); z$status <- rbinom(200, 1, 0.8)
out$nullData <- z
out$null <- try1(info(coxme(Surv(time, status) ~ x + (1 | g), data = z)))
out$nullTight <- try1(info(coxme(Surv(time, status) ~ x + (1 | g), data = z, optpar = list(method = "BFGS", control = list(reltol = 1e-13)))))
out$nullCoxph <- unname(coxph(Surv(time, status) ~ x, data = z)$loglik)
out$nullGrid <- lapply(c(1e-6, 1e-4, 1e-2), function(th) unname(coxme(Surv(time, status) ~ x + (1 | g), data = z, vfixed = th)$loglik))
# anova of one fit with two fixed terms, at the top level
lung2 <- subset(lung, !is.na(inst) & !is.na(ph.ecog))
lung2$age10 <- (lung2$age - 60) / 10
m2 <- coxme(Surv(time, status) ~ ph.ecog + age10 + (1 | inst), data = lung2, vfixed = 0.05)
out$anovaSeq <- try1(anova(m2))
out$m2 <- info(m2)
out$m1 <- info(coxme(Surv(time, status) ~ ph.ecog + (1 | inst), data = lung2, vfixed = 0.05))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
