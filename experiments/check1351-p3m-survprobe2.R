# 1.35.1 P3 (p3m): BUG-reg-15. survreg's log-likelihood term of one row at a given point (scale fixed at 1, the
# intercept given by init, maxiter 0) as a function of its z, against z - exp(z) (exact) and -exp(z) (right censored)
# of the extreme value distribution, and the gaussian and logistic terms far out.
# Run: cat experiments/check1351-p3m-survprobe2.R | Rscript --vanilla -   (x86_64 R, rstats-oracle-amd64:4.6.2)
suppressPackageStartupMessages(library(survival))
base <- c(-0.5, 0, 0.5)
ll <- function(y, ev, dist) {
  f <- survreg(Surv(y, ev) ~ 1, dist = dist, scale = 1, init = 0, control = survreg.control(maxiter = 0))
  f$loglik[2]
}
for (dist in c("extreme", "gaussian", "logistic")) {
  l0 <- ll(base, rep(1, 3), dist)
  for (z in c(1, 5, 10, 20, 30, 35, 36, 37, 38, 40, 50, 100, 200, 500, 700, 709, 710, 720, 800, 1000, 1e4, 1e6, -10, -40, -100, -1000, -1e6)) {
    te <- ll(c(base, z), c(rep(1, 3), 1), dist) - l0
    tc <- ll(c(base, z), c(rep(1, 3), 0), dist) - l0
    cat(dist, "z", format(z), "exact", format(te, digits = 17), "right", format(tc, digits = 17), "\n")
  }
}
