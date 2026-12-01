# 1.29.0 experiment 7e: covratio of binomial and poisson (missed in 7d) by its implied ratio
# q = (covratio (1 - h))^(1 / (2p)), against sigma(i) and the residuals; rstudent from the Pearson residuals
# (not the working-weighted ones) for the estimated dispersion too (log section 7).
suppressPackageStartupMessages(library(jsonlite))
x <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)
z <- c(0.5, -1, 2, 0.3, -0.7, 1.1, 0.2, -0.4, 1.6, -1.2)
yb <- c(0, 0, 1, 0, 1, 0, 1, 1, 1, 1)
yc <- c(2, 1, 4, 3, 6, 4, 9, 7, 12, 10)
mx <- function(a, b) max(abs(a - b))
info <- function(fit) {
  wr <- weighted.residuals(fit); rp <- residuals(fit, "pearson"); h <- hatvalues(fit); p <- fit$rank; d <- fit$df.residual
  si <- lm.influence(fit)$sigma; s <- sqrt(sum(wr^2) / d)
  q <- (covratio(fit) * (1 - h))^(1 / (2 * p))
  list(q = as.vector(q), si = as.vector(si), s = s, q_over_si = as.vector(q / si), si_over_s = as.vector(si / s),
    rs_rp_si = mx(rp / (si * sqrt(1 - h)), rstudent(fit)), rs_wr_si = mx(wr / (si * sqrt(1 - h)), rstudent(fit)))
}
out <- list(binomial = info(glm(yb ~ x, family = binomial)), poisson = info(glm(yc ~ x + z, family = poisson)),
  quasipoisson = info(glm(yc ~ x, family = quasipoisson)))
cat(toJSON(out, auto_unbox = TRUE, digits = 10))
