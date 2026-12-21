# 1.35.1 P2d: optim's value with maxit 0 or below, and L-BFGS-B's value where it refuses its input (lmm 0), public calls
f <- function(x) (x[1] - 1) * (x[1] - 1) + (x[2] - 2) * (x[2] - 2) + 3
g <- function(x) c(2 * (x[1] - 1), 2 * (x[2] - 2))
for (m in c("Nelder-Mead", "BFGS", "CG", "L-BFGS-B", "SANN")) for (maxit in c(0, -1)) {
  set.seed(1)
  r <- optim(c(0.5, 0.5), f, g, method = m, control = list(maxit = maxit, lmm = if (m == "L-BFGS-B" && maxit < 0) 0 else 5))
  cat(m, maxit, ": par", sprintf("%.17g", r$par), "value", sprintf("%.17g", r$value), "counts", r$counts, "conv", r$convergence, "msg", if (is.null(r$message)) "NULL" else r$message, "\n")
}
