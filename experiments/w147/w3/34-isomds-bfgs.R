# W3 batch 3, UNRESOLVED-mv-1: is MASS's isoMDS optim's BFGS on Kruskal's stress (the disparities by monotone regression
# in the order of the dissimilarities, the gradient with them held fixed)? isoMDS's trace beside optim(method = "BFGS")
# on an R stress from the same start (fuzz1351-multivariate-mds cases 146 and 176, and a plain one). Public calls only.
suppressPackageStartupMessages(library(MASS))
mk <- function(d, k, p = 2) {
  n <- attr(d, "Size"); dv <- as.vector(d); o <- order(dv)
  ii <- unlist(lapply(1:(n - 1), function(j) (j + 1):n)); jj <- unlist(lapply(1:(n - 1), function(j) rep(j, n - j)))
  ev <- function(par) {
    y <- matrix(par, n, k); z <- as.vector(dist(y, method = "minkowski", p = p))[o]
    dh <- isoreg(z)$yf; list(z = z, dh = dh, S = sum((z - dh)^2), T = sum(z^2))
  }
  fn <- function(par) { e <- ev(par); 100 * sqrt(e$S / e$T) }
  gr <- function(par) {
    y <- matrix(par, n, k); e <- ev(par); r <- e$S / e$T; cm <- 100 / (sqrt(r) * e$T)
    f <- numeric(length(dv)); f[o] <- cm * (e$z - e$dh - r * e$z) / e$z^(p - 1)
    g <- matrix(0, n, k)
    for (a in seq_along(dv)) { df <- y[ii[a], ] - y[jj[a], ]; v <- f[a] * sign(df) * abs(df)^(p - 1); g[ii[a], ] <- g[ii[a], ] + v; g[jj[a], ] <- g[jj[a], ] - v }
    as.vector(g)
  }
  list(fn = fn, gr = gr)
}
cmp <- function(label, d, k = 2, tol = 1e-3, maxit = 50, p = 2) {
  cat("====", label, "\n")
  r <- isoMDS(d, k = k, tol = tol, maxit = maxit, p = p, trace = TRUE)
  cat("isoMDS stress", format(r$stress, digits = 17), "\n")
  f <- mk(d, k, p); y0 <- cmdscale(d, k)
  for (rt in list(tol, tol / 100)) {
    cat("-- optim BFGS reltol", rt, "\n")
    o <- optim(as.vector(y0), f$fn, f$gr, method = "BFGS", control = list(trace = 1, REPORT = 5, reltol = rt, maxit = maxit))
    cat("optim value", format(o$value, digits = 17), "counts", o$counts, "convergence", o$convergence, "\n")
  }
}
x1 <- matrix(c(95.367441016197205, 95.367443176269532, 95.367438639640810, 95.367441016197205, 95.367444560050970, 95.367440576553349, 95.367441016197205, 95.367445730209354, 95.367444793701168, 95.367441016197205, 95.367444926261896, 95.367435238838198, 95.367441016197205, 95.367437092781060, 95.367436392784114, 95.367441016197205, 95.367442320823670, 95.367443962097170, NA, 95.367443151473992, 95.367441266059870, 95.367441016197205, 95.367440702438358, 95.367442043304450, 95.367441016197205, 95.367441199302675, 95.367447246551507, 95.367441016197205, 95.367442156791682, 95.367441644668574, 95.367441016197205, 95.367441757202144, 95.367440022468571, 95.367441016197205, 95.367443045616156, 95.367442962646479), nrow = 12, byrow = TRUE)
cmp("146 (tol 1e-4)", dist(x1), tol = 1e-4)
cmp("146 times 2^20 less its mean", dist((x1 - 95.367441016197205) * 2^20), tol = 1e-4)
cmp("swiss-like plain (eurodist)", eurodist, tol = 1e-3)
