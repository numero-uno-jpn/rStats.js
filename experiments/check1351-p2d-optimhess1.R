# 1.35.1 P2d: the steps of optimHess (public calls). For f = x^4 at x = 1, the hessian from central differences of a
# central-difference gradient is 12 + 4 e^2 + 4 h^2 (e the hessian's step, h the gradient's, both in x), with the
# analytic gradient 12 + 4 e^2; parscale 0.5 and 2, ndeps 0.1
f <- function(x) x[1] * x[1] * x[1] * x[1]
g <- function(x) 4 * x[1] * x[1] * x[1]
for (ps in c(1, 0.5, 2)) for (withg in c(FALSE, TRUE)) {
  h <- optimHess(1, f, if (withg) g else NULL, control = list(parscale = ps, ndeps = 0.1))
  cat("parscale", ps, "gr", withg, ": H - 12 =", sprintf("%.10g", h[1, 1] - 12), "\n")
}
# two parameters, f = x1^2 x2^2 at (1, 1): the off-diagonal entry 4 + steps
f2 <- function(x) x[1] * x[1] * x[2] * x[2]
for (ps in list(c(1, 1), c(0.5, 2))) {
  h <- optimHess(c(1, 1), f2, NULL, control = list(parscale = ps, ndeps = c(0.1, 0.1)))
  cat("parscale", ps, ": H =", sprintf("%.10g", h), "\n")
}
