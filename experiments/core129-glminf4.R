# 1.29.0 experiment 7d: from 7c, binomial and poisson take sigma(i) = 1 (the known dispersion) in rstudent
# (rp / sqrt(1 - h) exactly); the same for dfbetas, dffits, covratio, and with prior weights (log section 7). Also
# the flags of influence.measures for glm against the lm rules with these values.
suppressPackageStartupMessages(library(jsonlite))
x <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)
z <- c(0.5, -1, 2, 0.3, -0.7, 1.1, 0.2, -0.4, 1.6, -1.2)
yb <- c(0, 0, 1, 0, 1, 0, 1, 1, 1, 1)
yc <- c(2, 1, 4, 3, 6, 4, 9, 7, 12, 10)
tot <- c(3, 5, 4, 6, 2, 7, 5, 4, 6, 3)
ks <- c(0, 1, 2, 2, 1, 4, 3, 3, 5, 3)
pw <- c(1, 2, 1, 0.5, 1, 3, 1, 1, 2, 1)
mx <- function(a, b) max(abs(a - b))
check <- function(fit) {
  wr <- weighted.residuals(fit); h <- hatvalues(fit); p <- fit$rank; d <- fit$df.residual; n <- length(h)
  ci <- diag(summary(fit)$cov.unscaled); phi <- summary(fit)$dispersion
  rs <- wr / sqrt(1 - h)
  dfb <- dfbeta(fit) / outer(rep(1, n), sqrt(ci))
  dff <- rs * sqrt(h / (1 - h)); cvr <- 1 / (1 - h)
  cook <- cooks.distance(fit)
  im <- influence.measures(fit)
  inf <- cbind(abs(dfb) > 1, abs(dff) > 3 * sqrt(p / d), abs(1 - cvr) > 3 * p / d, pf(cook, p, d) > 0.5, h > 3 * p / n)
  list(rstudent = mx(rs, rstudent(fit)), dfbetas = mx(dfb, dfbetas(fit)), dffits = mx(dff, dffits(fit)), covratio = mx(cvr, covratio(fit)),
    cook_vs_cooks = mx(im$infmat[, ncol(im$infmat) - 1], cook), flags = sum(inf != im$is.inf), flagged = sum(im$is.inf), phi = phi,
    sigma_is_lm = mx(lm.influence(fit)$sigma, sqrt((sum(wr^2) - wr^2 / (1 - h)) / (d - 1))))
}
out <- list(binomial = check(glm(yb ~ x, family = binomial)), binomial_w = check(glm(cbind(ks, tot - ks) ~ x + z, family = binomial)),
  poisson = check(glm(yc ~ x + z, family = poisson)), poisson_pw = check(glm(yc ~ x, family = poisson, weights = pw)),
  binomial_prop = check(glm(ks / tot ~ x, family = binomial, weights = tot)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
