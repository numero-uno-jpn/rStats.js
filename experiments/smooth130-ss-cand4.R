# 1.30.0 experiment 11: designed probe of smooth.spline's penalty matrix. Experiment 10 showed Sigma_R is within 1e-4 of
# the exact integral of B_i'' B_j''. B'' is linear on each knot interval, so the integral of a product of two of them is
# h (a_i a_j + (a_i s_j + a_j s_i) h / 2 + kappa s_i s_j h^2) with kappa = 1/3 when exact. One parameter family: fit kappa
# (lambda fixed at R's reported value) by matching R's fitted values.
suppressPackageStartupMessages(library(jsonlite))
suppressPackageStartupMessages(library(splines))
num <- function(x) unname(as.vector(x))
out <- list()
sigma_k <- function(kn, nk, kappa) {
  inner <- kn[4:(nk + 1)]
  gp <- c(-1, 1) / sqrt(3)
  Sg <- matrix(0, nk, nk)
  for (i in seq_len(length(inner) - 1)) {
    a <- inner[i]; b <- inner[i + 1]; h <- b - a
    if (h > 0) {
      t <- a + (gp + 1) / 2 * h
      B2 <- splineDesign(kn, t, ord = 4, derivs = rep(2, 2), outer.ok = TRUE)
      sl <- (B2[2, ] - B2[1, ]) / (t[2] - t[1])
      ya <- B2[1, ] - sl * (t[1] - a)
      Sg <- Sg + h * (outer(ya, ya) + (outer(ya, sl) + outer(sl, ya)) * h / 2 + kappa * outer(sl, sl) * h^2)
    }
  }
  Sg
}
probe <- function(name, f) {
  kn <- f$fit$knot; nk <- f$fit$nk
  xs <- (f$x - f$fit$min) / f$fit$range
  X <- splineDesign(kn, xs, ord = 4, outer.ok = TRUE)
  XtWX <- t(X) %*% (X * f$w)
  obj <- function(kap) { Sg <- sigma_k(kn, nk, kap); c2 <- solve(XtWX + f$lambda * Sg, t(X) %*% (f$w * f$yin)); sum((X %*% c2 - f$y)^2) }
  o <- optimize(obj, c(0.30, 0.36), tol = 1e-14)
  Sg <- sigma_k(kn, nk, o$minimum)
  hits <- list()
  for (a in 1:nk) for (b in a:nk) { rr <- sum(diag(XtWX)[a:b]) / sum(diag(Sg)[a:b]); if (abs(rr / f$ratio - 1) < 1e-8) hits[[length(hits) + 1]] <- c(a, b) }
  out[[name]] <<- list(kappa = o$minimum, obj = o$objective, obj_third = obj(1 / 3), obj_0333 = obj(0.333), ratio_ref = f$ratio, ratio_hits = hits,
    ratio_full = sum(diag(XtWX)) / sum(diag(Sg)))
}
set.seed(5)
x30 <- sort(round(runif(30, 0, 10), 3)); y30 <- sin(x30) + rnorm(30, sd = 0.3)
probe("s30_spar0.5", smooth.spline(x30, y30, spar = 0.5))
probe("cars_spar0.5", smooth.spline(cars[[1]], cars[[2]], spar = 0.5))
xe <- (1:30) / 30; ye <- sin(8 * xe) + c(0.1, -0.1, 0.2, -0.2, 0.15, -0.05)[(1:30) %% 6 + 1]
probe("equal_spaced30", smooth.spline(xe, ye, spar = 0.5))
probe("equal_spaced30_nk8", smooth.spline(xe, ye, spar = 0.5, nknots = 8))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
