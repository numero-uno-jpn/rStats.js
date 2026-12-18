# fuzz1351-numerics-nlm case 3021 (quartic of 1e300, mu 0, Nelder-Mead, fnscale 0.5): counts per outer iteration, and
# the second run alone as optim of the barrier objective from the first run's par. Public calls only.
a <- c(1.58, 1.156); cc <- c(0.444, -0.489); s <- 1e300
f <- function(x) { d <- x - cc; s * sum(a * d^4 + 0.1 * d^2) }
ui <- rbind(diag(2), -diag(2)); ci <- c(-4.556, -5.489, -5.444, -4.511)
ctl <- list(reltol = 1e-4, abstol = 1e-10, fnscale = 0.5, beta = 2, gamma = 0.5, parscale = c(1.171, 1.821))
for (oi in 1:2) {
  r <- constrOptim(c(2.415, 2.415), f, NULL, ui, ci, mu = 0, outer.iterations = oi, control = ctl)
  cat("oi", oi, "counts", r$counts, "par", sprintf("%.17g", r$par), "value", sprintf("%.17g", r$value / s), "\n")
}
p1 <- constrOptim(c(2.415, 2.415), f, NULL, ui, ci, mu = 0, outer.iterations = 1, control = ctl)$par
o <- optim(p1, function(x) { sl <- drop(ui %*% x) - ci; if (any(sl <= 0)) NaN else f(x) }, control = ctl)
cat("run2 alone counts", o$counts, "par", sprintf("%.17g", o$par), "\n")
o0 <- optim(c(2.415, 2.415), function(x) { sl <- drop(ui %*% x) - ci; if (any(sl <= 0)) NaN else f(x) }, control = ctl)
cat("run1 alone counts", o0$counts, "par", sprintf("%.17g", o0$par), "\n")
