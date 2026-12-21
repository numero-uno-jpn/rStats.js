# 1.31.0 experiment 4: constrOptim (log barrier; methods, mu, outer.eps, outer.iterations, counts, barrier.value, errors).
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) {
  warns <- character(0)
  val <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (inherits(val, "caught")) list(error = val$message, warnings = I(warns)) else list(value = val, warnings = I(warns))
}
cc <- function(r) { r$par <- as.vector(r$par); r$counts <- as.vector(r$counts); if (is.null(r$message)) r$message <- "NULL"; if (!is.null(r$hessian)) r$hessian <- unname(r$hessian); r }
fr <- function(x) 100 * (x[2] - x[1] * x[1])^2 + (1 - x[1])^2
grr <- function(x) c(-400 * x[1] * (x[2] - x[1] * x[1]) - 2 * (1 - x[1]), 200 * (x[2] - x[1] * x[1]))
out <- list()
out$box_bfgs <- cap(cc(constrOptim(c(-1.2, 0.9), fr, grr, ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1))))
out$halfspace_bfgs <- cap(cc(constrOptim(c(0.5, 0), fr, grr, ui = rbind(c(-1, 0), c(1, -1)), ci = c(-0.9, 0.1))))
out$halfspace_nm <- cap(cc(constrOptim(c(0.5, 0), fr, NULL, ui = rbind(c(-1, 0), c(1, -1)), ci = c(-0.9, 0.1))))
out$box_nm <- cap(cc(constrOptim(c(-1.2, 0.9), fr, NULL, ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1))))
fQP <- function(b) { -sum(c(0, 5, 0) * b) + 0.5 * sum(b * b) }
gQP <- function(b) { -c(0, 5, 0) + b }
Amat <- matrix(c(-4, -3, 0, 2, 1, 0, 0, -2, 1), 3, 3); bvec <- c(-8, 2, 0)
out$qp_nm <- cap(cc(constrOptim(c(2, -1, -1), fQP, NULL, ui = t(Amat), ci = bvec)))
out$qp_bfgs <- cap(cc(constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec)))
hQP <- function(b) { sum(c(0, 5, 0) * b) - 0.5 * sum(b * b) }
out$qp_max <- cap(cc(constrOptim(c(2, -1, -1), hQP, NULL, ui = t(Amat), ci = bvec, control = list(fnscale = -1))))
out$qp_bfgs_mu1e2 <- cap(cc(constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec, mu = 1e-2)))
out$qp_bfgs_mu1e6 <- cap(cc(constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec, mu = 1e-6)))
out$qp_bfgs_eps1e8 <- cap(cc(constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec, outer.eps = 1e-8)))
out$qp_bfgs_eps0 <- cap(cc(constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec, outer.eps = 0)))
out$qp_bfgs_outer3 <- cap(cc(constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec, outer.iterations = 3)))
out$qp_bfgs_outer1 <- cap(cc(constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec, outer.iterations = 1)))
out$qp_hessian <- cap(cc(constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec, hessian = TRUE)))
out$qp_cg <- cap(cc(constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec, method = "CG")))
out$qp_lbfgsb <- cap(cc(constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec, method = "L-BFGS-B")))
out$qp_sann <- cap(cc(constrOptim(c(2, -1, -1), fQP, NULL, ui = t(Amat), ci = bvec, method = "SANN")))
# interior optimum: one outer iteration enough
out$interior <- cap(cc(constrOptim(c(0.5, 0.5), function(x) sum((x - c(0.2, 0.3))^2), NULL, ui = rbind(c(1, 0), c(0, 1), c(-1, -1)), ci = c(0, 0, -1))))
out$interior_g <- cap(cc(constrOptim(c(0.5, 0.5), function(x) sum((x - c(0.2, 0.3))^2), function(x) 2 * (x - c(0.2, 0.3)), ui = rbind(c(1, 0), c(0, 1), c(-1, -1)), ci = c(0, 0, -1))))
# errors
out$start_infeasible <- cap(cc(constrOptim(c(2, 2), function(x) sum(x^2), NULL, ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1))))
out$start_on_boundary <- cap(cc(constrOptim(c(1, 0.5), function(x) sum(x^2), NULL, ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1))))
out$bfgs_no_grad <- cap(cc(constrOptim(c(0.5, 0.5), function(x) sum(x^2), NULL, ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1), method = "BFGS")))
out$nm_with_grad <- cap(cc(constrOptim(c(0.5, 0.5), function(x) sum(x^2), function(x) 2 * x, ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1), method = "Nelder-Mead")))
out$ui_dim <- cap(cc(constrOptim(c(0.5, 0.5), function(x) sum(x^2), NULL, ui = rbind(c(-1, 0, 0)), ci = c(-1))))
out$ci_len <- cap(cc(constrOptim(c(0.5, 0.5), function(x) sum(x^2), NULL, ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1))))
out$ui_vector <- cap(cc(constrOptim(c(0.5, 0.5), function(x) sum(x^2), NULL, ui = c(-1, -1), ci = -1)))
out$one_dim_nm <- cap(cc(constrOptim(0.5, function(x) (x - 2)^2, NULL, ui = matrix(-1, 1, 1), ci = -1)))
out$one_dim_bfgs <- cap(cc(constrOptim(0.5, function(x) (x - 2)^2, function(x) 2 * (x - 2), ui = matrix(-1, 1, 1), ci = -1)))
out$nan_f <- cap(cc(constrOptim(c(0.5, 0.5), function(x) NaN, NULL, ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1))))
out$flat <- cap(cc(constrOptim(c(0.5, 0.5), function(x) 1, NULL, ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1))))
out$unbounded_below <- cap(cc(constrOptim(c(0.5, 0.5), function(x) sum(x), function(x) c(1, 1), ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1))))
out$extra_args <- cap(cc(constrOptim(c(0.5, 0.5), function(x, a) sum((x - a)^2), NULL, ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1), a = c(3, 3))))
out$redundant <- cap(cc(constrOptim(c(0.5, 0.5), function(x) sum((x - 3)^2), function(x) 2 * (x - 3), ui = rbind(c(-1, 0), c(0, -1), c(-1, 0)), ci = c(-1, -1, -1))))
out$scale_1e8 <- cap(cc(constrOptim(c(0.5, 0.5), function(x) 1e8 * sum((x - 3)^2), function(x) 2e8 * (x - 3), ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1))))
out$scale_1e_8 <- cap(cc(constrOptim(c(0.5, 0.5), function(x) 1e-8 * sum((x - 3)^2), function(x) 2e-8 * (x - 3), ui = rbind(c(-1, 0), c(0, -1)), ci = c(-1, -1))))
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
