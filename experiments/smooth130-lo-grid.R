# 1.30.0 experiment 19: loess surface = "interpolate" in one predictor, designed probe: predictions on a fine grid are piecewise
# cubic (Hermite blending between the vertices of the k-d tree); the fourth differences locate the vertices.  Also the
# values at the vertices against surface = "direct".
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
out <- list()
mk <- function(name, x, y, cell = 0.2, ...) {
  fi <- loess(y ~ x, data = data.frame(x = x, y = y), control = loess.control(cell = cell), ...)
  fd <- loess(y ~ x, data = data.frame(x = x, y = y), control = loess.control(surface = "direct", cell = cell), ...)
  rx <- range(x)
  g <- seq(rx[1], rx[2], length.out = 4001)
  out[[name]] <<- list(x = x, y = y, g = g, interp = num(predict(fi, data.frame(x = g))), direct = num(predict(fd, data.frame(x = g))),
                       fitted_i = num(fitted(fi)), fitted_d = num(fitted(fd)), n = length(x))
}
set.seed(41)
for (n in c(20, 50, 100, 200, 400)) {
  x <- sort(runif(n, 0, 10)); y <- sin(x) + 0.3 * x + rnorm(n, sd = 0.4)
  mk(sprintf("rand_n%d", n), x, y)
  mk(sprintf("rand_n%d_span0.4", n), x, y, span = 0.4)
  mk(sprintf("rand_n%d_span0.2_d1", n), x, y, span = 0.2, degree = 1)
}
x <- (1:60) / 6; y <- sin(x) + rnorm(60, sd = 0.2)
mk("equal60", x, y)
mk("equal60_span0.3", x, y, span = 0.3)
mk("equal60_cell0.05", x, y, span = 0.3, cell = 0.05)
mk("equal60_cell0.5", x, y, span = 0.3, cell = 0.5)
mk("equal60_cell1", x, y, span = 0.3, cell = 1)
mk("equal60_deg0", x, y, span = 0.3, degree = 0)
mk("equal60_deg1", x, y, span = 0.3, degree = 1)
mk("cars", cars[[1]], cars[[2]])
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
