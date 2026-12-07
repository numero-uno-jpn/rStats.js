# 1.35.1 P3 (p3p): follow-up of check1351-p3p-glmnetlimits2, with glmnet.control(factory = TRUE) before every fit
# (probe 2 showed a control setting outliving its call). (1) Which calls leave their control set: the session's fdev
# after a call with control = list(fdev = 0.5), with and without limits. (2) The path length with limits at, near and
# away from 0, at fdev's default and 0.5 and devmax 0.5 (the data as in probe 1). Public calls only; run as
# cat <this> | Rscript --vanilla -.
suppressPackageStartupMessages(library(glmnet))
set.seed(1)
n <- 30
x <- matrix(round(rnorm(n * 3), 3), n, 3)
eta <- 0.3 + x %*% c(0.8, -0.5, 0)
ys <- list(gaussian = round(1 + 2 * eta[, 1] + rnorm(n), 3), binomial = as.numeric(runif(n) < plogis(eta[, 1])), poisson = rpois(n, exp(eta[, 1])))
lims <- list(none = list(), lower_0 = list(lower.limits = 0), lower_0_col3 = list(lower.limits = c(-Inf, -Inf, 0)),
  upper_0_col1 = list(upper.limits = c(0, Inf, Inf)), lower_m1e10 = list(lower.limits = -1e-10), upper_1e10 = list(upper.limits = 1e-10),
  lower_m1 = list(lower.limits = -1), lower_m1_upper_1 = list(lower.limits = -1, upper.limits = 1))
cat("(1) the session's fdev after a call with control = list(fdev = 0.5)\n")
for (ln in names(lims)) {
  invisible(glmnet.control(factory = TRUE))
  f <- do.call(glmnet, c(list(x, ys$gaussian, control = list(fdev = 0.5)), lims[[ln]]))
  cat(sprintf("  %-18s fdev now %g, devmax now %g\n", ln, glmnet.control()$fdev, glmnet.control()$devmax))
}
invisible(glmnet.control(factory = TRUE))
f <- glmnet(x, ys$gaussian, control = list(devmax = 0.5, fdev = 0.5), lower.limits = 0)
cat(sprintf("  devmax 0.5 and fdev 0.5 with lower 0: fdev now %g, devmax now %g\n", glmnet.control()$fdev, glmnet.control()$devmax))
cat("(2) path lengths (factory control before each fit)\n")
ctls <- list(default = list(), fdev_half = list(fdev = 0.5), devmax_half = list(devmax = 0.5))
for (fam in names(ys)) for (cn in names(ctls)) {
  out <- sapply(names(lims), function(ln) {
    invisible(glmnet.control(factory = TRUE))
    f <- do.call(glmnet, c(list(x, ys[[fam]], family = fam, control = ctls[[cn]]), lims[[ln]]))
    k <- length(f$lambda)
    sprintf("%d(%.4g)", k, f$dev.ratio[k])
  })
  cat(sprintf("  %-8s %-11s %s\n", fam, cn, paste(names(lims), out, sep = "=", collapse = " ")))
}
