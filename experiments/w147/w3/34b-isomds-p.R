# W3 batch 3, UNRESOLVED-mv-1: isoMDS with p = 0.5 (fuzz1351-multivariate-mds case 176, tol 1e-10) and p = 0.5 on a plain
# configuration, beside optim's BFGS on the R stress of 34-isomds-bfgs.R. Public calls only.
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
  o <- optim(as.vector(y0), f$fn, f$gr, method = "BFGS", control = list(trace = 1, REPORT = 5, reltol = tol, maxit = maxit))
  cat("optim value", format(o$value, digits = 17), "counts", o$counts, "convergence", o$convergence, "\n")
}
x2 <- matrix(c(95.367440344810490, 95.367446606636051, 95.367440660476689, 95.367440344810490, 95.367444751739498, 95.367438977241520, 95.367440344810490, 95.367439907073972, 95.367442746162411, 95.367440344810490, 95.367437805175783, 95.367441166877740, 95.367440344810490, 95.367444199562073, 95.367443997383120, 95.367440344810490, 95.367446106910705, 95.367441842079160, 95.367440344810490, 95.367446706771844, 95.367440409660333, 95.367440344810490, 95.367439967155462, NA, 95.367535712242130, 95.367963957757951, 95.367636557445522, 95.367440344810490, 95.367441483497615, 95.367439072608946, 95.367440344810490, 95.367447835922235, 95.367441198348999, 95.367440344810490, 95.367443656921381, 95.367441496849054, 95.367440344810490, 95.367440950393672, 95.367440140724185, 95.367440344810490, 95.367442373275750, 95.367440360069281), nrow = 14, byrow = TRUE)
cmp("176 (tol 1e-10, p 0.5)", dist(x2), tol = 1e-10, p = 0.5)
cmp("eurodist p 0.5", eurodist, tol = 1e-3, p = 0.5)
