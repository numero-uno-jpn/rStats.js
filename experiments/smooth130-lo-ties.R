# 1.30.0 experiment 25: the k-d tree with tied x values and small cells (fc = 3 on cars; rounded random x): grids of interpolate predictions
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
out <- list()
mk <- function(name, x, y, span, deg) {
  f <- loess(y ~ x, data.frame(x = x, y = y), span = span, degree = deg)
  g <- seq(min(x), max(x), length.out = 3001)
  out[[name]] <<- list(x = x, y = y, g = g, span = span, degree = deg, n = length(x), interp = num(predict(f, data.frame(x = g))))
}
mk("cars_s0.3_d1", cars[[1]], cars[[2]], 0.3, 1)
mk("cars_s0.3_d2", cars[[1]], cars[[2]], 0.3, 2)
mk("cars_s0.2_d1", cars[[1]], cars[[2]], 0.2, 1)
set.seed(8)
for (k in 1:6) {
  n <- c(40, 60, 80)[(k - 1) %% 3 + 1]
  x <- sort(round(runif(n, 0, 10) * c(1, 0.4)[(k - 1) %/% 3 + 1]))
  y <- sin(x) + rnorm(n, sd = 0.3)
  mk(sprintf("round%d_n%d", k, n), x, y, 0.3 + 0.1 * (k %% 3), 2)
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
