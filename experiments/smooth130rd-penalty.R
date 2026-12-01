# smooth130rd items 1 and 2. B-spline basis (splineDesign, public) on R's own returned knots; the penalty from its definition:
# on each knot interval B'' is linear, B''_i = a_i + s_i (t - t0), so the exact integral of B''_i B''_j over an interval of
# length h is  h a_i a_j + (a_i s_j + a_j s_i) h^2 / 2 + s_i s_j h^3 / 3.  I give the three terms free coefficients
# (alpha, beta, gamma; exact = 1, 1, 1/3):  Omega(alpha, beta, gamma) = alpha Oaa + beta Oas + gamma Oss.
# Item 1: R's own coefficients c and its lambda satisfy the normal equations (X'WX + lambda Omega) c = X'W yin, so
#   X'W(yin - X c) = lambda (alpha Oaa + beta Oas + gamma Oss) c : linear in (alpha, beta, gamma): least squares.
#   Also the one-parameter family (alpha = beta = 1, gamma = kappa): kappa by 1-D minimisation of the mismatch of R's fitted values.
# Item 2: r = tr(X'WX)/tr(Omega) over every index window (a+1 .. nk-b), a, b = 0..6, against R's lambda / 256^(3 spar - 1).
suppressPackageStartupMessages(library(jsonlite))
suppressPackageStartupMessages(library(splines))
num <- function(x) unname(as.vector(x))
out <- list()
parts <- function(kn, nk) {
  inner <- kn[4:(nk + 1)]
  gp <- c(-1, 1) / sqrt(3)
  Oaa <- Oas <- Oss <- matrix(0, nk, nk)
  for (i in seq_len(length(inner) - 1)) {
    a <- inner[i]; b <- inner[i + 1]; h <- b - a
    if (h > 0) {
      t <- a + (gp + 1) / 2 * h
      B2 <- splineDesign(kn, t, ord = 4, derivs = rep(2, 2), outer.ok = TRUE)
      sl <- (B2[2, ] - B2[1, ]) / (t[2] - t[1])
      ya <- B2[1, ] - sl * (t[1] - a)
      Oaa <- Oaa + h * outer(ya, ya)
      Oas <- Oas + (outer(ya, sl) + outer(sl, ya)) * h^2 / 2
      Oss <- Oss + outer(sl, sl) * h^3 / 3
    }
  }
  list(aa = Oaa, as = Oas, ss = Oss)
}
probe <- function(name, f, spar = NA) {
  kn <- f$fit$knot; nk <- f$fit$nk
  xs <- (f$x - f$fit$min) / f$fit$range
  X <- splineDesign(kn, xs, ord = 4, outer.ok = TRUE)
  XtWX <- t(X) %*% (X * f$w)
  P <- parts(kn, nk)
  cf <- f$fit$coef
  r <- t(X) %*% (f$w * (f$yin - X %*% cf))
  A <- cbind(num(f$lambda * P$aa %*% cf), num(f$lambda * P$as %*% cf), num(f$lambda * P$ss %*% cf))
  fit3 <- lm.fit(A, num(r))
  # one-parameter family: gamma coefficient kappa on the s s term relative to its exact value 1/3 (so kappa = 1/3 is exact)
  Om <- function(kap) P$aa + P$as + (3 * kap) * P$ss
  obj <- function(kap) { c2 <- solve(XtWX + f$lambda * Om(kap), t(X) %*% (f$w * f$yin)); sum((X %*% c2 - f$y)^2) }
  o <- optimize(obj, c(0, 1), tol = 1e-15)
  # linear estimate of kappa alone (alpha = beta = 1): r - lambda (Oaa + Oas) c = lambda kappa 3 Oss c
  y1 <- num(r - f$lambda * (P$aa + P$as) %*% cf); x1 <- num(f$lambda * 3 * P$ss %*% cf)
  kap_lin <- sum(x1 * y1) / sum(x1 * x1)
  # item 2: windows with the exact penalty (kappa 1/3) and with kappa = 0.333
  rR <- if (is.na(spar)) NA else f$lambda / 256^(3 * spar - 1)
  d1 <- diag(XtWX); win <- list()
  for (kk in c(1/3, 0.333)) {
    D <- diag(Om(kk)); M <- matrix(NA, 7, 7)
    for (a in 0:6) for (b in 0:6) { idx <- (a + 1):(nk - b); if (length(idx) >= 1) M[a + 1, b + 1] <- sum(d1[idx]) / sum(D[idx]) / rR - 1 }
    win[[sprintf("kappa_%g", kk)]] <- M
  }
  out[[name]] <<- list(n = length(f$x), nk = nk, lambda = f$lambda, spar = spar, ratio_returned = f$ratio, ratio_from_lambda = rR,
    alpha_beta_gamma_over_exact = c(num(fit3$coefficients[1]), num(fit3$coefficients[2]), num(fit3$coefficients[3]) ),
    lin_resid_rel = sqrt(sum(fit3$residuals^2) / sum(r^2)),
    kappa_fit = o$minimum, kappa_obj = o$objective, obj_exact = obj(1/3), obj_0333 = obj(0.333), kappa_lin = kap_lin,
    windows_rel_err = lapply(win, function(M) lapply(1:7, function(i) num(M[i, ]))))
}
set.seed(11)
mkd <- function(n, lo = 0, hi = 10) { x <- sort(runif(n, lo, hi)); list(x = x, y = sin(x) + rnorm(n, sd = 0.3)) }
sets <- list(); 
for (n in c(8, 12, 20, 30, 60, 100, 200, 500)) sets[[sprintf("rand%d", n)]] <- mkd(n)
sets[["rand40_scaled1e3"]] <- mkd(40, 1000, 5000)
sets[["rand40_unit"]] <- mkd(40, 0, 1e-3)
for (nm in names(sets)) {
  d <- sets[[nm]]
  for (sp in c(0.3, 0.7)) { f <- smooth.spline(d$x, d$y, spar = sp); probe(sprintf("%s_spar%g", nm, sp), f, sp) }
  f <- smooth.spline(d$x, d$y, lambda = 1e-4); probe(sprintf("%s_lambda1e-4", nm), f, NA)
}
xe <- (1:30) / 30; ye <- sin(8 * xe) + c(0.1, -0.1, 0.2, -0.2, 0.15, -0.05)[(1:30) %% 6 + 1]
probe("equal30_spar0.5", smooth.spline(xe, ye, spar = 0.5), 0.5)
probe("equal30_nk8_spar0.5", smooth.spline(xe, ye, spar = 0.5, nknots = 8), 0.5)
probe("cars_spar0.5", smooth.spline(cars[[1]], cars[[2]], spar = 0.5), 0.5)
w <- rep(c(1, 2.5, 0.4), length.out = 50)
probe("cars_w_spar0.8", smooth.spline(cars[[1]], cars[[2]], w = w, spar = 0.8), 0.8)
d <- mkd(25); probe("rand25_allknots_spar0.6", smooth.spline(d$x, d$y, all.knots = TRUE, spar = 0.6), 0.6)
d <- mkd(300); probe("rand300_nk15_spar0.4", smooth.spline(d$x, d$y, nknots = 15, spar = 0.4), 0.4)
d <- mkd(300); probe("rand300_nk40_spar1.1", smooth.spline(d$x, d$y, nknots = 40, spar = 1.1), 1.1)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
