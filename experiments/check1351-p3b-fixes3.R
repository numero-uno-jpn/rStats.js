# 1.35.1 P3b (continued, P4): R's values for the regression test of BUG-reg-1 (nls on a response near 1e8: rStats.js's
# steps stayed above its step tolerance at the rounding level of the residuals and it stopped, "number of iterations
# exceeded"; test/check1351Fixes-p3b.test.ts), and R's covariance of that solution with forward and central numerical
# derivatives (?nls.control, nDcentral: R differentiates a formula without a gradient numerically). Public calls only.
# The data: case 520 (vcov.nls) of experiments/fuzz1351-regression-nls.R. (The other such case, x 4.111 5.329 8.937
# 9.269 9.555, stops in R with forward differences on "singular gradient" and with central ones on "step factor
# reduced below minFactor": the test checks it against rStats.js's own fit of the response less a constant.)
suppressPackageStartupMessages(library(jsonlite))
num <- function(v) sprintf("%.17g", v)
st <- list(a = 0.000003814697265625, b = 0.2, cc = 95.3674321174622)
db <- data.frame(x = c(0, 2, 2, 6, 8), y = c(95.367436790466314, 95.367435073852533, 95.367435169219974, NA, 95.367433071136475))
fits <- list(
  forward = nls(y ~ a * exp(-b * x) + cc, data = db, start = st, control = list(tol = 1e-6, maxiter = 200)),
  central = nls(y ~ a * exp(-b * x) + cc, data = db, start = st, control = list(tol = 1e-6, maxiter = 200, nDcentral = TRUE)),
  tol5 = nls(y ~ a * exp(-b * x) + cc, data = db, start = st, control = list(tol = 1e-5, maxiter = 200)))
rec <- function(f) list(coefficients = num(coef(f)), deviance = num(deviance(f)), vcov = num(as.vector(vcov(f))))
out <- list(x = num(db$x), y = num(db$y), start = st, fits = list(forward = rec(fits$forward), central = rec(fits$central), tol5 = rec(fits$tol5)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
