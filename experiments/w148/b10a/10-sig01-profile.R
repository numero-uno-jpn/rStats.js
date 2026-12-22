# B10a item 2: confint(lmer)'s sig01 profile lower end: R 0.1387, rStats.js 0.1153 (fit fo of b3/02: y ~ x * A + (1 | g), offset o).
# The REML criterion at a fixed sig01, computed by hand from public base-R matrix algebra (sigma free), at both ends
suppressPackageStartupMessages({ library(lme4) })
d <- data.frame(
  y = c(9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2, 9.1, 9.9, 10.8, 12.2),
  x = c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 4, 4, 4, 4),
  A = c("p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "q", "p"),
  o = c(0.1, -0.2, 0, 0.3, 0.1, 0, -0.1, 0.2, 0.05, 0, 0, 0.4, 0.2, -0.3, 0, 0.1),
  g = c(rep(c("a", "b", "c", "d"), each = 3), "a", "b", "c", "d")
)
fo <- lmer(y ~ x * A + (1 | g), d, offset = o)
cat("REMLcrit", sprintf("%.12g", REMLcrit(fo)), " sig01", sprintf("%.12g", attr(VarCorr(fo)$g, "stddev")), " sigma", sprintf("%.12g", sigma(fo)), "\n")
X <- model.matrix(~ x * A, d); yy <- d$y - d$o; Z <- model.matrix(~ 0 + g, d); n <- nrow(d); p <- ncol(X)
# -2 REML log-likelihood without the constant (n - p) log(2 pi), at (s = sig01, sg = sigma)
reml <- function(s, sg) {
  V <- s^2 * Z %*% t(Z) + sg^2 * diag(n)
  Vi <- solve(V); XtVi <- t(X) %*% Vi; A0 <- XtVi %*% X
  b <- solve(A0, XtVi %*% yy); r <- yy - X %*% b
  as.numeric(determinant(V)$modulus * 2 * 0 + log(det(V)) + log(det(A0)) + t(r) %*% Vi %*% r)
}
cat("reml at the fit", sprintf("%.12g", reml(attr(VarCorr(fo)$g, "stddev"), sigma(fo))), "\n")
prof <- function(s) optimize(function(ls) reml(s, exp(ls)), c(-6, 4), tol = 1e-12)$objective
cat("dev at the fit", sprintf("%.12g", prof(attr(VarCorr(fo)$g, "stddev"))), "\n")
dmin <- optimize(function(s) prof(s), c(1e-6, 5), tol = 1e-12)$objective
cat("min over sig01 (0..5):", sprintf("%.12g", dmin), " cutoff qchisq(.95,1)", sprintf("%.12g", qchisq(0.95, 1)), "\n")
for (s in c(0.1153, 0.1387, 0.769, 0.7))
  cat("s", s, "dev", sprintf("%.12g", prof(s)), "diff", sprintf("%.12g", prof(s) - dmin), "\n")
for (s in c(1e-4, 0.01, 0.03, 0.05, 0.08, 0.2, 0.4)) cat("s", s, "diff", sprintf("%.10g", prof(s) - dmin), "\n")
pr <- profile(fo, which = 1, signames = FALSE)
df <- as.data.frame(pr); print(names(df)); print(df[, c(".zeta", "sd_(Intercept)|g", "sigma")], digits = 8)
print(confint(pr, level = 0.95))
print(suppressWarnings(confint(fo, parm = "sig01", method = "profile", oldNames = FALSE)), digits = 10)
