# 1.26.0 experiment 4: coxme's vfixed for two terms and for correlated slopes (the forms R accepts), the sparse fits
# with a tight inner tolerance (the sparse approximation without R's early stop), two sparse terms and their order,
# slopes with 80 groups (log 4)
suppressPackageStartupMessages({ library(coxme); library(survival); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
info <- function(f) {
  list(fixef = as.list(fixef(f)), ranef = lapply(ranef(f), function(r) if (is.matrix(r)) list(m = unname(r), rn = rownames(r), cn = colnames(r)) else list(v = unname(r), n = names(r))),
    varcorr = lapply(VarCorr(f), function(r) if (is.matrix(r)) list(m = unname(r), rn = rownames(r), cn = colnames(r)) else as.list(r)),
    vcov = unname(as.matrix(vcov(f))), loglik = unname(f$loglik), df = unname(f$df), iter = unname(f$iter))
}
set.seed(11)
n <- 400
d <- data.frame(g1 = sample(1:80, n, replace = TRUE), g2 = sample(1:60, n, replace = TRUE), s = rep(1:2, n / 2),
  x = rnorm(n))
d$time <- rexp(n, exp(0.4 * d$x + rnorm(80, sd = 0.4)[d$g1] + rnorm(60, sd = 0.3)[d$g2] + d$x * rnorm(80, sd = 0.3)[d$g1]))
d$status <- rbinom(n, 1, 0.75)
fm <- Surv(time, status) ~ x + (1 | g1) + (1 | g2)
out$two <- try1(info(coxme(fm, data = d, vfixed = list(0.2, 0.1))))
out$twoTight <- try1(info(coxme(fm, data = d, vfixed = list(0.2, 0.1), eps = 1e-13, iter.max = 200)))
out$twoDense <- try1(info(coxme(fm, data = d, vfixed = list(0.2, 0.1), sparse = c(1000, 0.02))))
out$twoRev <- try1(info(coxme(Surv(time, status) ~ x + (1 | g2) + (1 | g1), data = d, vfixed = list(0.1, 0.2), eps = 1e-13, iter.max = 200)))
out$smallFirst <- try1(info(coxme(Surv(time, status) ~ x + (1 | s) + (1 | g1), data = d, vfixed = list(0.2, 0.2), eps = 1e-13, iter.max = 200)))
out$smallFirstDense <- try1(info(coxme(Surv(time, status) ~ x + (1 | s) + (1 | g1), data = d, vfixed = list(0.2, 0.2), sparse = c(1000, 0.02))))
# the forms of vfixed for a correlated term
fs <- Surv(time, status) ~ x + (1 + x | g1)
out$cor1 <- try1(info(coxme(fs, data = d, vfixed = list(c(0.2, 0.1, 0.3)))))
out$cor2 <- try1(info(coxme(fs, data = d, vfixed = list(g1 = c(0.2, 0.1, 0.3)))))
out$cor3 <- try1(info(coxme(fs, data = d, vfixed = c(0.2, 0.1, 0.3))))
out$cor1Dense <- try1(info(coxme(fs, data = d, vfixed = list(c(0.2, 0.1, 0.3)), sparse = c(1000, 0.02))))
out$cor1Tight <- try1(info(coxme(fs, data = d, vfixed = list(c(0.2, 0.1, 0.3)), eps = 1e-13, iter.max = 200)))
out$slopeOnly <- try1(info(coxme(Surv(time, status) ~ x + (x | g1), data = d, vfixed = 0.1, eps = 1e-13, iter.max = 200)))
out$slopeOnlyDense <- try1(info(coxme(Surv(time, status) ~ x + (x | g1), data = d, vfixed = 0.1, sparse = c(1000, 0.02))))
# rats: the sparse fits with a tight inner tolerance at the variances of experiment 1
out$ratsTight <- lapply(c(0.05, 0.2, 0.5, 1, 2), function(th) try1(info(coxme(Surv(time, status) ~ rx + (1 | litter), data = rats, vfixed = th, eps = 1e-13, iter.max = 200))))
out$ratsDenseTight <- lapply(c(1, 2), function(th) try1(info(coxme(Surv(time, status) ~ rx + (1 | litter), data = rats, vfixed = th, eps = 1e-13, iter.max = 200, sparse = c(1000, 0.02)))))
# the estimated correlated term (dense, tight)
out$corFit <- try1(info(coxme(fs, data = d, sparse = c(1000, 0.02), optpar = list(method = "BFGS", control = list(reltol = 1e-12)))))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
