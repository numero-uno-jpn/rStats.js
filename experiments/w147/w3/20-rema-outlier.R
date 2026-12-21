# W3 batch 2, UNRESOLVED-meta-4: case 18 (REML without intercept, an outlying estimate): R's tau2 is not the maximum of
# its own restricted log-likelihood (19-glmm-control-rema.txt). Designed: the iterations (verbose), the scale, the size
# of the outlier, ML. Public calls only.
suppressPackageStartupMessages(library(metafor))
g <- function(x) formatC(x, digits = 12, format = "g")
yi <- c(0.547, 0.298, 0.16, 132.33429, 0.558, 0.174, -0.229, 0.155, 0.639, -0.372)
vi <- c(0.0773, 0.18, 0.1441, 0.0508, 0.0355, 0.1892, 0.0878, 0.0193, 0.0906, 0.0723)
x <- c(-0.11, 0.25, -0.5, -0.43, -0.14, 1, 0.4, -0.67, 0.5, -1.7)
cat("== verbose REML\n")
r <- rma(yi, vi, mods = ~ 0 + x, verbose = TRUE, digits = 8)
cat("== scale: yi times c, vi times c^2 (tau2 / c^2)\n")
for (cc in c(0.001, 0.01, 0.1, 1, 10)) { r <- rma(yi * cc, vi * cc^2, mods = ~ 0 + x); cat("c", cc, ": tau2 / c^2", g(r$tau2 / cc^2), "\n") }
cat("== the outlier's size (REML tau2; logLik at it and at tau2 * 1.05)\n")
for (o in c(5, 13.2, 30, 60, 132.33429)) {
  y2 <- yi; y2[4] <- o
  r <- rma(y2, vi, mods = ~ 0 + x)
  l0 <- logLik(rma(y2, vi, mods = ~ 0 + x, tau2 = r$tau2)); l1 <- logLik(rma(y2, vi, mods = ~ 0 + x, tau2 = r$tau2 * 1.05)); l2 <- logLik(rma(y2, vi, mods = ~ 0 + x, tau2 = r$tau2 * 0.95))
  cat("outlier", o, ": tau2", g(r$tau2), "logLik at 0.95, 1, 1.05 times:", g(c(l2, l0, l1)), "\n")
}
cat("== with intercept\n")
r <- rma(yi, vi, mods = ~ x); cat("tau2", g(r$tau2), "\n")
cat("== ML\n")
r <- rma(yi, vi, mods = ~ 0 + x, method = "ML", verbose = TRUE, digits = 8)
for (t2 in c(1544.70174733, 1691.699)) cat("ML logLik at", t2, g(logLik(rma(yi, vi, mods = ~ 0 + x, tau2 = t2, method = "ML"))), "\n")
