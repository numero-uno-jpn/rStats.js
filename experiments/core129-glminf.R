# 1.29.0 experiment 7: the definitions of the influence measures for glm (log section 7). Candidates built from the
# fit's public parts (working weights, Pearson and deviance residuals, hat values, the dispersion, the model matrix)
# against R's dfbeta, dfbetas, dffits, covratio, rstudent and lm.influence's sigma, for binomial (with prior weights),
# poisson and Gamma (estimated dispersion) fits. Public functions only.
suppressPackageStartupMessages(library(jsonlite))
x <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)
z <- c(0.5, -1, 2, 0.3, -0.7, 1.1, 0.2, -0.4, 1.6, -1.2)
yb <- c(0, 0, 1, 0, 1, 0, 1, 1, 1, 1)
yc <- c(2, 1, 4, 3, 6, 4, 9, 7, 12, 10)
yg <- c(1.2, 2.3, 1.9, 3.8, 3.1, 5.2, 4.4, 6.9, 6.1, 8.3)
tot <- c(3, 5, 4, 6, 2, 7, 5, 4, 6, 3)
ks <- c(0, 1, 2, 2, 1, 4, 3, 3, 5, 3)
mx <- function(a, b) max(abs(a - b))
check <- function(fit) {
  X <- model.matrix(fit)
  w <- weights(fit, "working")
  rp <- residuals(fit, "pearson"); rd <- residuals(fit, "deviance")
  h <- hatvalues(fit)
  n <- length(h); p <- fit$rank; d <- fit$df.residual
  phi <- summary(fit)$dispersion
  XtWXi <- summary(fit)$cov.unscaled
  li <- lm.influence(fit)
  # dfbeta: (X'WX)^-1 x_i sqrt(w_i) rp_i / (1 - h_i)
  dfb <- t(vapply(1:n, function(i) as.vector(XtWXi %*% X[i, ]) * sqrt(w[i]) * rp[i] / (1 - h[i]), numeric(p)))
  sig_dev <- sqrt((sum(rd^2) - rd^2 / (1 - h)) / (d - 1))
  sig_pear <- sqrt((sum(rp^2) - rp^2 / (1 - h)) / (d - 1))
  sig_dev2 <- sqrt((sum(rd^2) - rd^2) / (d - 1))
  rs_R <- rstudent(fit)
  r2 <- rd^2 + h * rp^2 / (1 - h)
  will <- sign(rd) * sqrt(r2 / (1 - h))
  dfbs_R <- dfbetas(fit)
  dff_R <- dffits(fit); cvr_R <- covratio(fit)
  list(
    dfbeta = mx(dfb, dfbeta(fit)), dfbeta_li = mx(dfb, li$coefficients),
    sigma = c(dev = mx(sig_dev, li$sigma), pear = mx(sig_pear, li$sigma), dev2 = mx(sig_dev2, li$sigma)),
    rstudent = c(will_over_sigdev = mx(will / sig_dev, rs_R), will_fixed = mx(will, rs_R), will_over_sigpear = mx(will / sig_pear, rs_R)),
    dfbetas = c(sigdev = mx(dfb / outer(sig_dev, sqrt(diag(XtWXi))), dfbs_R), sigpear = mx(dfb / outer(sig_pear, sqrt(diag(XtWXi))), dfbs_R)),
    dffits = c(lmform_pear = mx(rp / (sig_dev * sqrt(1 - h)) * sqrt(h / (1 - h)), dff_R), rstud = mx(rs_R * sqrt(h / (1 - h)), dff_R), lmform_pear_sigpear = mx(rp / (sig_pear * sqrt(1 - h)) * sqrt(h / (1 - h)), dff_R)),
    covratio = c(sigdev_over_sqrtdevd = mx((sig_dev / sqrt(sum(rd^2) / d))^(2 * p) / (1 - h), cvr_R), sigdev_over_sqrtphi = mx((sig_dev / sqrt(phi))^(2 * p) / (1 - h), cvr_R), sigpear_over_sqrtphi = mx((sig_pear / sqrt(phi))^(2 * p) / (1 - h), cvr_R)),
    R = list(sigma = as.vector(li$sigma), rstudent = as.vector(rs_R), dffits = as.vector(dff_R), covratio = as.vector(cvr_R), dfbetas = as.vector(dfbs_R), phi = phi),
    im = as.vector(as.matrix(influence.measures(fit)$infmat)), is_inf = as.vector(influence.measures(fit)$is.inf)
  )
}
out <- list(
  binomial = check(glm(yb ~ x, family = binomial)),
  binomial_w = check(glm(cbind(ks, tot - ks) ~ x + z, family = binomial)),
  poisson = check(glm(yc ~ x + z, family = poisson)),
  gamma = check(glm(yg ~ x, family = Gamma(link = "log"))),
  gaussian = check(glm(yg ~ x + z, family = gaussian)),
  quasipoisson = check(glm(yc ~ x, family = quasipoisson))
)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
