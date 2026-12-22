suppressMessages(library(MASS))
set.seed(21)
n <- 60
x <- round(rnorm(n), 3)
mu <- exp(1 + 0.5 * x)
y <- rnbinom(n, mu = mu, size = 2)
d <- data.frame(y, x)
for (eps in c(1e-8, 1e-3, 1e-1)) {
  cat("== epsilon", eps, "\n")
  f <- glm.nb(y ~ x, data = d, control = glm.control(epsilon = eps, maxit = 100), trace = TRUE)
  cat("theta", format(f$theta, digits = 15), "SE", format(f$SE.theta, digits = 15), "iter", f$iter, "twologlik", format(f$twologlik, digits = 15), "\n")
  cat("coef", format(coef(f), digits = 15), "\n")
}
