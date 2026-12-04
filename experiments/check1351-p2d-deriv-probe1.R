# 1.35.1 P2d: numDeriv's handling of edge option values (public calls only)
suppressPackageStartupMessages(library(numDeriv))
f <- function(x) sum(x^3) + prod(cos(x))
v <- function(x) c(x[1] * x[2], exp(x[1]), sum(x))
x <- c(0.5, 0, -2)
show <- function(lab, expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  cat(lab, ":", format(unlist(r), digits = 17), if (length(w)) paste("WARN:", w), "\n")
}
for (r in list(-1, 0, 0.5, 1, 2.5, 6)) {
  show(paste("grad r", r), grad(f, x, method.args = list(r = r)))
  show(paste("jac r", r), jacobian(v, x, method.args = list(r = r)))
  show(paste("hess r", r), hessian(f, x, method.args = list(r = r)))
}
for (d in list(-1, 0, 0.5, 2)) {
  show(paste("grad d", d), grad(f, x, method.args = list(d = d)))
  show(paste("hess d", d), hessian(f, x, method.args = list(d = d)))
}
for (z in list(-1, 0, 0.5, 2)) {
  show(paste("grad zt", z), grad(f, x, method.args = list(zero.tol = z)))
  show(paste("hess zt", z), hessian(f, x, method.args = list(zero.tol = z)))
}
for (e in list(-1e-4, 0, 1e-10, 1e-4)) {
  show(paste("grad eps", e), grad(f, x, method.args = list(eps = e)))
  show(paste("grad simple eps", e), grad(f, x, method = "simple", method.args = list(eps = e)))
  show(paste("jac simple eps", e), jacobian(v, x, method = "simple", method.args = list(eps = e)))
}
show("hess simple", hessian(f, x, method = "simple"))
show("grad simple d", grad(f, x, method = "simple", method.args = list(d = 0, r = 0)))
show("grad NA", grad(f, c(1, NA, 2)))
show("jac NA", jacobian(v, c(1, NA, 2)))
show("hess NA", hessian(f, c(1, NA, 2)))
show("grad simple NA", grad(f, c(1, NA, 2), method = "simple"))
show("grad NaN fn", grad(function(x) if (x[1] > 0.5) NaN else sum(x), c(0.5, 1)))
show("hess NaN fn", hessian(function(x) if (x[1] > 0.5) NaN else sum(x^2), c(0.5, 1)))
show("jac NaN fn", jacobian(function(x) if (x[1] > 0.5) c(NaN, 1) else x, c(0.5, 1)))
show("grad 1e300", grad(f, c(1e300, 2e300)))
show("grad len0", grad(f, numeric(0)))
