# 1.35.1 P3 (p3p): glmnet with intercept = FALSE and standardize = TRUE: which scale R's penalty uses (the columns'
# standard deviations about their means, or their root mean squares about 0). One data set (written out as JSON for
# rStats.js), gaussian and poisson, lambda given, thresh 1e-14, with and without weights. Public calls only; run as
# cat <this> | Rscript --vanilla -.
suppressPackageStartupMessages({ library(glmnet); library(jsonlite) })
set.seed(3)
n <- 30
x <- matrix(round(rnorm(n * 3, mean = c(2, -1, 0.5)), 3), n, 3, byrow = TRUE)
yg <- round(1 + x %*% c(0.8, -0.5, 0) + rnorm(n), 3)[, 1]
yp <- rpois(n, exp(0.2 + 0.3 * x[, 1]))
w <- round(runif(n, 0.2, 3), 3)
out <- list(x = x, yg = yg, yp = yp, w = w)
for (fam in c("gaussian", "poisson")) for (a in c(1, 0.5)) for (wt in c(FALSE, TRUE)) {
  invisible(glmnet.control(factory = TRUE))
  y <- if (fam == "gaussian") yg else yp
  args <- list(x, y, family = fam, alpha = a, intercept = FALSE, lambda = c(0.5, 0.1, 0.01), control = list(thresh = 1e-14))
  if (wt) args$weights <- w
  f <- do.call(glmnet, args)
  out[[sprintf("%s_a%g_w%s", fam, a, wt)]] <- list(beta = as.vector(as.matrix(f$beta)), devRatio = f$dev.ratio)
}
cat(toJSON(out, digits = NA))
