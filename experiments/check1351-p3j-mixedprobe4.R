# 1.35.1 P3j probe 4 (experiments/check1351-p3j-mixedprobe4.txt): case 197 of fuzz1351-mixed-new (confint.lmer, the
# profile at level 0.99 of y ~ x + (1 | S), REML, 5 rows in 3 groups with x near 4e-6 and an outlier). R's profile
# limits (probe 1) do not contain the ML estimates of rStats.js (.sig01 0, x -2.66e7): which ML fit is the
# minimum? lme4's ML fit and the ML criterion from the likelihood itself (as probe 2, beta by generalised least
# squares) over theta.
suppressPackageStartupMessages(library(lme4))
options(digits = 15)
TIGHT <- lmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
D <- data.frame(y = c(106.961, 3.98, 5.5599999999999996, NA, 3.222, 4.3680000000000003), x = c(3.814697265625e-06, 5.7220458984375008e-06, 7.62939453125e-06, 1.9073486328125e-06, 5.7220458984375008e-06, 5.7220458984375008e-06), S = c("s01", "s01", "s02", "s02", "s03", "s03"))
fR <- lmer(y ~ x + (1 | S), data = D, REML = TRUE, control = TIGHT)
fM <- lmer(y ~ x + (1 | S), data = D, REML = FALSE, control = TIGHT)
cat("lme4 REML: theta", getME(fR, "theta"), "sigma", sigma(fR), "fixef", fixef(fR), "\n")
cat("lme4 ML: theta", getME(fM, "theta"), "sigma", sigma(fM), "fixef", fixef(fM), "deviance", deviance(fM), "\n")
D <- D[!is.na(D$y), ]
n <- nrow(D); X <- model.matrix(~ x, D); Z <- model.matrix(~ 0 + S, D); y <- D$y
at <- function(th) {
  W <- solve(diag(n) + th^2 * Z %*% t(Z)); b <- solve(t(X) %*% W %*% X, t(X) %*% W %*% y); r <- y - X %*% b
  s2 <- as.numeric(t(r) %*% W %*% r) / n
  n * log(2 * pi * s2) + as.numeric(determinant(diag(n) + th^2 * Z %*% t(Z), logarithm = TRUE)$modulus) + n
}
for (th in c(0, 0.01, 0.1, 1, 10, 74.52, 100, 1000)) cat("ML criterion at theta", th, ":", at(th), "\n")
cat("profile of lme4's ML fit\n"); print(suppressWarnings(confint(profile(fM), level = 0.99)))
