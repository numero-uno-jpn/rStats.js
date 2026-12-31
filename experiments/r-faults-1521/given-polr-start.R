# given#2400002199: polr with a covariate near 1e6 and one value at 1010024.7, and an offset
d <- data.frame(
  x1 = c(1000029.7, 1000026.3, 1000026.2, 1000015.9, 1000018.9, 1000021.4, 1000023.7, 1000025.9, 1000021.4, 1000028, 1000024.9, 1000024.4, 1000023.1, 1000024.4, 1000016.6, 1000014.5, 1000020.3, 1000027.4, 1000024.4, 1010024.7, 1000027.9, 1000031.7, 1000020.6, 1000019.5, 1000032.1, 1000030.7, 1000027.4, 1000028.4, 1000019.8, 1000030.4, 1000019.2, 1000023.4, 1000029.9, 1000024.9, 1000024.8, 1000026.3, 1000016.7, 1000026.7, 1000025, 1000023.7, 1000023.6, 1000026.2, 1000024.5, 1000021.7, 1000023.7, 1000024.4, 1000029, 1000028.9, 1000019.2, 1000025.3),
  x2 = c(2, 2, 2, 1, 1, 2, 2, 3, 1, 3, 2, 2, 2, 2, 2, 1, 1, 2, 2, 1, 2, 2, 2, 1, 3, 3, 2, 3, 2, 2, 1, 2, 3, 2, 2, 2, 1, 2, 2, 2, 2, 3, 2, 1, 2, 2, 2, 2, 2, 2),
  g = c("A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B"),
  h = c("low", "control", "control", "control", "low", "control", "control", "control", "control", "low", "control", "low", "low", "control", "control", "low", "low", "control", "low", "low", "control", "low", "low", "control", "control", "low", "control", "low", "low", "control", "control", "control", "control", "low", "low", "low", "control", "low", "low", "control", "control", "control", "control", "low", "low", "low", "control", "control", "control", "low"),
  id = c("s10", "s10", "s10", "s10", "s10", "s11", "s11", "s11", "s11", "s11", "s12", "s12", "s12", "s12", "s13", "s13", "s13", "s13", "s13", "s14", "s14", "s14", "s14", "s15", "s15", "s15", "s15", "s15", "s16", "s16", "s16", "s16", "s17", "s17", "s17", "s17", "s17", "s18", "s18", "s18", "s18", "s19", "s19", "s19", "s19", "s19", "s20", "s20", "s20", "s20"),
  o = c(0.04, -0.18, -0.17, 0, -0.37, -0.52, -1.24, -0.17, 0.15, 0.01, -0.17, 0.73, 0.81, -0.02, 0.06, -0.12, 0.43, -0.22, -0.16, -0.1, 0.34, -0.06, 0.09, -0.29, -0.21, 0.57, 0.37, -0.67, -0.48, 0.87, 0.1, 1.39, -0.4, -0.72, 0.96, -0.91, -0.26, 0.59, -0.45, 0.29, -0.8, -1.36, 0.08, -0.41, 0.09, 0.07, 0.63, 0.12, 0.97, 0.55),
  w = c(3, 3, 2, 2, 1, 1, 1, 1, 2, 2, 3, 3, 2, 1, 1, 1, 2, 1, 2, 3, 2, 2, 2, 2, 3, 1, 2, 2, 1, 2, 3, 3, 1, 1, 1, 2, 1, 2, 2, 1, 1, 3, 3, 3, 2, 2, 3, 3, 2, 3),
  y = c("2", "3", "3", "3", "3", "3", "3", "1", "3", "2", "1", "1", "1", "2", "2", "1", "3", "3", "2", "2", "2", "2", "3", "3", "2", "2", "3", "3", "3", "2", "3", "3", "3", "1", "2", "2", "3", "1", "1", "3", "2", "3", "3", "3", "2", "3", "2", "3", "2", "3"))
T <- function(n, e) { cat("\n###", n, "\n"); tryCatch(print(e, digits = 9), error = function(e) cat("ERROR", conditionMessage(e), "\n")) }
m <- mean(d$x1); k <- sd(d$x1); d$z <- (d$x1 - m) / k
P <- function(f) { p <- MASS::polr(f, d, Hess = TRUE, control = list(reltol = 1e-14, maxit = 1000)); c(deviance = p$deviance, coef(summary(p))[1, 1:2]) }
T("polr(factor(y) ~ x1 + offset(o))", P(factor(y) ~ x1 + offset(o)))
T("polr(factor(y) ~ z + offset(o)), z = standardized x1", P(factor(y) ~ z + offset(o)))
T("polr(factor(y) ~ z)", P(factor(y) ~ z))
y <- as.integer(factor(d$y))
n <- function(q) { u <- c(-Inf, q[2], q[2] + exp(q[3]), Inf); e <- q[1] * d$z + d$o; v <- -sum(log(plogis(u[y + 1] - e) - plogis(u[y] - e))); if (is.finite(v)) v else 1e10 }
b <- nlminb(c(0, -1, 0.5), n, control = list(rel.tol = 1e-15, x.tol = 1e-13, eval.max = 5000, iter.max = 2000))
V <- solve(optimHess(b$par, n, control = list(ndeps = rep(1e-4, 3))))
T("the likelihood written out: deviance, coefficient and SE of x1", c(2 * b$objective, b$par[1] / k, sqrt(V[1, 1]) / k))
