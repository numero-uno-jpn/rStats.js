# 1.35.1 P3 (p3p): does glmnet end its path early (fdev, devmax) where coefficient limits are given? Designed probe:
# one data set (n 30, 3 columns), the path length with and without limits, per family and alpha, at fdev's default and
# at fdev 0.5, and devmax 0.5. Public calls only; run as cat <this> | Rscript --vanilla -.
suppressPackageStartupMessages(library(glmnet))
set.seed(1)
n <- 30
x <- matrix(round(rnorm(n * 3), 3), n, 3)
eta <- 0.3 + x %*% c(0.8, -0.5, 0)
ys <- list(gaussian = round(1 + 2 * eta[, 1] + rnorm(n), 3), binomial = as.numeric(runif(n) < plogis(eta[, 1])), poisson = rpois(n, exp(eta[, 1])))
lims <- list(none = list(), lower_m10 = list(lower.limits = -10), upper_10 = list(upper.limits = 10),
  lower_inf = list(lower.limits = -Inf), lower_0 = list(lower.limits = 0), upper_0 = list(upper.limits = 0),
  lower_vec = list(lower.limits = c(-0.5, -Inf, -1)))
ctls <- list(default = list(), fdev_half = list(fdev = 0.5), devmax_half = list(devmax = 0.5), fdev_0 = list(fdev = 0))
for (fam in names(ys)) for (a in c(1, 0)) for (cn in names(ctls)) {
  out <- sapply(names(lims), function(ln) {
    f <- tryCatch(do.call(glmnet, c(list(x, ys[[fam]], family = fam, alpha = a, control = ctls[[cn]]), lims[[ln]])), error = function(e) NULL)
    if (is.null(f)) "err" else sprintf("%d(%.4g)", length(f$lambda), max(f$dev.ratio))
  })
  cat(sprintf("%-8s alpha=%g %-11s %s\n", fam, a, cn, paste(names(lims), out, sep = "=", collapse = " ")))
}
