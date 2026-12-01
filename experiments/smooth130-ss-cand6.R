# 1.30.0 experiment 14: the search for spar. Brent's fmin (golden section and parabolic interpolation, tol1 = eps |x| + tol / 3
# with eps = 2e-8, tol = 1e-4 on [-1.5, 1.5]) around the candidate fit of experiment 13, objective GCV / CV / 3 + (df0 - df)^2.
# Compared with R's spar, lambda, df, crit, cv.crit, iter. Also reports the last point evaluated against the best point.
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
  list(n = n, w = w, y = y, grp = match(grp, o), xbar = xbar[o], wbar = wbar[o], ybar = ybar[o])
}
brent <- function(f, lower, upper, tol, eps) {
  cg <- (3 - sqrt(5)) / 2
  a <- lower; b <- upper
  v <- a + cg * (b - a); w <- v; x <- v; d <- 0; e <- 0
  fx <- f(x); fv <- fx; fw <- fx
  evals <- list(c(x, fx)); iter <- 1
  repeat {
    xm <- (a + b) / 2; tol1 <- eps * abs(x) + tol / 3; t2 <- 2 * tol1
    if (abs(x - xm) <= t2 - (b - a) / 2) break
    p <- 0; q <- 0; r <- 0
    if (abs(e) > tol1) {
      r <- (x - w) * (fx - fv); q <- (x - v) * (fx - fw); p <- (x - v) * q - (x - w) * r; q <- 2 * (q - r)
      if (q > 0) p <- -p else q <- -q
      r <- e; e <- d
    }
    if (abs(p) >= abs(0.5 * q * r) || q == 0) {
      gold <- TRUE
    } else if (p <= q * (a - x) || p >= q * (b - x)) {
      gold <- TRUE
    } else gold <- FALSE
    if (gold) { e <- if (x >= xm) a - x else b - x; d <- cg * e }
    else { d <- p / q; u <- x + d; if (u - a < t2 || b - u < t2) d <- if (x < xm) tol1 else -tol1 }
    u <- if (abs(d) >= tol1) x + d else if (d > 0) x + tol1 else x - tol1
    fu <- f(u); iter <- iter + 1
    evals[[length(evals) + 1]] <- c(u, fu)
    if (fu <= fx) { if (u >= x) a <- x else b <- x; v <- w; w <- x; x <- u; fv <- fw; fw <- fx; fx <- fu }
    else {
      if (u < x) a <- u else b <- u
      if (fu <= fw || w == x) { v <- w; fv <- fw; w <- u; fw <- fu } else if (fu <= fv || v == x || v == w) { v <- u; fv <- fu }
    }
  }
  list(x = x, fx = fx, evals = evals, iter = iter)
}
ss_cand <- function(x, y, w = NULL, f, crit = "gcv", df0 = NULL, penalty = 1, df.offset = 0, lo = -1.5, hi = 1.5, tol = 1e-4, eps = 2e-8) {
  p <- prep(x, y, w, f$tol)
  nx <- length(p$xbar); n <- p$n
  xs <- (p$xbar - p$xbar[1]) / (p$xbar[nx] - p$xbar[1])
  kn <- f$fit$knot; nk <- f$fit$nk
  X <- splineDesign(kn, xs, ord = 4, outer.ok = TRUE)
  Sg <- sigma_k(kn, nk)
  XtWX <- t(X) %*% (X * p$wbar)
  r <- sum(diag(XtWX)[3:(nk - 3)]) / sum(diag(Sg)[3:(nk - 3)])
  last <- NULL
  state <- function(spar) {
    lam <- r * 256^(3 * spar - 1)
    A <- XtWX + lam * Sg
    cf <- solve(A, t(X) %*% (p$wbar * p$ybar))
    fit <- as.vector(X %*% cf)
    lev <- p$wbar * rowSums((X %*% solve(A)) * X)
    df <- sum(lev)
    fy <- fit[p$grp]
    rss_o <- sum(p$w * (y - fy)^2)
    cr <- switch(crit,
      gcv = (rss_o / n) / (1 - (df.offset + penalty * df) / n)^2,
      cv = sum(p$wbar * ((p$ybar - fit) / (1 - lev))^2) / nx,
      df = 3 + (df0 - df)^2)
    list(spar = spar, lambda = lam, coef = as.vector(cf), fit = fit, lev = lev, df = df, crit = cr, rss_u = sum(p$wbar * (p$ybar - fit)^2),
         cv_o = if (crit == "cv") weighted.mean(((y - fy) / (1 - lev[p$grp] * p$w / p$wbar[p$grp]))^2, p$w) else NA,
         gcv_o = (rss_o / n) / (1 - (df.offset + penalty * df) / n)^2)
  }
  fobj <- function(s) { last <<- state(s); last$crit }
  b <- brent(fobj, lo, hi, tol, eps)
  list(best_spar = b$x, iter = b$iter, last = last, ratio = r, evals = b$evals)
}
out <- list()
set.seed(5)
x30 <- sort(round(runif(30, 0, 10), 3)); y30 <- sin(x30) + rnorm(30, sd = 0.3)
rec <- function(name, f, c) {
  l <- c$last
  out[[name]] <<- list(spar_ref = f$spar, spar_cand = c$best_spar, lambda_ref = f$lambda, lambda_cand = l$lambda, df_ref = f$df, df_cand = l$df,
    crit_ref = f$crit, crit_cand = l$crit, cvcrit_ref = f$cv.crit, cv_o = l$cv_o, gcv_o = l$gcv_o, pen_ref = f$pen.crit, pen_cand = l$rss_u,
    iter_ref = f$iparms[["iter"]], iter_cand = c$iter, fit_diff = max(abs(l$fit - f$y)), evals_head = unlist(lapply(c$evals, function(z) z[1]))[1:6])
}
f <- smooth.spline(x30, y30); rec("s30_gcv", f, ss_cand(x30, y30, NULL, f, "gcv"))
f <- smooth.spline(x30, y30, cv = TRUE); rec("s30_cv", f, ss_cand(x30, y30, NULL, f, "cv"))
f <- smooth.spline(x30, y30, df = 5); rec("s30_df5", f, ss_cand(x30, y30, NULL, f, "df", 5))
f <- smooth.spline(x30, y30, df = 2); rec("s30_df2", f, ss_cand(x30, y30, NULL, f, "df", 2))
f <- smooth.spline(x30, y30, df = 29); rec("s30_df29", f, ss_cand(x30, y30, NULL, f, "df", 29))
f <- smooth.spline(cars[[1]], cars[[2]]); rec("cars_gcv", f, ss_cand(cars[[1]], cars[[2]], NULL, f, "gcv"))
f <- suppressWarnings(smooth.spline(cars[[1]], cars[[2]], cv = TRUE)); rec("cars_cv", f, ss_cand(cars[[1]], cars[[2]], NULL, f, "cv"))
f <- smooth.spline(cars[[1]], cars[[2]], df = 10); rec("cars_df10", f, ss_cand(cars[[1]], cars[[2]], NULL, f, "df", 10))
w30 <- rep(c(1, 2, 0.5), 10)
f <- smooth.spline(x30, y30, w = w30); rec("s30_w_gcv", f, ss_cand(x30, y30, w30, f, "gcv"))
f <- smooth.spline(x30, y30, penalty = 2); rec("s30_pen2", f, ss_cand(x30, y30, NULL, f, "gcv", penalty = 2))
f <- smooth.spline(x30, y30, df.offset = 2); rec("s30_dfoff2", f, ss_cand(x30, y30, NULL, f, "gcv", df.offset = 2))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
