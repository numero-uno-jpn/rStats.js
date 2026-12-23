# M5: does isSingular() and the choice of the standard errors of glmer depend on the unit of a random-slope covariate?
suppressMessages(library(lme4))
set.seed(3)
g <- factor(rep(1:8, each = 8)); x <- rep(seq(0, 3.5, 0.5), 8)
b <- rnorm(8, 0, 0.3); s <- rnorm(8, 0, 0.2)
y <- rpois(64, exp(0.5 + 0.3 * x + b[g] + s[g] * x))
cat("y <-", y, "\n")
for (k in c(1, 1e3, 1e4, 1e5)) {
  d <- data.frame(y, x = x * k, g)
  m <- suppressWarnings(glmer(y ~ x + (x || g), d, poisson, control = glmerControl(optimizer = "bobyqa")))
  cat("unit", k, "theta", format(getME(m, "theta"), digits = 6), "logLik", format(logLik(m), digits = 10), "singular", isSingular(m),
      "SE*unit", format(coef(summary(m))[2, 2] * k, digits = 6),
      "RX", format(sqrt(diag(as.matrix(vcov(m, use.hessian = FALSE))))[2] * k, digits = 6), "\n")
  cat("  messages:", m@optinfo$conv$lme4$messages, "\n")
}
z <- 1 + 0.3 * x + b[g] * 3 + s[g] * 3 * x + rnorm(64)
for (k in c(1, 1e3, 1e4, 1e5)) {
  d <- data.frame(z, x = x * k, g)
  m <- suppressWarnings(lmer(z ~ x + (x || g), d))
  cat("lmer unit", k, "theta", format(getME(m, "theta"), digits = 6), "singular", isSingular(m), "\n")
}
