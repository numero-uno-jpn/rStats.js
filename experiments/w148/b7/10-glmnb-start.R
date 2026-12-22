suppressMessages(library(MASS))
set.seed(21)
n <- 60
x <- round(rnorm(n), 3)
mu <- exp(1 + 0.5 * x)
y <- rnbinom(n, mu = mu, size = 2)
d <- data.frame(y, x)
fmt <- function(v) format(v, digits = 15)
eps <- 1e-3
ctl <- glm.control(epsilon = eps, maxit = 100)
f <- glm.nb(y ~ x, data = d, control = ctl)
cat("R: theta", fmt(f$theta), "coef", fmt(coef(f)), "dev", fmt(f$deviance), "iter", f$iter, "glm iter", f$aic, "\n")
p <- glm(y ~ x, family = poisson, data = d, control = ctl)
th0 <- as.numeric(theta.ml(y, fitted(p), n, limit = 100))
for (variant in c("etastart", "start", "mustart", "none")) {
  th <- th0; g <- p
  out <- character(0)
  for (k in 1:3) {
    g <- switch(variant,
      etastart = glm(y ~ x, family = negative.binomial(th), data = d, etastart = g$linear.predictors, control = ctl),
      start = glm(y ~ x, family = negative.binomial(th), data = d, start = coef(g), control = ctl),
      mustart = glm(y ~ x, family = negative.binomial(th), data = d, mustart = fitted(g), control = ctl),
      none = glm(y ~ x, family = negative.binomial(th), data = d, control = ctl))
    thk <- as.numeric(theta.ml(y, fitted(g), n, limit = 100))
    out <- c(out, paste0("k", k, " fit theta=", fmt(th), " coef=", fmt(coef(g)[2]), " -> ml theta ", fmt(thk), " iter ", g$iter))
    th <- thk
  }
  cat(variant, "\n"); cat(out, sep = "\n")
}
