# 1.30.0 experiment 8: candidate reconstruction of smooth.spline from its documentation (Green & Silverman 1994: cubic
# B-spline basis on the knots, penalty matrix Sigma_ij = int B_i'' B_j'', lambda = r 256^(3 spar - 1), r = tr(X'WX)/tr(Sigma))
# compared with R's own output (log: smooth130-log.md, section "smooth.spline candidates")
suppressPackageStartupMessages(library(jsonlite))
suppressPackageStartupMessages(library(splines))
num <- function(x) unname(as.vector(x))
# candidate fit: x, y, w original data; knots given as inner knots on [0,1] (including the boundary ones once)
cand <- function(x, y, w, tol, inner = NULL, nknots = NULL, spar = NULL, lambda = NULL, penalty = 1, df.offset = 0) {
  n <- length(x)
  if (is.null(w)) w <- rep(1, n)
  w <- w * (sum(w > 0) / sum(w))      # candidate: weights scaled to sum n (positive count)
  xr <- round((x - mean(x)) / tol)
  ux <- unique(xr)  # groups
  grp <- match(xr, ux)
  nx <- length(ux)
  wbar <- as.vector(tapply(w, grp, sum))
  ybar <- as.vector(tapply(w * y, grp, sum)) / wbar
  xbar <- as.vector(tapply(x, grp, function(v) v[1]))
  o <- order(xbar); xbar <- xbar[o]; wbar <- wbar[o]; ybar <- ybar[o]
  grp2 <- match(grp, o); rank_of <- order(o)
  xs <- (xbar - xbar[1]) / (xbar[nx] - xbar[1])
  if (is.null(inner)) inner <- xs
  kn <- c(rep(0, 3), inner, rep(1, 3))
  nk <- length(inner) + 2
  X <- splineDesign(kn, xs, ord = 4, outer.ok = TRUE)
  # penalty: exact with 2-point Gauss on each knot interval (B'' is piecewise linear)
  gp <- c(-1, 1) / sqrt(3); gw <- c(1, 1)
  Sg <- matrix(0, nk, nk)
  for (i in seq_len(length(inner) - 1)) {
    a <- inner[i]; b <- inner[i + 1]
    t <- (a + b) / 2 + gp * (b - a) / 2
    B2 <- splineDesign(kn, t, ord = 4, derivs = rep(2, 2), outer.ok = TRUE)
    Sg <- Sg + t(B2) %*% (B2 * (gw * (b - a) / 2))
  }
  XtWX <- t(X) %*% (X * wbar)
  r <- sum(diag(XtWX)) / sum(diag(Sg))
  lam <- if (!is.null(lambda)) lambda else r * 256^(3 * spar - 1)
  A <- XtWX + lam * Sg
  cf <- solve(A, t(X) %*% (wbar * ybar))
  fit <- as.vector(X %*% cf)
  lev <- wbar * rowSums((X %*% solve(A)) * X)
  df <- sum(lev)
  rss_u <- sum(wbar * (ybar - fit)^2)
  dX <- diag(XtWX); dS <- diag(Sg)
  list(dX = dX, dS = dS, nkk = nk, ratio = r, lambda = lam, coef = num(cf), fit = fit, lev = lev, df = df, rss_u = rss_u, xs = xs, wbar = wbar, ybar = ybar, kn = kn)
}
ref <- function(...) smooth.spline(...)
out <- list()
set.seed(5)
x30 <- sort(round(runif(30, 0, 10), 3)); y30 <- sin(x30) + rnorm(30, sd = 0.3)
cmpf <- function(name, f, c) {
  hits <- list(); nkk <- c$nkk
  for (a in 1:nkk) for (b in a:nkk) { rr <- sum(c$dX[a:b]) / sum(c$dS[a:b]); if (abs(rr / f$ratio - 1) < 1e-9) hits[[length(hits) + 1]] <- c(a, b) }
  out[[paste0(name, "_ratio_ranges")]] <<- list(nk = nkk, hits = hits)
  cf <- f$fit$coef
  out[[name]] <<- list(ratio_ref = f$ratio, ratio_cand = c$ratio, lambda_ref = f$lambda, lambda_cand = c$lambda,
    coef_maxdiff = max(abs(num(cf) - c$coef)), fit_maxdiff = max(abs(f$y - c$fit)), lev_maxdiff = max(abs(f$lev - c$lev)),
    df_ref = f$df, df_cand = c$df, knots_ref = num(f$fit$knot), knots_cand = c$kn, pen_crit_ref = f$pen.crit, rss_u = c$rss_u)
}
for (s in c(0, 0.5, 1)) {
  f <- ref(x30, y30, spar = s); c1 <- cand(x30, y30, NULL, f$tol, spar = s); cmpf(paste0("s30_spar", s), f, c1)
}
w30 <- rep(c(1, 2, 0.5), 10)
f <- ref(x30, y30, w = w30, spar = 0.5); c1 <- cand(x30, y30, w30, f$tol, spar = 0.5); cmpf("s30_w", f, c1)
f <- smooth.spline(cars[[1]], cars[[2]], spar = 0.5); c1 <- cand(cars[[1]], cars[[2]], NULL, f$tol, spar = 0.5); cmpf("cars", f, c1)
wc <- rep(c(1, 3), 25)
f <- smooth.spline(cars[[1]], cars[[2]], w = wc, spar = 0.5); c1 <- cand(cars[[1]], cars[[2]], wc, f$tol, spar = 0.5); cmpf("cars_w", f, c1)
# a knot subset: nknots = 10 -> inner knots = ?  (candidate: evenly spaced indices into the unique x, rounded)
f <- ref(x30, y30, nknots = 10, spar = 0.5)
kn_ref <- num(f$fit$knot)
out$knot10_ref <- kn_ref
out$knot10_xs <- (x30 - x30[1]) / (x30[30] - x30[1])
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
