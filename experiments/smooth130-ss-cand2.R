# 1.30.0 experiment 9: which penalty scale does smooth.spline use?  With R's own coefficients c and weights, the normal
# equations X'W(y - Xc) = lambda_eff Sigma c give lambda_eff elementwise: compare with the reported lambda
suppressPackageStartupMessages(library(jsonlite))
suppressPackageStartupMessages(library(splines))
num <- function(x) unname(as.vector(x))
out <- list()
probe <- function(name, f) {
  kn <- f$fit$knot; nk <- f$fit$nk
  xs <- (f$x - f$fit$min) / f$fit$range
  X <- splineDesign(kn, xs, ord = 4, outer.ok = TRUE)
  inner <- kn[4:(nk + 1)]
  gp <- c(-1, 1) / sqrt(3)
  Sg <- matrix(0, nk, nk)
  for (i in seq_len(length(inner) - 1)) {
    a <- inner[i]; b <- inner[i + 1]
    t <- (a + b) / 2 + gp * (b - a) / 2
    B2 <- splineDesign(kn, t, ord = 4, derivs = rep(2, 2), outer.ok = TRUE)
    Sg <- Sg + t(B2) %*% (B2 * ((b - a) / 2))
  }
  cf <- f$fit$coef
  rhs <- t(X) %*% (f$w * (f$yin - X %*% cf))
  q <- as.vector(rhs) / as.vector(Sg %*% cf)
  out[[name]] <<- list(lambda = f$lambda, ratio = f$ratio, q = q, q_median = median(q[is.finite(q)]),
    trX = sum(diag(t(X) %*% (X * f$w))), trS = sum(diag(Sg)), fit_resid = max(abs(X %*% cf - f$y)),
    ratio_over_cand = f$ratio / (sum(diag(t(X) %*% (X * f$w))) / sum(diag(Sg))))
}
set.seed(5)
x30 <- sort(round(runif(30, 0, 10), 3)); y30 <- sin(x30) + rnorm(30, sd = 0.3)
probe("s30_spar0.5", smooth.spline(x30, y30, spar = 0.5))
probe("cars_spar0.5", smooth.spline(cars[[1]], cars[[2]], spar = 0.5))
probe("s30_nk10", smooth.spline(x30, y30, spar = 0.5, nknots = 10))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
