# 1.30.0 experiment 23: loess with two predictors: how far is surface = "interpolate" (the default) from "direct", and data for decoding the
# k-d tree and the blending: predictions on a grid and along lines for the interpolate fit; normalize on and off
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
out <- list()
set.seed(61)
mk2 <- function(name, n, span, deg, normalize = TRUE, scale2 = 1) {
  x1 <- runif(n); x2 <- runif(n) * scale2
  y <- sin(3 * x1) * cos(2 * x2 / scale2) + 0.3 * x1 * x2 / scale2 + rnorm(n, sd = 0.1)
  dat <- data.frame(a = x1, b = x2, y = y)
  fi <- loess(y ~ a + b, dat, span = span, degree = deg, normalize = normalize)
  fd <- loess(y ~ a + b, dat, span = span, degree = deg, normalize = normalize, control = loess.control(surface = "direct"))
  fe <- loess(y ~ a + b, dat, span = span, degree = deg, normalize = normalize, control = loess.control(statistics = "exact"))
  g <- expand.grid(a = seq(min(x1) + 1e-9, max(x1) - 1e-9, length.out = 41), b = seq(min(x2) + 1e-9, max(x2) - 1e-9, length.out = 41))
  pi <- predict(fi, g); pd <- predict(fd, g)
  out[[name]] <<- list(x1 = x1, x2 = x2, y = y, n = n, span = span, degree = deg, normalize = normalize,
    fitted_i = num(fitted(fi)), fitted_d = num(fitted(fd)), grid_a = num(g$a), grid_b = num(g$b), pred_i = num(pi), pred_d = num(pd),
    trace_i = fi$trace.hat, d1_i = fi$one.delta, d2_i = fi$two.delta, enp_i = fi$enp, s_i = fi$s,
    trace_d = fd$trace.hat, d1_d = fd$one.delta, d2_d = fd$two.delta, enp_d = fd$enp,
    d1_exact_i = fe$one.delta, d2_exact_i = fe$two.delta, trace_exact_i = fe$trace.hat)
}
for (n in c(100, 300)) for (deg in c(1, 2)) for (span in c(0.3, 0.5, 0.75)) mk2(sprintf("n%d_d%d_s%g", n, deg, span), n, span, deg)
mk2("n100_d2_s0.75_nonorm", 100, 0.75, 2, normalize = FALSE)
mk2("n100_d2_s0.75_scale10", 100, 0.75, 2, scale2 = 10)
mk2("n100_d2_s0.75_scale10_nonorm", 100, 0.75, 2, normalize = FALSE, scale2 = 10)
mk2("n60_d2_s1.5", 60, 1.5, 2)
mk2("n60_d2_s2", 60, 2, 2)
mk2("n60_d1_s2", 60, 2, 1)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
