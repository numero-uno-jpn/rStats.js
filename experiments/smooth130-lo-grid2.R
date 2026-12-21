# 1.30.0 experiment 20: the vertices of the k-d tree in one predictor when the cell holds few points (floor(n span cell) = 0, 1, 2, 3):
# small random data sets, span and cell chosen so that fc takes those values; predictions on a fine grid
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
out <- list()
set.seed(77)
k <- 0
for (n in c(10, 14, 20, 27, 35)) for (fc in 0:3) for (deg in c(1, 2)) {
  span <- min(1, max((fc + 0.4) / (n * 0.2), (deg + 2) / n + 0.05))   # n * span * 0.2 = fc + 0.4 unless the span would be too small
  x <- sort(runif(n, 0, 10)); y <- sin(x) + rnorm(n, sd = 0.3)
  f <- loess(y ~ x, data = data.frame(x = x, y = y), span = span, degree = deg)
  g <- seq(min(x), max(x), length.out = 1201)
  k <- k + 1
  out[[sprintf("n%d_fc%d_d%d", n, fc, deg)]] <- list(x = x, y = y, g = g, span = span, degree = deg, n = n, fc_target = fc, fc = floor(n * span * 0.2),
    interp = num(predict(f, data.frame(x = g))))
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
