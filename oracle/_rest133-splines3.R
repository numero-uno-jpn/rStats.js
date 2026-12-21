# 1.33.0 experiment 3c: backSpline's end pieces. Experiment 3b found: the interior pieces are cubic Hermite pieces
# through (y_i, x_i) with slope 1 / f'(x_i) at both ends (exact), the first/last piece is a quadratic with the
# interior-side slope or a linear secant, and which one differs between datasets. Probe: many monotone shapes; for
# each, the first and last pieces' coefficients and the candidates (quadratic with the interior slope, secant).
suppressPackageStartupMessages(library(jsonlite))
library(splines)
cases <- list(
  exp = list(x = 1:6, y = exp((1:6) / 3)),
  log = list(x = 1:6, y = log(1:6 + 1)),
  cubic = list(x = 1:6, y = (1:6)^3),
  sqrt = list(x = 1:8, y = sqrt(1:8)),
  sigmoid = list(x = seq(-3, 3, length.out = 7), y = plogis(seq(-3, 3, length.out = 7))),
  unequal = list(x = c(1, 1.5, 3, 4.2, 7), y = c(0.5, 1.7, 2.0, 4.4, 9.1)),
  unequal2 = list(x = c(1, 2, 4, 5, 7), y = c(1, 3, 3.5, 6, 9)),
  convex_unequal = list(x = c(0, 1, 3, 4, 8), y = c(0, 0.5, 4, 8, 60)),
  four = list(x = c(1, 2, 3, 4), y = c(1, 2, 4, 8)),
  four2 = list(x = c(1, 2, 3, 4), y = c(1, 3, 4, 4.5)),
  five_dec = list(x = 1:5, y = c(10, 7, 6, 2, 1)),
  linearish = list(x = 1:6, y = c(1, 2.1, 2.9, 4.2, 4.9, 6.1)))
out <- list(version = R.version.string)
for (nm in names(cases)) {
  d <- cases[[nm]]
  ip <- interpSpline(d$x, d$y)
  bk <- backSpline(ip)
  n <- length(d$x)
  fd1 <- predict(ip, d$x, deriv = 1)$y
  co <- bk$coefficients
  h <- diff(bk$knots)
  secant <- diff(d$x) / h
  sr <- 1 / fd1[2]; sl <- 1 / fd1[n - 1]
  out[[nm]] <- list(knots = bk$knots, coef = as.vector(co), n = n, inv_fd1 = 1 / fd1, secant = secant,
    first_quad_c2 = (sr - secant[1]) / h[1], last_quad_c2 = (secant[n - 1] - sl) / h[n - 1] * -1,
    first_quad_c1 = secant[1] - (sr - secant[1]) / h[1] * h[1],
    last_slope_right = 1 / fd1[n], forward_c = as.vector(polySpline(ip)$coefficients))
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
