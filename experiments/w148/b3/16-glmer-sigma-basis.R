# B3 item 6: the basis of a profile of .sigma for glmer fits with a dispersion (Gamma, inverse Gaussian, gaussian with a
# non-identity link), from public outputs only: lme4's profile of such fits, what sigma() is, and how logLik depends on it
suppressPackageStartupMessages(library(lme4))
set.seed(148016)
d <- data.frame(g = rep(sprintf("g%d", 1:6), each = 5), x = round(runif(30, 0, 2), 2))
d$y <- round(rgamma(30, shape = 4, rate = 4 / exp(0.5 + 0.3 * d$x + rep(rnorm(6, sd = 0.3), each = 5))), 3)
p <- function(label, v) cat(label, paste(sprintf("%.12g", v), collapse = " "), "\n")
f <- glmer(y ~ x + (1 | g), d, family = Gamma(link = "log"))
p("theta", getME(f, "theta")); p("fixef", fixef(f)); p("sigma", sigma(f)); p("logLik", logLik(f)); p("deviance", deviance(f))
p("sum dev resid^2", sum(residuals(f, type = "deviance")^2)); p("sum pearson^2", sum(residuals(f, type = "pearson")^2))
p("n, p", c(nobs(f), length(fixef(f))))
cat(tryCatch({ profile(f); "profiled" }, error = function(e) paste("ERROR:", conditionMessage(e))), "\n")
cat(tryCatch({ confint(f, method = "profile"); "confint" }, error = function(e) paste("ERROR:", conditionMessage(e))), "\n")
# logLik as a function of the dispersion: the Gamma log-likelihood of the conditional means at the fit, by shape 1/phi
mu <- fitted(f)
for (phi in c(sigma(f)^2, 0.2, 0.25, 0.3)) p(paste("sum dgamma phi", phi), sum(dgamma(d$y, shape = 1 / phi, scale = mu * phi, log = TRUE)))
