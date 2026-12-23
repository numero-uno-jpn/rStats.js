# M7: sigma, BIC and nobs of a glmer with rows of weight 0; M6: Gamma with the inverse link and PIRLS
suppressMessages(library(lme4))
set.seed(5)
g <- factor(rep(1:6, each = 8)); x <- runif(48, 0, 3); b <- rnorm(6, 0, 0.3)
y <- rgamma(48, 8, 8 / exp(0.5 + 0.3 * x + b[g])); w <- rep(1, 48); w[seq(3, 48, 5)] <- 0
d <- data.frame(y, x, g, w)
show <- function(tag, m) cat(tag, "sigma", format(sigma(m), digits = 8), "theta", format(getME(m, "theta"), digits = 6), "logLik", format(logLik(m), digits = 8), "nobs", nobs(m), "BIC", format(BIC(m), digits = 8), "SE", format(coef(summary(m))[, 2], digits = 6), "\n")
run <- function(tag, e) tryCatch(show(tag, suppressWarnings(e)), error = function(err) cat(tag, "ERROR", conditionMessage(err), "\n"))
run("gamma w0", glmer(y ~ x + (1 | g), d, Gamma("log"), weights = w))
run("gamma removed", glmer(y ~ x + (1 | g), d[d$w > 0, ], Gamma("log"), weights = w))
d$k <- rpois(48, d$y)
run("poisson w0", glmer(k ~ x + (1 | g), d, poisson, weights = w))
run("poisson removed", glmer(k ~ x + (1 | g), d[d$w > 0, ], poisson, weights = w))
fails <- 0
for (i in 1:40) {
  set.seed(100 + i)
  g <- factor(rep(1:6, 6)); x <- runif(36, 0, 3); b <- rnorm(6, 0, 0.1)
  y <- round(rgamma(36, 16, 16 * (0.4 + 0.3 * x + b[g])), 3)
  r <- tryCatch({ suppressWarnings(glmer(y ~ x + (1 | g), data.frame(y, x, g), Gamma)); "ok" }, error = function(e) conditionMessage(e))
  if (r != "ok") { fails <- fails + 1; cat(i, r, "\n") }
}
cat("Gamma inverse: failures", fails, "of 40\n")
