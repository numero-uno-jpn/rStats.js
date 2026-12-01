# 1.30.0 experiment 13: smooth.spline candidate with the findings of experiments 10-12 (Sigma with kappa = 0.333, ratio over
# indices 3..nk-3, lambda = r 256^(3 spar - 1)); the fit, leverages, df and the criteria (GCV, CV, pen.crit, cv.crit) against R
suppressPackageStartupMessages(library(jsonlite))
suppressPackageStartupMessages(library(splines))
num <- function(x) unname(as.vector(x))
sigma_k <- function(kn, nk, kappa = 0.333) {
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
# fit at a given lambda on prepared data (xs in [0,1], pooled ybar, wbar), knots kn
fit_at <- function(X, Sg, wbar, ybar, lam) {
  XtWX <- t(X) %*% (X * wbar)
  A <- XtWX + lam * Sg
  cf <- solve(A, t(X) %*% (wbar * ybar))
  fit <- as.vector(X %*% cf)
  lev <- wbar * rowSums((X %*% solve(A)) * X)
  list(coef = as.vector(cf), fit = fit, lev = lev, df = sum(lev))
}
prep <- function(x, y, w, tol) {
  n <- length(x)
  if (is.null(w)) w <- rep(1, n)
  w <- w * (sum(w > 0) / sum(w))
  xr <- round((x - mean(x)) / tol)
  ux <- unique(xr); grp <- match(xr, ux)
  wbar <- as.vector(tapply(w, grp, sum))
  ybar <- as.vector(tapply(w * y, grp, sum)) / wbar
  xbar <- as.vector(tapply(x, grp, function(v) v[1]))
  o <- order(xbar)
  list(n = n, w = w, grp = match(grp, o), xbar = xbar[o], wbar = wbar[o], ybar = ybar[o])
}
out <- list()
check <- function(name, f, x, y, w = NULL, spar = 0.5) {
  p <- prep(x, y, w, f$tol)
  nx <- length(p$xbar)
  xs <- (p$xbar - p$xbar[1]) / (p$xbar[nx] - p$xbar[1])
  kn <- f$fit$knot; nk <- f$fit$nk
  X <- splineDesign(kn, xs, ord = 4, outer.ok = TRUE)
  Sg <- sigma_k(kn, nk)
  XtWX <- t(X) %*% (X * p$wbar)
  r <- sum(diag(XtWX)[3:(nk - 3)]) / sum(diag(Sg)[3:(nk - 3)])
  lam <- r * 256^(3 * spar - 1)
  ft <- fit_at(X, Sg, p$wbar, p$ybar, lam)
  fy <- ft$fit[p$grp]
  n <- p$n
  rss_orig <- sum(p$w * (y - fy)^2)
  rss_u <- sum(p$wbar * (p$ybar - ft$fit)^2)
  # candidate criteria
  gcv_u <- (rss_u / sum(p$wbar)) / (1 - ft$df / sum(p$wbar))^2
  gcv_o <- (rss_orig / n) / (1 - ft$df / n)^2
  cv_u <- sum(p$wbar * ((p$ybar - ft$fit) / (1 - ft$lev))^2) / sum(p$wbar)
  lev_o <- ft$lev[p$grp]
  cv_o <- weighted.mean(((y - fy) / (1 - lev_o * p$w / p$wbar[p$grp]))^2, p$w)
  out[[name]] <<- list(ratio_ref = f$ratio, ratio = r, lambda_ref = f$lambda, lambda = lam, coef_diff = max(abs(ft$coef - f$fit$coef)),
    fit_diff = max(abs(ft$fit - f$y)), lev_diff = max(abs(ft$lev - f$lev)), df_ref = f$df, df = ft$df,
    pen_crit_ref = f$pen.crit, rss_orig = rss_orig, rss_u = rss_u, crit_ref = f$crit, cvcrit_ref = f$cv.crit,
    gcv_u = gcv_u, gcv_o = gcv_o, cv_u = cv_u, cv_o = cv_o, nx = nx, n = n)
}
set.seed(5)
x30 <- sort(round(runif(30, 0, 10), 3)); y30 <- sin(x30) + rnorm(30, sd = 0.3)
check("s30", smooth.spline(x30, y30, spar = 0.5), x30, y30)
w30 <- rep(c(1, 2, 0.5), 10)
check("s30_w", smooth.spline(x30, y30, w = w30, spar = 0.5), x30, y30, w30)
check("cars", smooth.spline(cars[[1]], cars[[2]], spar = 0.5), cars[[1]], cars[[2]])
wc <- rep(c(1, 3), 25)
check("cars_w", smooth.spline(cars[[1]], cars[[2]], w = wc, spar = 0.5), cars[[1]], cars[[2]], wc)
check("cars_spar0.2", smooth.spline(cars[[1]], cars[[2]], spar = 0.2), cars[[1]], cars[[2]], NULL, 0.2)
check("cars_cv", smooth.spline(cars[[1]], cars[[2]], spar = 0.5, cv = TRUE), cars[[1]], cars[[2]])
check("s30_nk10", smooth.spline(x30, y30, spar = 0.5, nknots = 10), x30, y30)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
