# B10a item 2 (2nd R run): lme4's profile of the REML fit centres on sd 1.0602 / sigma 1.0961 (10-sig01-profile.txt), not on the REML
# estimates 1.2412 / 1.2614: the profile is of the ML criterion. The ML deviance at a fixed sig01 (sigma free), by hand, and its crossing
# of qchisq(0.95, 1), against the two lower ends 0.1387 (R) and 0.1153 (rStats.js)
suppressPackageStartupMessages({ library(lme4) })
d <- data.frame(
  y = c(9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2, 9.1, 9.9, 10.8, 12.2),
  x = c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 4, 4, 4, 4),
  A = c("p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "q", "p"),
  o = c(0.1, -0.2, 0, 0.3, 0.1, 0, -0.1, 0.2, 0.05, 0, 0, 0.4, 0.2, -0.3, 0, 0.1),
  g = c(rep(c("a", "b", "c", "d"), each = 3), "a", "b", "c", "d")
)
X <- model.matrix(~ x * A, d); yy <- d$y - d$o; Z <- model.matrix(~ 0 + g, d); n <- nrow(d)
ml <- function(s, sg) {
  V <- s^2 * Z %*% t(Z) + sg^2 * diag(n); Vi <- solve(V); XtVi <- t(X) %*% Vi
  b <- solve(XtVi %*% X, XtVi %*% yy); r <- yy - X %*% b
  as.numeric(log(det(V)) + t(r) %*% Vi %*% r)
}
prof <- function(s) optimize(function(ls) ml(s, exp(ls)), c(-6, 4), tol = 1e-13)$objective
o <- optim(c(0, 0), function(p) ml(exp(p[1]), exp(p[2])), method = "Nelder-Mead", control = list(reltol = 1e-14, maxit = 5000))
cat("ML estimates sig01", sprintf("%.8g", exp(o$par[1])), "sigma", sprintf("%.8g", exp(o$par[2])), "dev", sprintf("%.12g", o$value), "\n")
dmin <- o$value
for (s in c(0, 1e-6, 0.03, 0.0631, 0.08, 0.1153, 0.1387, 0.2, 0.3166, 0.5))
  cat("s", s, "diff", sprintf("%.10g", prof(s) - dmin), "zeta", sprintf("%.8g", -sqrt(max(prof(s) - dmin, 0))), "\n")
cat("cutoff", qchisq(0.95, 1), "\n")
f <- function(s) prof(s) - dmin - qchisq(0.95, 1)
cat("f(0)", f(0), " f(0.5)", f(0.5), "\n")
if (f(0) < 0) cat("the diff stays below the cutoff at 0: no lower end (0)\n") else cat("root", sprintf("%.10g", uniroot(f, c(0, 0.5), tol = 1e-12)$root), "\n")
