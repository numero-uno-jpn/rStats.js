# 1.35.1 P3j probe 2 (experiments/check1351-p3j-mixedprobe2.txt): case 154 of fuzz1351-mixed-new (confint.lmer, the
# profile at level 0.95 of y ~ x + (1 | S) with x constant (dropped) on 6 rows in 3 groups, REML). R's limits do not
# move with a finer grid (probe 1), and differ from rStats.js's for .sigma (21.413 vs 23.181) and the intercept
# (-16.746 vs -12.721, 62.010 vs 57.985). Which limits are the roots? The ML profile (lme4 profiles a REML fit on the
# ML criterion; rStats.js's profile of the REML and of the ML fit are the same) computed here from the likelihood of
# the model itself, not from lme4: -2 log L(theta, sigma, beta) = n log(2 pi) + log det V + r' V^-1 r with
# V = sigma^2 (I + theta^2 Z Z'), r = y - X beta; the profile of a parameter minimises over the others (beta by
# generalised least squares, sigma^2 = r' (I + theta^2 Z Z')^-1 r / n where free, theta >= 0 by optimize); the signed
# root zeta = sign(value - estimate) sqrt(profile - minimum). At a root of the 95 % interval |zeta| = 1.959964.
# Also lme4's own profile of the ML fit (update(REML = FALSE)) for comparison.
suppressPackageStartupMessages(library(lme4))
options(digits = 15)
TIGHT <- lmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
D <- data.frame(y = c(6.629, 106.036, 6.512, 8.282, 3.621, 4.713), S = c("s01", "s01", "s02", "s02", "s03", "s03"))
n <- nrow(D)
X <- matrix(1, n, 1)
Z <- model.matrix(~ 0 + S, D)
m2ll <- function(theta, sigma, beta) {
  V <- sigma^2 * (diag(n) + theta^2 * Z %*% t(Z))
  r <- D$y - X %*% beta
  n * log(2 * pi) + as.numeric(determinant(V, logarithm = TRUE)$modulus) + as.numeric(t(r) %*% solve(V, r))
}
gls <- function(theta) { W <- solve(diag(n) + theta^2 * Z %*% t(Z)); solve(t(X) %*% W %*% X, t(X) %*% W %*% D$y) }
# the profile over everything but sigma (given) and theta (given)
at_theta_sigma <- function(theta, sigma) m2ll(theta, sigma, gls(theta))
sig_free <- function(theta, beta) { W <- solve(diag(n) + theta^2 * Z %*% t(Z)); r <- D$y - X %*% beta; sqrt(as.numeric(t(r) %*% W %*% r) / n) }
at_theta <- function(theta) { b <- gls(theta); m2ll(theta, sig_free(theta, b), b) }
TMAX <- 50
best <- optimize(at_theta, c(0, TMAX), tol = 1e-12)
# (theta = 0 checked too: the minimum may be on the boundary)
dmin <- min(best$objective, at_theta(0))
th0 <- if (at_theta(0) <= best$objective) 0 else best$minimum
b0 <- gls(th0); s0 <- sig_free(th0, b0)
cat("ML estimate: theta", th0, "sigma", s0, "beta", b0, "-2logL", dmin, "\n")
prof_sigma <- function(s) min(optimize(function(t) at_theta_sigma(t, s), c(0, TMAX), tol = 1e-12)$objective, at_theta_sigma(0, s))
prof_beta <- function(b) min(optimize(function(t) m2ll(t, sig_free(t, b), b), c(0, TMAX), tol = 1e-12)$objective, m2ll(0, sig_free(0, b), b))
zeta <- function(v, est, p) sign(v - est) * sqrt(max(0, p - dmin))
cat(".sigma lower: rStats.js 23.181101812068 zeta", zeta(23.181101812068, s0, prof_sigma(23.181101812068)),
  "; R 21.4131211492735 zeta", zeta(21.4131211492735, s0, prof_sigma(21.4131211492735)), "\n")
cat(".sigma upper: rStats.js 74.8541029290289 zeta", zeta(74.8541029290289, s0, prof_sigma(74.8541029290289)),
  "; R 74.8540997523369 zeta", zeta(74.8540997523369, s0, prof_sigma(74.8540997523369)), "\n")
cat("(Intercept) lower: rStats.js -12.720771720174866 zeta", zeta(-12.720771720174866, b0, prof_beta(-12.720771720174866)),
  "; R -16.7456572023113 zeta", zeta(-16.7456572023113, b0, prof_beta(-16.7456572023113)), "\n")
cat("(Intercept) upper: rStats.js 57.98510505211868 zeta", zeta(57.98510505211868, b0, prof_beta(57.98510505211868)),
  "; R 62.0099905256062 zeta", zeta(62.0099905256062, b0, prof_beta(62.0099905256062)), "\n")
fR <- lmer(y ~ 1 + (1 | S), data = D, REML = TRUE, control = TIGHT)
fM <- lmer(y ~ 1 + (1 | S), data = D, REML = FALSE, control = TIGHT)
cat("lme4 ML fit: theta", getME(fM, "theta"), "sigma", sigma(fM), "beta", fixef(fM), "-2logL", deviance(fM), "\n")
cat("lme4 profile of the REML fit\n"); print(suppressWarnings(confint(profile(fR, delta.cutoff = 1 / 32, maxpts = 1000))))
cat("lme4 profile of the ML fit\n"); print(suppressWarnings(confint(profile(fM, delta.cutoff = 1 / 32, maxpts = 1000))))
