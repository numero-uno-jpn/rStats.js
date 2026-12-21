# edgeall coxme probe 2: with the sparse approximation, does R's inner Newton iteration stop before the maximum of
# the penalized partial likelihood? The data of probe 1 (52 and 399 groups of 2), the variance fixed at 0.25: the
# default fit and the fits with a tighter inner tolerance (coxme.control eps 1e-12, 1e-14, more iterations); the
# coefficient, the IPL and the penalized loglik. rStats.js's coefficient there: 0.5809029864430986 (52 groups) and
# 0.4818332386355259 (399), equal to its dense fit's. Public calls only. Written for rStats.js (no ported code).
suppressPackageStartupMessages(library(coxme))
set.seed(1402)
for (m in c(49, 50, 51, 52, 399)) {
  g <- rep(seq_len(m), each = 2)
  b <- rnorm(m, 0, 0.5)[g]
  x <- rnorm(2 * m)
  time <- round(rexp(2 * m, exp(0.5 * x + b)), 4) + 0.001
  status <- as.integer(runif(2 * m) < 0.8)
  if (!(m %in% c(52, 399))) next
  d <- data.frame(time, status, x, g)
  for (eps in c(1e-8, 1e-12, 1e-14)) {
    f <- coxme(Surv(time, status) ~ x + (1 | g), data = d, vfixed = 0.25, control = coxme.control(eps = eps, iter.max = 200))
    cat(sprintf("m=%d eps=%g coef %.17g IPL %.17g penalized %.17g\n", m, eps, fixef(f), f$loglik[2], f$loglik[3]))
  }
}
