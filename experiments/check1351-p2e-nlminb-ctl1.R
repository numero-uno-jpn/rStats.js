# 1.35.1 P2e (NEW-num-13): which values of nlminb's control R refuses, and what it returns then; public calls only
f <- function(x) (x[1] - 1) * (x[1] - 1) + (x[2] - 2) * (x[2] - 2) + 3
keys <- c("eval.max", "iter.max", "abs.tol", "rel.tol", "x.tol", "xf.tol", "step.min", "step.max", "sing.tol", "scale.init", "diff.g")
vals <- c(-1, 0, 1e-300, 1e-10, 0.5, 1, 1 + 2^-52, 1.5, 2, 1e300, Inf, NaN, NA)
for (k in keys) for (v in vals) {
  ctl <- list(); ctl[[k]] <- v
  r <- tryCatch(nlminb(c(0.5, 0.5), f, control = ctl), error = function(e) list(err = conditionMessage(e)))
  if (!is.null(r$err)) { cat(k, sprintf("%.17g", v), ": ERROR", r$err, "\n"); next }
  cat(k, sprintf("%.17g", v), ": par", sprintf("%.6g", r$par), "obj", sprintf("%.6g", r$objective), "conv", r$convergence,
    "iter", r$iterations, "evals", r$evaluations, "msg", r$message, "\n")
}
# several out of range at once: which is named
r <- nlminb(c(0.5, 0.5), f, control = list(diff.g = 2, sing.tol = -1, x.tol = -1))
cat("multi : conv", r$convergence, "msg", r$message, "obj", r$objective, "iter", r$iterations, "evals", r$evaluations, "\n")
r <- nlminb(c(0.5, 0.5), f, control = list(x.tol = -1, diff.g = 2))
cat("multi2 : conv", r$convergence, "msg", r$message, "\n")
# with bounds, gradient and hessian
r <- nlminb(c(5, 5), f, lower = 0, upper = 3, control = list(diff.g = 2))
cat("bounds : par", r$par, "obj", r$objective, "conv", r$convergence, "msg", r$message, "\n")
r <- nlminb(c(0.5, 0.5), f, function(x) c(2 * (x[1] - 1), 2 * (x[2] - 2)), control = list(step.min = 0))
cat("grad : par", r$par, "obj", r$objective, "conv", r$convergence, "msg", r$message, "iter", r$iterations, "evals", r$evaluations, "\n")
r <- nlminb(c(0.5, 0.5), f, scale = 2, control = list(sing.tol = 2))
cat("scale : par", r$par, "obj", r$objective, "conv", r$convergence, "msg", r$message, "\n")
