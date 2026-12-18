# constrOptim's value and barrier.value (UNRESOLVED-num-11's cases on f of 1e-300): the components against f(par) and
# the barrier formula -mu sum(s_old log s - ui par) with s_old the slacks of the start (outer.iterations 1) or of the
# previous par. Public calls only.
ui <- rbind(c(-1, 0), c(0, -1), c(1, 0), c(0, 1)); ci <- c(-0.9, -1.5, -5, -5)
sl <- function(th) drop(ui %*% th) - ci
bar <- function(th, sold, mu) -mu * sum(sold * log(sl(th)) - drop(ui %*% th))
for (sc in c(1, 1e-300)) for (mu in c(1e-4, 2)) for (meth in c("BFGS", "Nelder-Mead")) for (mx in c(0, 200)) for (oi in 1:2) {
  f <- function(x) sc * sum((x - c(1, 2))^2)
  g <- function(x) sc * 2 * (x - c(1, 2))
  th0 <- c(0.3, 0.2)
  r <- constrOptim(th0, f, if (meth == "BFGS") g else NULL, ui, ci, mu = mu, method = meth, outer.iterations = oi, outer.eps = -1, control = list(maxit = mx))
  # the start's slacks for one outer iteration; for two, the slacks at the par of the first (run again with 1)
  sold <- if (oi == 1) sl(th0) else sl(constrOptim(th0, f, if (meth == "BFGS") g else NULL, ui, ci, mu = mu, method = meth, outer.iterations = 1, outer.eps = -1, control = list(maxit = mx))$par)
  cat(sprintf("sc=%g mu=%g %s maxit=%d oi=%d | value %.17g f(par) %.17g | barrier %.17g formula %.17g at-par %.17g | par %.17g %.17g\n",
    sc, mu, meth, mx, oi, r$value, f(r$par), r$barrier.value, bar(r$par, sold, mu), bar(r$par, sl(r$par), mu), r$par[1], r$par[2]))
}
