# 1.31.0 experiment 1: nlm (defaults, code 1-5, iterations, gradient, hessian, analytic gradient/hessian attributes,
# typsize/fscale/ndigit/gradtol/stepmax/steptol/iterlim, check.analyticals). Public calls only.
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) {
  warns <- character(0)
  val <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (inherits(val, "caught")) list(error = val$message, warnings = I(warns)) else list(value = val, warnings = I(warns))
}
nm <- function(r) { r$estimate <- as.vector(r$estimate); r$gradient <- as.vector(r$gradient); if (!is.null(r$hessian)) r$hessian <- unname(r$hessian); r }
out <- list()
f <- function(x) sum((x - 1:length(x))^2)
out$quad2 <- cap(nm(nlm(f, c(10, 10))))
out$quad2_hess <- cap(nm(nlm(f, c(10, 10), hessian = TRUE)))
out$quad1_hess <- cap(nm(nlm(f, c(5), hessian = TRUE)))
fa <- function(x, a) sum((x - a)^2)
out$quad_arg <- cap(nm(nlm(fa, c(10, 10), a = c(3, 5))))
fg <- function(x, a) { res <- sum((x - a)^2); attr(res, "gradient") <- 2 * (x - a); res }
out$quad_grad <- cap(nm(nlm(fg, c(10, 10), a = c(3, 5))))
fgh <- function(x, a) { res <- sum((x - a)^2); attr(res, "gradient") <- 2 * (x - a); structure(res, gradient = 2 * (x - a), hessian = diag(2, length(x))) }
out$quad_gradhess <- cap(nm(nlm(fgh, c(10, 10), a = c(3, 5), hessian = TRUE)))
# Rosenbrock
fr <- function(x) 100 * (x[2] - x[1]^2)^2 + (1 - x[1])^2
frg <- function(x) { r <- fr(x); attr(r, "gradient") <- c(-400 * x[1] * (x[2] - x[1]^2) - 2 * (1 - x[1]), 200 * (x[2] - x[1]^2)); r }
frgh <- function(x) { r <- frg(x); structure(as.vector(r), gradient = attr(r, "gradient"), hessian = matrix(c(1200 * x[1]^2 - 400 * x[2] + 2, -400 * x[1], -400 * x[1], 200), 2)) }
out$rosen <- cap(nm(nlm(fr, c(-1.2, 1), hessian = TRUE)))
out$rosen_g <- cap(nm(nlm(frg, c(-1.2, 1), hessian = TRUE)))
out$rosen_gh <- cap(nm(nlm(frgh, c(-1.2, 1), hessian = TRUE)))
# codes
out$code4 <- cap(nm(nlm(fr, c(-1.2, 1), iterlim = 3)))
out$code4_1 <- cap(nm(nlm(fr, c(-1.2, 1), iterlim = 1)))
out$code5 <- cap(nm(nlm(function(x) -x^2, 1, stepmax = 1)))
out$code5_exp <- cap(nm(nlm(function(x) exp(-x), 0, stepmax = 1)))
out$code3 <- cap(nm(nlm(fr, c(-1.2, 1), steptol = 1e-20, gradtol = 1e-20, iterlim = 1000)))
out$code2 <- cap(nm(nlm(fr, c(-1.2, 1), gradtol = 1e-20)))
out$start_at_min <- cap(nm(nlm(f, c(1, 2))))
out$start_at_min_hess <- cap(nm(nlm(f, c(1, 2), hessian = TRUE)))
# options
out$typsize <- cap(nm(nlm(function(x) sum((x - c(1e4, 1e-4))^2 / c(1e8, 1e-8)), c(1, 1), typsize = c(1e4, 1e-4))))
out$typsize_default <- cap(nm(nlm(function(x) sum((x - c(1e4, 1e-4))^2 / c(1e8, 1e-8)), c(1, 1))))
out$fscale <- cap(nm(nlm(fr, c(-1.2, 1), fscale = 1e-3)))
out$ndigit <- cap(nm(nlm(fr, c(-1.2, 1), ndigit = 6)))
out$ndigit15 <- cap(nm(nlm(fr, c(-1.2, 1), ndigit = 15)))
out$gradtol <- cap(nm(nlm(fr, c(-1.2, 1), gradtol = 1e-3)))
out$stepmax_small <- cap(nm(nlm(fr, c(-1.2, 1), stepmax = 0.1)))
out$stepmax_default <- cap(nm(nlm(function(x) sum(x^2), c(3, 4)))$estimate)
# numerical hessian accuracy
out$hess_exp <- cap(nm(nlm(function(x) exp(x[1]) + x[1]^2 + 3 * x[2]^2 + x[1] * x[2], c(0, 0), hessian = TRUE)))
# errors/warnings
out$nan_start <- cap(nm(nlm(function(x) NaN, c(1, 2))))
out$inf_start <- cap(nm(nlm(function(x) Inf, c(1, 2))))
out$nan_later <- cap(nm(nlm(function(x) if (x[1] < 0) NaN else sum((x - 1)^2), c(0.5, 0.5))))
out$nan_later2 <- cap(nm(nlm(function(x) if (x[1] < 0.9) NA else sum((x - 0)^2), c(3, 3))))
out$flat <- cap(nm(nlm(function(x) 1, c(1, 2), hessian = TRUE)))
out$linear <- cap(nm(nlm(function(x) sum(x), c(1, 2))))
out$bad_grad_len <- cap(nm(nlm(function(x) { r <- sum(x^2); attr(r, "gradient") <- c(1, 2, 3); r }, c(1, 2))))
out$bad_grad_value <- cap(nm(nlm(function(x) { r <- sum(x^2); attr(r, "gradient") <- c(5, 5); r }, c(1, 2))))
out$bad_grad_value_nocheck <- cap(nm(nlm(function(x) { r <- sum(x^2); attr(r, "gradient") <- c(5, 5); r }, c(1, 2), check.analyticals = FALSE)))
out$bad_hess <- cap(nm(nlm(function(x) structure(sum(x^2), gradient = 2 * x, hessian = matrix(9, 2, 2)), c(1, 2))))
out$bad_hess_shape <- cap(nm(nlm(function(x) structure(sum(x^2), gradient = 2 * x, hessian = matrix(1, 3, 3)), c(1, 2))))
out$start_na <- cap(nm(nlm(f, c(NA, 1))))
out$start_empty <- cap(nm(nlm(f, numeric(0))))
out$f_vector <- cap(nm(nlm(function(x) c(1, 2), c(1, 2))))
out$iterlim0 <- cap(nm(nlm(f, c(10, 10), iterlim = 0)))
out$typsize_zero <- cap(nm(nlm(f, c(10, 10), typsize = c(0, 1))))
out$stepmax_neg <- cap(nm(nlm(f, c(10, 10), stepmax = -1)))
out$gradtol_neg <- cap(nm(nlm(f, c(10, 10), gradtol = -1)))
out$fscale_neg <- cap(nm(nlm(f, c(10, 10), fscale = -1)))
out$fscale_zero <- cap(nm(nlm(f, c(10, 10), fscale = 0)))
out$ndigit_neg <- cap(nm(nlm(f, c(10, 10), ndigit = -1)))
out$scale_1e8 <- cap(nm(nlm(function(x) 1e8 * sum((x - 1:2)^2), c(10, 10), hessian = TRUE)))
out$scale_1e_8 <- cap(nm(nlm(function(x) 1e-8 * sum((x - 1:2)^2), c(10, 10), hessian = TRUE)))
out$shift_1e8 <- cap(nm(nlm(function(x) sum((x - 1e8 - 1:2)^2), c(1e8 + 10, 1e8 + 10), hessian = TRUE)))
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
