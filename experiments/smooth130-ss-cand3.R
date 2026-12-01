# 1.30.0 experiment 10: with R's reported lambda (not my ratio), how close are the fit, leverages and df of the candidate
# (exact Sigma by Gauss quadrature) to smooth.spline's? And is the discrepancy a scale of Sigma or a different matrix?
suppressPackageStartupMessages(library(jsonlite))
suppressPackageStartupMessages(library(splines))
num <- function(x) unname(as.vector(x))
out <- list()
sigma_exact <- function(kn, nk) {
  inner <- kn[4:(nk + 1)]
  gp <- c(-1, 1) / sqrt(3)
  Sg <- matrix(0, nk, nk)
  for (i in seq_len(length(inner) - 1)) {
    a <- inner[i]; b <- inner[i + 1]
    if (b > a) {
      t <- (a + b) / 2 + gp * (b - a) / 2
      B2 <- splineDesign(kn, t, ord = 4, derivs = rep(2, 2), outer.ok = TRUE)
      Sg <- Sg + t(B2) %*% (B2 * ((b - a) / 2))
    }
  }
  Sg
}
probe <- function(name, f) {
  kn <- f$fit$knot; nk <- f$fit$nk
  xs <- (f$x - f$fit$min) / f$fit$range
  X <- splineDesign(kn, xs, ord = 4, outer.ok = TRUE)
  Sg <- sigma_exact(kn, nk)
  A <- t(X) %*% (X * f$w) + f$lambda * Sg
  cf <- solve(A, t(X) %*% (f$w * f$yin))
  lev <- f$w * rowSums((X %*% solve(A)) * X)
  # scale search: find s such that lambda * s * Sigma gives R's fit
  obj <- function(lg) { A2 <- t(X) %*% (X * f$w) + exp(lg) * Sg; c2 <- solve(A2, t(X) %*% (f$w * f$yin)); sum((X %*% c2 - f$y)^2) }
  o <- optimize(obj, log(f$lambda) + c(-3, 3), tol = 1e-12)
  out[[name]] <<- list(fit_maxdiff = max(abs(X %*% cf - f$y)), lev_maxdiff = max(abs(lev - f$lev)), df_cand = sum(lev), df_ref = f$df,
    best_scale = exp(o$minimum) / f$lambda, best_obj = o$objective,
    coef_ref = num(f$fit$coef), coef_cand = num(cf), cnt_distinct_x = length(f$x), nk = nk)
}
set.seed(5)
x30 <- sort(round(runif(30, 0, 10), 3)); y30 <- sin(x30) + rnorm(30, sd = 0.3)
probe("s30_spar0.5", smooth.spline(x30, y30, spar = 0.5))
probe("cars_spar0.5", smooth.spline(cars[[1]], cars[[2]], spar = 0.5))
xe <- (1:30) / 30; ye <- sin(8 * xe) + c(0.1, -0.1, 0.2, -0.2, 0.15, -0.05)[(1:30) %% 6 + 1]
probe("equal_spaced30", smooth.spline(xe, ye, spar = 0.5))
probe("equal_spaced30_nk8", smooth.spline(xe, ye, spar = 0.5, nknots = 8))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
