# 1.35.1 P3b: R's values for the regression tests of the rlm fixes (test/check1351Fixes-p3b.test.ts). Public calls
# only. Each fit as in experiments/fuzz1351-regression-robust.R (maxit 1000, acc 1e-10 so that MASS reaches the
# solution).
suppressPackageStartupMessages({ library(MASS); library(jsonlite) })
num <- function(v) sprintf("%.17g", v)
set.seed(1351301)
n <- 20
x1 <- round(rnorm(n, 10, 3), 3)
x2 <- round(rnorm(n), 3)
y <- round(1 + 0.5 * x1 - x2 + rt(n, 3), 3)
rec <- function(f) list(coefficients = num(coef(f)), s = num(f$s), converged = f$converged)
w <- character(0)
out <- withCallingHandlers(list(
  data = list(y = num(y), x1 = num(x1), x2 = num(x2)),
  # the data as drawn, and times 1e-300 (MAD and proposal 2 scale)
  plain = rec(rlm(y ~ x1 + x2, data = data.frame(y = y, x1 = x1, x2 = x2), maxit = 1000, acc = 1e-10)),
  plainProposal2 = rec(rlm(y ~ x1 + x2, data = data.frame(y = y, x1 = x1, x2 = x2), scale.est = "proposal 2", maxit = 1000, acc = 1e-10)),
  tinyMad = rec(rlm(y ~ x1 + x2, data = data.frame(y = y * 1e-300, x1 = x1 * 1e-300, x2 = x2), maxit = 1000, acc = 1e-10)),
  tinyProposal2 = rec(rlm(y ~ x1 + x2, data = data.frame(y = y * 1e-300, x1 = x1 * 1e-300, x2 = x2), scale.est = "proposal 2", maxit = 1000, acc = 1e-10)),
  # the response 1e8 + y times 2^-20
  offset = rec(rlm(y ~ x1 + x2, data = data.frame(y = (y + 1e8) * 2^-20, x1 = x1, x2 = x2), maxit = 1000, acc = 1e-10)),
  # MM with c below 1.548 (ignored with a warning) and with the default c
  mmSmallC = rec(rlm(y ~ x1 + x2, data = data.frame(y = y, x1 = x1, x2 = x2), method = "MM", c = 0.5, maxit = 1000, acc = 1e-10)),
  mm = rec(rlm(y ~ x1 + x2, data = data.frame(y = y, x1 = x1, x2 = x2), method = "MM", maxit = 1000, acc = 1e-10)),
  # psi functions at a missing residual
  psiNa = list(huber = psi.huber(c(-2, NA, 1)), huberDeriv = psi.huber(c(-2, NA, 1), deriv = 1), hampel = psi.hampel(c(-5, NA, 3)),
    hampelDeriv = psi.hampel(c(-5, NA, 3), deriv = 1), bisquare = psi.bisquare(c(-5, NA, 2)), bisquareDeriv = psi.bisquare(c(-5, NA, 2), deriv = 1))
), warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
out$warnings <- unique(w)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
