# 1.31.0 experiment 11: nlm's finite-difference steps, by designed probes: minimum far from 0 (x = 50, -7), with
# typsize 1 and 10, ndigit 12 and 8, a gradient given or not; the points are recorded by f itself. Then the hessian
# error of the default (forward second differences) on a quartic with known exact hessian.
suppressPackageStartupMessages(library(jsonlite))
trace_run <- function(fun, p, ...) {
  pts <- list()
  g <- function(x) { pts[[length(pts) + 1]] <<- x; fun(x) }
  r <- nlm(g, p, ...)
  list(points = pts, npoints = length(pts), minimum = r$minimum, estimate = r$estimate, gradient = r$gradient, hessian = r$hessian, code = r$code, iterations = r$iterations)
}
out <- list()
q <- function(x) (x[1] - 50)^2 + 3 * (x[2] + 7)^2 + 0.5 * (x[1] - 50) * (x[2] + 7)
out$far <- trace_run(q, c(49, -6), hessian = TRUE)
out$far_typ10 <- trace_run(q, c(49, -6), hessian = TRUE, typsize = c(10, 10))
out$far_nd8 <- trace_run(q, c(49, -6), hessian = TRUE, ndigit = 8)
out$far_nd8_typ <- trace_run(q, c(49, -6), hessian = TRUE, ndigit = 8, typsize = c(10, 10))
# the same with an analytic gradient: the hessian is then a difference of gradients
qg <- function(x) structure(q(x), gradient = c(2 * (x[1] - 50) + 0.5 * (x[2] + 7), 6 * (x[2] + 7) + 0.5 * (x[1] - 50)))
out$far_grad <- trace_run(qg, c(49, -6), hessian = TRUE)
# a quartic: the exact hessian is known, so the error of the finite-difference hessian is the rule's signature
q4 <- function(x) (x[1] - 2)^4 + (x[1] - 2)^2 * (x[2] - 1)^2 + (x[2] - 1)^4 + 0.1 * (x[1] - 2)
r4 <- nlm(q4, c(2.5, 1.5), hessian = TRUE, gradtol = 1e-10)
est <- r4$estimate
exact_h <- matrix(c(12 * (est[1] - 2)^2 + 2 * (est[2] - 1)^2, 4 * (est[1] - 2) * (est[2] - 1), 4 * (est[1] - 2) * (est[2] - 1), 12 * (est[2] - 1)^2 + 2 * (est[1] - 2)^2), 2)
out$quartic <- list(estimate = est, hessian = unname(r4$hessian), exact = exact_h, gradient = r4$gradient, code = r4$code, iterations = r4$iterations)
# hessian = TRUE on a function whose minimum is at a point far from zero (relative step) for several scales
out$hess_scales <- lapply(c(1, 10, 100, 1e4), function(m) {
  r <- nlm(function(x) (x - m)^4 + (x - m)^2, m + 0.5, hessian = TRUE, gradtol = 1e-12)
  list(m = m, est = r$estimate, hessian = as.vector(r$hessian), exact = 12 * (r$estimate - m)^2 + 2, code = r$code, iter = r$iterations)
})
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
