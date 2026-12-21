# 1.35.1 P3j probe 3 (experiments/check1351-p3j-mixedprobe3.txt): rStats.js's profile now releases the standard
# deviations that are 0 at the estimate (src/models/mixedConfint.ts profileAt; probe 2), and the limits of these cases
# of fuzz1351-mixed-new moved away from R's (they agreed before). Which are the roots? The signed root zeta at each
# limit, the profile minimising over the other parameters from several starts (theta near 0 and away from it):
# lmer from the ML likelihood itself (as probe 2: V = sigma^2 (I + theta^2 Z Z'), beta by generalised least squares
# on the columns of X that are not aliased), glmer by refits with the fixed effect as an offset (the same nAGQ, the
# other columns of X, starts theta 0.01, 0.5, 1, 2 and the other fixed effects at the fit's; -2 log L). At a root |zeta| = qnorm((1 + level) / 2).
suppressPackageStartupMessages(library(lme4))
options(digits = 15)
GTIGHT <- glmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
lmer_profile <- function(D, fixed, value_name, values, level) {
  D <- D[stats::complete.cases(D[, c("y", all.vars(fixed))]), , drop = FALSE]
  n <- nrow(D)
  X0 <- model.matrix(fixed, D)
  q <- qr(X0); X <- X0[, q$pivot[seq_len(q$rank)], drop = FALSE]
  Z <- model.matrix(~ 0 + S, D)
  y <- D$y
  Wof <- function(th) solve(diag(n) + th^2 * Z %*% t(Z))
  ldet <- function(th) as.numeric(determinant(diag(n) + th^2 * Z %*% t(Z), logarithm = TRUE)$modulus)
  gls <- function(th) { W <- Wof(th); solve(t(X) %*% W %*% X, t(X) %*% W %*% y) }
  m2ll <- function(th, s, b) { r <- y - X %*% b; n * log(2 * pi) + 2 * n * log(s) + ldet(th) + as.numeric(t(r) %*% Wof(th) %*% r) / s^2 }
  sfree <- function(th, b) { r <- y - X %*% b; sqrt(as.numeric(t(r) %*% Wof(th) %*% r) / n) }
  free_min <- function(f) { a <- optimize(f, c(0, 1), tol = 1e-12); b <- optimize(f, c(0, 100), tol = 1e-12); min(a$objective, b$objective, f(0)) }
  dmin <- free_min(function(th) { b <- gls(th); m2ll(th, sfree(th, b), b) })
  z <- qnorm((1 + level) / 2)
  cat(" ML minimum -2logL", dmin, "; |zeta| at a root", z, "\n")
  for (k in names(values)) {
    v <- values[[k]]
    p <- if (value_name == "sigma") free_min(function(th) m2ll(th, v, gls(th))) else NA
    cat(" ", k, v, "zeta", sqrt(max(0, p - dmin)), "\n")
  }
}
glmer_profile <- function(D, resp, fixed, family, nAGQ, j, values, level) {
  D <- D[stats::complete.cases(D), , drop = FALSE]
  X0 <- model.matrix(fixed, D)
  q <- qr(X0); X <- X0[, q$pivot[seq_len(q$rank)], drop = FALSE]
  fam <- if (family == "binomial") binomial() else poisson()
  m2 <- function(fit) -2 * as.numeric(logLik(fit))
  fitwith <- function(off, Xo, th0, b0 = NULL) {
    D2 <- D; D2$off <- off; D2$Xo <- Xo
    f <- if (ncol(Xo) > 0) stats::as.formula(paste(resp, "~ 0 + Xo + offset(off) + (1 | S)")) else stats::as.formula(paste(resp, "~ 0 + offset(off) + (1 | S)"))
    tryCatch(suppressWarnings(glmer(f, data = D2, family = fam, nAGQ = nAGQ, control = GTIGHT, start = if (is.null(b0) || ncol(Xo) == 0) list(theta = th0) else list(theta = th0, fixef = b0))), error = function(e) { cat("   (refit error:", conditionMessage(e), ")\n"); NULL })
  }
  full <- fitwith(rep(0, nrow(D)), X, 1)
  dmin <- min(m2(full), m2(fitwith(rep(0, nrow(D)), X, 0.01)))
  z <- qnorm((1 + level) / 2)
  cat(" -2 log L at the fit", dmin, "; |zeta| at a root", z, "
")
  for (k in names(values)) {
    v <- values[[k]]
    best <- Inf
    for (t0 in c(0.01, 0.5, 1, 2)) {
      f <- fitwith(v * X[, j], X[, -j, drop = FALSE], t0, unname(fixef(full))[-j])
      if (is.null(f)) { cat("   start theta", t0, "-> error
"); next }
      cat("   start theta", t0, "-> theta", getME(f, "theta"), "-2logL", m2(f), "
")
      best <- min(best, m2(f))
    }
    cat(" ", k, v, "zeta", sqrt(max(0, best - dmin)), "
")
  }
}
cat("case 311 confint.lmer y ~ x + (1 | S) level 0.95\n")
D <- data.frame(y = c(6.0620000000000003, 7.5369999999999999, NA, 6.4530000000000003, 7.5519999999999996, 5.9379999999999997, 5.6799999999999997, 8.3260000000000005, 5.7610000000000001, 4.0410000000000004, 4.2960000000000003, 5.2140000000000004, 5.3280000000000003, 4.5590000000000002, 5.5030000000000001, 3.4849999999999999, 105.556, 7.4320000000000004, 5.7279999999999998, 4.3150000000000004, 6.569, 6.6669999999999998, 6.5099999999999998, 6.2220000000000004, 8.4510000000000005, 7.8819999999999997, 4.7530000000000001, 1.0700000000000001, 3.3490000000000002, 0.36199999999999999, 5.5700000000000003), x = c(5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002, 5.2000000000000002), S = c("s01", "s01", "s01", "s01", "s01", "s01", "s01", "s02", "s02", "s02", "s02", "s03", "s03", "s03", "s04", "s04", "s04", "s05", "s05", "s06", "s06", "s07", "s07", "s07", "s07", "s07", "s07", "s08", "s08", "s08", "s08"))
lmer_profile(D, ~ x, "sigma", list("rStats.js lower" = 13.72013068558362, "R lower" = 14.297269923029987, "rStats.js upper" = 23.79088388736508, "R upper" = 23.79896988383565), 0.95)
cat("case 592 confint.glmer yb ~ x + (1 | S) level 0.95\n")
D <- data.frame(yb = c(0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1), x = c(4.1760000000000002, 6.1159999999999997, 5.9560000000000004, 5.9589999999999996, 3.4990000000000001, 4.8639999999999999, 2.5510000000000002, 4.6180000000000003, 5.8639999999999999, 0.39900000000000002, 5.8550000000000004, 6.4009999999999998, 4.1609999999999996, 1.915, 4.6769999999999996), S = c("s01", "s01", "s02", "s02", "s02", "s02", "s02", "s02", "s03", "s03", "s03", "s03", "s04", "s04", "s04"))
glmer_profile(D, "yb", ~ x, "binomial", 1, 1, list("rStats.js lower" = -6.424650215889072, "R lower" = -6.226228761674666), 0.95)
cat("case 393 confint.glmer yb ~ x + (1 | S) level 0.95\n")
D <- data.frame(yb = c(1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1), x = c(9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07, 9.0217590332031256e-07), S = c("s01", "s01", "s01", "s01", "s01", "s01", "s01", "s01", "s02", "s02", "s02", "s02", "s02", "s02", "s02", "s02", "s03", "s03", "s03", "s03", "s03", "s03", "s04", "s04", "s05", "s05", "s05", "s05", "s06", "s06", "s06"))
glmer_profile(D, "yb", ~ x, "binomial", 5, 1, list("rStats.js upper" = 0.9443761189464415, "R upper" = 0.9171067197657387, "rStats.js lower" = -0.5155290370228458, "R lower" = -0.5155019285161925), 0.95)
cat("case 410 confint.glmer cbind(sc, fc) ~ A + (1 | S) level 0.99\n")
D <- data.frame(sc = c(1, 2, NA, 0, 2, 5), fc = c(3, 4, NA, 2, 2, 3), A = c("a1", "a2", "a1", "a1", "a3", "a2"), S = c("s01", "s01", "s02", "s02", "s03", "s03"))
glmer_profile(D, "cbind(sc, fc)", ~ A, "binomial", 5, 1, list("rStats.js upper" = 1.0518459194284553, "R upper" = 0.7335565731739337), 0.99)
cat("case 467 confint.glmer cbind(sc, fc) ~ A + (1 | S) level 0.9\n")
D <- data.frame(sc = c(2, 7, 2, 1, 2, 5), fc = c(4, 1, 0, 2, 0, 0), A = c("a1", "a2", "a2", "a1", "a2", "a2"), S = c("s01", "s01", "s02", "s02", "s03", "s03"))
glmer_profile(D, "cbind(sc, fc)", ~ A, "binomial", 5, 1, list("rStats.js upper" = 0.5425560820624625, "R upper" = 0.4265914266394103), 0.9)
cat("case 563 confint.glmer cnt ~ x + (1 | S) level 0.9\n")
D <- data.frame(cnt = c(2, 3, 3, 3, 3, 0), x = c(5.9969999999999999, 5.9969999999999999, 5.9969999999999999, 5.9969999999999999, 5.9969999999999999, 5.9969999999999999), S = c("s01", "s01", "s02", "s02", "s03", "s03"))
glmer_profile(D, "cnt", ~ x, "poisson", 5, 1, list("rStats.js lower" = 0.34718043080745176, "R lower" = 0.3729810929105192), 0.9)
