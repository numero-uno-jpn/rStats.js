# 1.29.0 experiment 7c: after the help page's note ("updated for R 4.6 to use working residuals and weights";
# "it is assumed that the model has methods suitable for weighted.residuals()"): what weighted.residuals and
# lm.influence's parts are for glm, and the candidates rebuilt from them (log section 7).
suppressPackageStartupMessages(library(jsonlite))
x <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)
z <- c(0.5, -1, 2, 0.3, -0.7, 1.1, 0.2, -0.4, 1.6, -1.2)
yb <- c(0, 0, 1, 0, 1, 0, 1, 1, 1, 1)
yc <- c(2, 1, 4, 3, 6, 4, 9, 7, 12, 10)
yg <- c(1.2, 2.3, 1.9, 3.8, 3.1, 5.2, 4.4, 6.9, 6.1, 8.3)
mx <- function(a, b) max(abs(a - b))
check <- function(fit) {
  rp <- residuals(fit, "pearson"); rd <- residuals(fit, "deviance"); rw <- residuals(fit, "working")
  w <- weights(fit, "working"); h <- hatvalues(fit)
  p <- fit$rank; d <- fit$df.residual; phi <- summary(fit)$dispersion; ci <- diag(summary(fit)$cov.unscaled)
  wr <- weighted.residuals(fit)
  li <- lm.influence(fit)
  sfun <- function(r) sqrt((sum(r^2) - r^2 / (1 - h)) / (d - 1))
  s_wr <- sfun(wr); s_rd <- sfun(rd)
  list(
    li_names = names(li),
    wr_is = c(rp = mx(wr, rp), rd = mx(wr, rd), rw_sqrtw = mx(wr, rw * sqrt(w))),
    wt_res_is = c(rp = mx(li$wt.res, rp), rd = mx(li$wt.res, rd)),
    sigma_is = c(s_wr = mx(li$sigma, s_wr), s_rd = mx(li$sigma, s_rd)),
    dfbetas = c(s_wr = mx(dfbeta(fit) / outer(s_wr, sqrt(ci)), dfbetas(fit)), s_rd = mx(dfbeta(fit) / outer(s_rd, sqrt(ci)), dfbetas(fit)), li_sigma = mx(dfbeta(fit) / outer(li$sigma, sqrt(ci)), dfbetas(fit))),
    rstudent = c(
      lm_wr = mx(wr / (s_wr * sqrt(1 - h)), rstudent(fit)),
      will_rd_rp_over_srd = mx(sign(rd) * sqrt(rd^2 + h * rp^2 / (1 - h)) / s_rd, rstudent(fit)),
      will_rd_rp_over_swr = mx(sign(rd) * sqrt(rd^2 + h * rp^2 / (1 - h)) / s_wr, rstudent(fit)),
      will_over_sqrt1mh = mx(sign(rd) * sqrt((rd^2 + h * rp^2 / (1 - h)) / (1 - h)), rstudent(fit)),
      will_std = mx(sign(rd) * sqrt((1 - h) * (rd / sqrt(phi * (1 - h)))^2 + h * (rp / sqrt(phi * (1 - h)))^2), rstudent(fit))
    ),
    covratio = c(s_wr_sp = mx((s_wr / sqrt(sum(wr^2) / d))^(2 * p) / (1 - h), covratio(fit)), s_rd_sd = mx((s_rd / sqrt(sum(rd^2) / d))^(2 * p) / (1 - h), covratio(fit)), s_rd_phi = mx((s_rd / sqrt(phi))^(2 * p) / (1 - h), covratio(fit))),
    dffits = c(lm_wr = mx(wr / (s_wr * sqrt(1 - h)) * sqrt(h / (1 - h)), dffits(fit)), rp_srd = mx(rp / (s_rd * sqrt(1 - h)) * sqrt(h / (1 - h)), dffits(fit))),
    rs = as.vector(rstudent(fit)), rd = as.vector(rd), rp = as.vector(rp), h = as.vector(h), sigma = as.vector(li$sigma), phi = phi
  )
}
out <- list(binomial = check(glm(yb ~ x, family = binomial)), poisson = check(glm(yc ~ x + z, family = poisson)),
  gamma = check(glm(yg ~ x, family = Gamma(link = "log"))), gaussian = check(glm(yg ~ x + z, family = gaussian)),
  quasipoisson = check(glm(yc ~ x, family = quasipoisson)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
