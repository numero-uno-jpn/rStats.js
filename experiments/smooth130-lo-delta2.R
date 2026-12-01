# 1.30.0 experiment 22: is the approximation of delta1, delta2 a function of z = (sqrt(k / trL) - sqrt(k / n)) / (1 - sqrt(k / n)) alone
# (k = number of local parameters)?  Fine span sweeps for n = 40, 100, 400, 1000 (equally spaced and uniform x), degrees 0, 1, 2,
# one predictor; trace.hat exact; surface direct and interpolate
suppressPackageStartupMessages(library(jsonlite))
out <- list(rows = list())
set.seed(5)
for (n in c(40, 100, 400)) {
  for (design in c("equal", "unif")) {
    x <- if (design == "equal") (1:n) / n else sort(runif(n))
    y <- rnorm(n)
    for (deg in 0:2) for (span in exp(seq(log(0.1), log(2), length.out = 36))) {
      if (floor(n * span) < deg + 2 && span <= 1) next
      for (sf in c("direct", "interpolate")) {
        f <- suppressWarnings(loess(y ~ x, data.frame(x = x, y = y), span = span, degree = deg, control = loess.control(surface = sf)))
        out$rows[[length(out$rows) + 1]] <- list(design = design, n = n, span = span, degree = deg, surface = sf, trace = f$trace.hat, d1 = f$one.delta, d2 = f$two.delta, enp = f$enp)
      }
    }
  }
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
