# 1.31.0 experiment 2: nlm's evaluation points (a designed probe of the finite-difference rule: the points at which f
# is called are recorded by f itself) and the effect of ndigit, typsize and the start on the steps.
suppressPackageStartupMessages(library(jsonlite))
trace_run <- function(fun, p, ...) {
  pts <- list()
  g <- function(x) { pts[[length(pts) + 1]] <<- x; fun(x) }
  r <- nlm(g, p, ...)
  list(points = pts, npoints = length(pts), minimum = r$minimum, estimate = r$estimate, gradient = r$gradient, code = r$code, iterations = r$iterations)
}
out <- list()
q <- function(x) sum(x^2)
out$q_3_4 <- trace_run(q, c(3, 4))
out$q_3_4_nd6 <- trace_run(q, c(3, 4), ndigit = 6)
out$q_3_4_nd15 <- trace_run(q, c(3, 4), ndigit = 15)
out$q_3_4_hess <- trace_run(q, c(3, 4), hessian = TRUE)
out$q_1 <- trace_run(function(x) (x - 2)^2, 10)
out$q_1_typ <- trace_run(function(x) (x - 2)^2, 10, typsize = 100)
out$q_1_zero_start <- trace_run(function(x) (x - 2)^2 + x^4, 0)
out$quartic <- trace_run(function(x) (x - 2)^4, 0)
fr <- function(x) 100 * (x[2] - x[1]^2)^2 + (1 - x[1])^2
out$rosen <- trace_run(fr, c(-1.2, 1))
# an analytic gradient only: the number of function calls (check.analyticals evaluates once more)
cnt <- 0
fg <- function(x) { cnt <<- cnt + 1; structure(sum((x - c(1, 2))^2), gradient = 2 * (x - c(1, 2))) }
r <- nlm(fg, c(10, 10)); out$calls_grad <- list(calls = cnt, iterations = r$iterations, code = r$code)
cnt <- 0; r <- nlm(fg, c(10, 10), check.analyticals = FALSE); out$calls_grad_nocheck <- list(calls = cnt, iterations = r$iterations)
cnt <- 0; r <- nlm(fg, c(10, 10), hessian = TRUE); out$calls_grad_hess <- list(calls = cnt, iterations = r$iterations, hessian = unname(r$hessian))
cnt <- 0; r <- nlm(function(x) { cnt <<- cnt + 1; sum((x - c(1, 2))^2) }, c(10, 10)); out$calls_nograd <- list(calls = cnt, iterations = r$iterations)
cnt <- 0; r <- nlm(function(x) { cnt <<- cnt + 1; sum((x - c(1, 2))^2) }, c(10, 10), hessian = TRUE); out$calls_nograd_hess <- list(calls = cnt, iterations = r$iterations)
# the hessian from an analytic gradient: its points
out$hess_from_grad <- {
  pts <- list()
  h <- function(x) { pts[[length(pts) + 1]] <<- x; structure(sum(x^4), gradient = 4 * x^3) }
  r <- nlm(h, c(1, 2), hessian = TRUE, iterlim = 1)
  list(npoints = length(pts), points = pts, hessian = unname(r$hessian), est = r$estimate)
}
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
