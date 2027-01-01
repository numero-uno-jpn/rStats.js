# metafor's rma.mv with a struct, by default and at the variances of rStats.js: the log-likelihoods of two cases of watch1523i
suppressPackageStartupMessages(library(metafor)); options(digits = 12)
a <- data.frame(y = c(4, 205, 4, 4, 3, 5, 4, 3, 4, 4, 4, 4, 4, 4, 4, 4, 5, 4, 4, 4, 4, 5, 5, 5, 5),
  v = c(42.2, 103, 48.2, 349, 157, 62.6, 213, 339, 454, 118, 80.8, 441, 239, 111, 223, 54.2, 102, 287, 92.8, 214, 136, 63.2, 118, 195, 127),
  f = c("s1", "s5", "s3", "s1", "s2", "s5", "s5", "s2", "s5", "s2", "s3", "s2", "s4", "s4", "s3", "s4", "s3", "s3", "s2", "s5", "s3", "s5", "s1", "s4", "s1"),
  arm = c("a", "b", "b", "a", "b", "b", "a", "a", "b", "a", "b", "a", "b", "a", "a", "b", "a", "a", "a", "a", "a", "b", "a", "a", "a"),
  x = c(0.1, 0.7, -0.3, 1, -0.2, -0.4, -1.3, -0.1, 2.5, 0.8, 0.7, 0.5, 0.1, 0.3, 1.5, -1.8, 0.7, -0.3, -1.6, -0.7, -0.5, -0.8, -1.6, 1.1, -0.2))
b <- data.frame(y = c(12, 1e5, 15, -16, 15, 11, -22, 6.1, 2.9, 7.4, 14, 8.5, 15, 9, 8.7, 9.3), v = c(15, 160, 28, 110, 11, 37, 120, 35, 40, 260, 47, 63, 700, 89, 140, 88) * 1e6,
  f = c("s5", "s3", "s3", "s6", "s5", "s7", "s6", "s1", "s1", "s7", "s2", "s7", "s5", "s4", "s5", "s7"), arm = c("b", "a", "b", "a", "b", "a", "b", "b", "b", "a", "a", "b", "b", "b", "a", "b"),
  x = c(-0.1, -1.1, 1.5, -0.3, -1.3, -0.9, -0.9, -0.8, -1.7, 1.5, -0.2, -0.6, -1.5, 0.3, 0.2, 2))
theirs <- list(list(tau2 = 275.647050672131, rho = 0.2867197627300613), list(tau2 = c(1768323790.715365, 8771.083887165541), rho = 1))
for (k in 1:2) { d <- list(a, b)[[k]]; st <- c("CS", "HCS")[k]
  fit <- function(...) suppressWarnings(rma.mv(y, v, random = list(~ arm | f), struct = st, mods = ~ x, data = d, method = "REML", ...))
  show <- function(n, f) cat(st, n, "loglik", format(as.numeric(logLik(f)), digits = 15), "tau2", f$tau2, "rho", f$rho, "beta", f$beta, "\n")
  show("default", fit()); show("at rStats.js's variances", do.call(fit, theirs[[k]])) }
