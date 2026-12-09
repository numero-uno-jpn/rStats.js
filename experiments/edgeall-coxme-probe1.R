# edgeall coxme probe 1: where coxme's sparse approximation starts with a fixed effect, and R's IPL at a fixed theta
# (experiments/edgeall-log.md, after the outside reader's answer experiments/edgeall-coxme-sparse-question.md):
# the data of sizeedge-models (groups of 2 rows), 49 to 52 and 399 groups. For each: the default fit, the fit with
# sparse = c(1e6, .02) (never sparse) and the fits with the variance fixed at 0.25 (vfixed), with their IPL and
# coefficient. Public calls only. Written for rStats.js (no ported code).
suppressPackageStartupMessages({ library(coxme); library(jsonlite) })
num <- function(v) I(sprintf("%.17g", as.numeric(v)))
set.seed(1402)
out <- list()
for (m in c(49, 50, 51, 52, 399)) {
  g <- rep(seq_len(m), each = 2)
  b <- rnorm(m, 0, 0.5)[g]
  x <- rnorm(2 * m)
  time <- round(rexp(2 * m, exp(0.5 * x + b)), 4) + 0.001
  status <- as.integer(runif(2 * m) < 0.8)
  d <- data.frame(time, status, x, g)
  one <- function(...) { f <- coxme(Surv(time, status) ~ x + (1 | g), data = d, ...); list(coef = num(fixef(f)), theta = num(unlist(VarCorr(f))), ipl = num(f$loglik[2])) }
  out[[length(out) + 1]] <- list(m = m, time = num(time), status = num(status), x = num(x), g = num(g),
    default = one(), dense = one(sparse = c(1e6, 0.02)), fixedDefault = one(vfixed = 0.25), fixedDense = one(vfixed = 0.25, sparse = c(1e6, 0.02)))
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA), "\n")
