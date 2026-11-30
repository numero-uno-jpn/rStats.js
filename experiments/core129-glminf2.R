# 1.29.0 experiment 7b: the glm candidates that 7 missed (log section 7): rstudent as Williams's likelihood residual
# sign(rd) sqrt(rd^2 + h rp^2 / (1 - h)) over 1, sigma(i) or sqrt(dispersion); covratio with s from the Pearson
# residuals; dfbetas's implied scale (the ratio dfbeta / dfbetas per row and column, against sigma(i) sqrt(c_jj)).
suppressPackageStartupMessages(library(jsonlite))
x <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)
z <- c(0.5, -1, 2, 0.3, -0.7, 1.1, 0.2, -0.4, 1.6, -1.2)
yb <- c(0, 0, 1, 0, 1, 0, 1, 1, 1, 1)
yc <- c(2, 1, 4, 3, 6, 4, 9, 7, 12, 10)
yg <- c(1.2, 2.3, 1.9, 3.8, 3.1, 5.2, 4.4, 6.9, 6.1, 8.3)
mx <- function(a, b) max(abs(a - b))
check <- function(fit) {
  rp <- residuals(fit, "pearson"); rd <- residuals(fit, "deviance"); h <- hatvalues(fit)
  p <- fit$rank; d <- fit$df.residual; phi <- summary(fit)$dispersion; ci <- diag(summary(fit)$cov.unscaled)
  li <- lm.influence(fit); si <- li$sigma
  wl <- sign(rd) * sqrt(rd^2 + h * rp^2 / (1 - h))
  sp <- sqrt(sum(rp^2) / d)
  ratio <- dfbeta(fit) / dfbetas(fit)
  list(
    rstudent = c(over1 = mx(wl, rstudent(fit)), over_si = mx(wl / si, rstudent(fit)), over_sqrtphi = mx(wl / sqrt(phi), rstudent(fit))),
    covratio = c(sp = mx((si / sp)^(2 * p) / (1 - h), covratio(fit))),
    dfbetas_scale = as.vector(ratio / outer(si, sqrt(ci))),
    dfbetas_scale_noW = as.vector(ratio / outer(si, sqrt(diag(solve(crossprod(model.matrix(fit)))))))
  )
}
out <- list(binomial = check(glm(yb ~ x, family = binomial)), poisson = check(glm(yc ~ x + z, family = poisson)),
  gamma = check(glm(yg ~ x, family = Gamma(link = "log"))), gaussian = check(glm(yg ~ x + z, family = gaussian)),
  quasipoisson = check(glm(yc ~ x, family = quasipoisson)))
cat(toJSON(out, auto_unbox = TRUE, digits = 8))
