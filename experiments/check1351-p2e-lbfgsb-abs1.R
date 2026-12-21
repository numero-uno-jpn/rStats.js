# 1.35.1 P2e: fuzz1351-numerics-optim#1441 (L-BFGS-B on 1.365 |x + 0.314| times s, bounds, gr, fnscale 0.5,
# parscale 0.5, lmm 2, pgtol 0.5): the counts at other scales s; public calls only
for (s in c(1e300, 1e200, 1e150, 1e100, 1, 1e-100)) {
  fn <- function(x) s * (1.365 * abs(x[1] + 0.314))
  gr <- function(x) s * (1.365 * sign(x[1] + 0.314))
  r <- optim(0.185, fn, gr, method = "L-BFGS-B", lower = -2.007, upper = 2.327, control = list(fnscale = 0.5, parscale = 0.5, lmm = 2, pgtol = 0.5))
  cat("s", s, ": par", sprintf("%.17g", r$par), "value", sprintf("%.17g", r$value), "counts", r$counts, "conv", r$convergence, r$message, "\n")
}
