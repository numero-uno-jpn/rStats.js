# smooth130rd item 4: where are the outer vertices of loess's one-predictor interpolation? Design: cell = 100 so that
# the root cell holds every point and is never cut: the prediction on [min, max] is then ONE cubic Hermite blend of the two
# end vertices' local fits. Predict on a grid, fit the cubic (exact), and for each end find the position v (1-D unknown) where
# my own local regression at v (q nearest points, tricube weights of distance / q-th distance, degree d) has value a0 and
# slope a1 equal to the cubic's value and slope. margin = distance outside the data range / range.
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
out <- list()
loc <- function(x, y, v, q, deg) {
  d <- abs(x - v); h <- sort(d)[q]
  w <- ifelse(d < h, (1 - (d / h)^3)^3, 0)
  Xm <- outer(x - v, 0:deg, "^")
  b <- solve(t(Xm) %*% (Xm * w), t(Xm) %*% (w * y))
  c(b[1], b[2])
}
probe <- function(name, x, y, span, deg) {
  n <- length(x); q <- floor(n * span + 1e-5)
  f <- loess(y ~ x, data = data.frame(x = x, y = y), span = span, degree = deg, control = loess.control(cell = 100))
  rg <- range(x); R <- diff(rg)
  g <- seq(rg[1], rg[2], length.out = 61)
  p <- num(predict(f, data.frame(x = g)))
  u <- (g - mean(rg)) / R
  cf <- coef(lm(p ~ u + I(u^2) + I(u^3)))
  cres <- max(abs(residuals(lm(p ~ u + I(u^2) + I(u^3)))))
  P <- function(v) { uu <- (v - mean(rg)) / R; c(cf[1] + cf[2] * uu + cf[3] * uu^2 + cf[4] * uu^3, (cf[2] + 2 * cf[3] * uu + 3 * cf[4] * uu^2) / R) }
  res <- list(cubic_max_resid = cres, n = n, q = q)
  for (end in c("left", "right")) {
    sg <- if (end == "left") -1 else 1
    base <- if (end == "left") rg[1] else rg[2]
    mis <- function(m) { v <- base + sg * m * R; a <- loc(x, y, v, q, deg); pp <- P(v); sum(((pp[1] - a[1]) / R^0)^2) / max(1e-300, sum(a[1]^2) + 1) + sum(((pp[2] - a[2]) * R)^2) / (sum((a[2] * R)^2) + 1) }
    ms <- seq(0, 0.03, length.out = 601)
    vals <- vapply(ms, mis, 0)
    i <- which.min(vals)
    o <- optimize(mis, c(ms[max(1, i - 1)], ms[min(length(ms), i + 1)]), tol = 1e-14)
    res[[end]] <- list(margin = o$minimum, obj = o$objective, obj_at_0.005 = mis(0.005), obj_at_0 = mis(0), obj_at_0.01 = mis(0.01), grid_best = ms[i])
  }
  out[[name]] <<- res
}
set.seed(3)
for (cfg in list(c(100, 0, 10, 0.5, 2), c(100, 0, 10, 0.5, 1), c(60, 0, 1, 0.5, 2), c(200, 1000, 1010, 0.25, 2), c(200, -5e3, 5e3, 0.5, 1), c(40, 0, 3, 0.75, 2), c(120, 2e6, 2e6 + 1, 0.4, 2))) {
  n <- cfg[1]; x <- sort(runif(n, cfg[2], cfg[3])); y <- sin(2 * (x - cfg[2]) / (cfg[3] - cfg[2]) * 3) + rnorm(n, sd = 0.2)
  probe(sprintf("rand_n%d_%g_%g_span%g_d%d", n, cfg[2], cfg[3], cfg[4], cfg[5]), x, y, cfg[4], cfg[5])
}
x <- (1:80) / 8; y <- cos(x) + rnorm(80, sd = 0.1); probe("equal80_span0.5_d2", x, y, 0.5, 2)
x <- c(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 40); y <- c(1, 3, 2, 5, 4, 6, 5, 8, 7, 9, 8, 15, 11); probe("gap13_span1_d2", x, y, 0.999, 2)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
