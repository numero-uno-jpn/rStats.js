suppressMessages(library(MASS))
set.seed(21)
n <- 60
x <- round(rnorm(n), 3)
mu <- exp(1 + 0.5 * x)
y <- rnbinom(n, mu = mu, size = 2)
d <- data.frame(y, x)
fmt <- function(v) format(v, digits = 15)
tight <- glm.nb(y ~ x, data = d, control = glm.control(epsilon = 1e-13, maxit = 200))
cat("tight theta", fmt(tight$theta), "iter", tight$iter, "coef", fmt(coef(tight)), "\n")
for (eps in c(1e-8, 1e-3, 1e-1)) {
  cat("== epsilon", eps, "\n")
  ctl <- glm.control(epsilon = eps, maxit = 100)
  f <- glm.nb(y ~ x, data = d, control = ctl)
  cat("R: theta", fmt(f$theta), "coef", fmt(coef(f)), "\n")
  p <- glm(y ~ x, family = poisson, data = d, control = ctl)
  th <- theta.ml(y, fitted(p), n, limit = 100)
  cat("pass0 theta", fmt(as.numeric(th)), "\n")
  g <- p
  for (k in 1:4) {
    g <- glm(y ~ x, family = negative.binomial(th), data = d, etastart = g$linear.predictors, control = ctl)
    th <- theta.ml(y, fitted(g), n, limit = 100)
    cat("pass", k, "theta(after fit)", fmt(as.numeric(th)), "coef", fmt(coef(g)), "\n")
  }
}
