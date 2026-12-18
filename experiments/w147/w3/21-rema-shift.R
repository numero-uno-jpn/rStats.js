# W3 batch 2, UNRESOLVED-meta-4: rma without intercept (no weights) behaves as if yi were centred by mean(yi) for QE
# and tau2 (c17-rema-qe.mts reproduces R's QE and REML/ML tau2 so). Designed check: a model without intercept is not
# invariant to adding a constant to yi, so R's QE and tau2 should change with the shift; with weights given, and with an
# intercept, for comparison. Public calls only.
suppressPackageStartupMessages(library(metafor))
g <- function(x) formatC(x, digits = 12, format = "g")
yi <- c(0.547, 0.298, 0.16, 1.33, 0.558, 0.174, -0.229, 0.155, 0.639, -0.372)
vi <- c(0.0773, 0.18, 0.1441, 0.0508, 0.0355, 0.1892, 0.0878, 0.0193, 0.0906, 0.0723)
x <- c(-0.11, 0.25, -0.5, -0.43, -0.14, 1, 0.4, -0.67, 0.5, -1.7)
for (meth in c("EE", "DL", "REML", "ML", "PM", "SJ")) for (sh in c(0, 5, -mean(yi))) {
  r <- rma(yi + sh, vi, mods = ~ 0 + x, method = meth)
  rw <- rma(yi + sh, vi, mods = ~ 0 + x, method = meth, weights = 1 / vi)
  ri <- rma(yi + sh, vi, mods = ~ x, method = meth)
  cat(meth, "shift", g(sh), ": no intercept QE", g(r$QE), "tau2", g(r$tau2), "beta", g(coef(r)), "| weights given: QE", g(rw$QE), "tau2", g(rw$tau2), "| intercept: QE", g(ri$QE), "tau2", g(ri$tau2), "\n")
}
f <- lm(I(yi - mean(yi)) ~ 0 + x, weights = 1 / vi); cat("lm of yi - mean(yi) on x: weighted RSS", g(sum(residuals(f)^2 / vi)), "\n")
f <- lm(yi ~ 0 + x, weights = 1 / vi); cat("lm of yi on x: weighted RSS", g(sum(residuals(f)^2 / vi)), "\n")
