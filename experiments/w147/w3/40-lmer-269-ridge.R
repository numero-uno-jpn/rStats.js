# W3 batch 4, plot-3 #269 (third and last probe of plot-3): lmer log(y) ~ A * B + x + (1 | S) on 7 complete rows, x
# near 1e8 (dropped as rank deficient by R and rStats.js): is the REML criterion flat in theta (one residual degree of
# freedom, two variance parameters), so that R's theta 1.93 and rStats.js's 1 are points of a ridge? And R's fit on
# x - 1e8 (its error message). Public calls only; the REML criterion at a given theta by its formula (profiled over
# sigma; checked against REMLcrit at R's own theta), x left out as both fits do.
suppressPackageStartupMessages(library(lme4))
options(digits = 15, width = 200)
TIGHT <- lmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
d269 <- data.frame(y = c(1.4990000000000001, 5.5309999999999997, 2.4500000000000002, 4.5960000000000001, 2.6800000000000002, 3.6960000000000002, NA, 101.29999999999998),
  A = factor(c("a1", "a2", "a3", "a1", "a2", "a3", "a3", "a3")),
  B = factor(c("b1", "b1", "b1", "b2", "b2", "b2", "b1", "b2")),
  x = c(100000006.26100001, 100000007.735, 100000007.10600001, 100000002.92299999, 100000002.836, 100000005.789, 100000003.589, 100000002.67900001),
  S = factor(c("s1", "s2", "s1", "s3", "s1", "s1", "s1", "s3")))
f <- suppressWarnings(lmer(log(y) ~ A * B + x + (1 | S), d269, control = TIGHT))
cat("REMLcrit at R's fit", REMLcrit(f), "theta", getME(f, "theta"), "sigma", sigma(f), "\n")
cc <- d269[!is.na(d269$y), ]
X <- model.matrix(~ A * B, cc); Z <- model.matrix(~ 0 + S, cc); yy <- log(cc$y); n <- nrow(X); p <- ncol(X)
reml <- function(th) {
  V <- diag(n) + th^2 * Z %*% t(Z); Vi <- solve(V)
  b <- solve(t(X) %*% Vi %*% X, t(X) %*% Vi %*% yy); r <- yy - X %*% b; s2 <- drop(t(r) %*% Vi %*% r) / (n - p)
  c(crit = (n - p) * log(2 * pi * s2) + determinant(V)$modulus + determinant(t(X) %*% Vi %*% X)$modulus + (n - p), sigma = sqrt(s2), b)
}
for (th in c(0, 0.01, 0.1, 0.5, 1, 1.5, 1.93189243027586, 3, 10, 100)) { v <- reml(th); cat("theta", th, "REML criterion", v[1], "sigma", v[2], "b", v[-(1:2)], "\n") }
s269 <- d269; s269$x <- d269$x - 1e8
cat("x - 1e8:", tryCatch({ g <- lmer(log(y) ~ A * B + x + (1 | S), s269, control = TIGHT); paste("fit", REMLcrit(g)) }, error = function(e) paste("ERROR", conditionMessage(e))), "\n")
