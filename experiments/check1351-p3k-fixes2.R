# 1.35.1 P3 (p3k): R's values for the regression tests of mle's start outside its bounds (moved onto them, with a
# warning) and of profile's grid at zmax 0 and alpha 0 (the estimate alone) and alpha outside [0, 1) (an error).
# Public calls only.
suppressPackageStartupMessages({ library(stats4); library(jsonlite) })
num <- function(v) sprintf("%.17g", v)
X <- c(1.2, -0.4, 2.9, 0.7, 1.8, 3.1, -1.1, 0.2, 2.4, 1.5)
nll <- function(mu = 0, lsig = 0) {
  s <- exp(lsig)
  t <- 0
  for (v in X) { d <- (v - mu) / s; t <- t + 0.5 * d * d }
  t + length(X) * (lsig + 0.91893853320467267)
}
cap <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  c(v, list(warnings = I(w)))
}
out <- list()
# the start mu = 0 below the lower bound 2 (L-BFGS-B): the estimate at the bound (the optimum 1.17 is below it)
out$below <- cap({ f <- mle(nll, start = list(mu = 0, lsig = 0), lower = c(mu = 2, lsig = -5), upper = c(mu = 10, lsig = 5)); list(coef = num(coef(f)), min = num(f@min)) })
f <- mle(nll, start = list(mu = 1, lsig = 0))
out$zmax0 <- cap({ p <- profile(f, zmax = 0); list(mu = num(p@profile$mu$z), lsig = num(p@profile$lsig$z)) })
out$alpha0 <- cap({ p <- profile(f, alpha = 0, maxsteps = 3); list(mu = num(p@profile$mu$z), lsig = num(p@profile$lsig$z)) })
out$alphaNeg <- cap({ p <- profile(f, alpha = -1); list(mu = num(p@profile$mu$z)) })
cat(toJSON(c(list(x = num(X)), out), auto_unbox = TRUE))
