# 1.33.0 experiment (implementation time): backSpline's end pieces on new designed data (Decisions 12: probe the
# empirical rule before release). 40 increasing data sets: random knots and increments with curvature of either sign
# at each end (convex, concave, mixed, nearly linear). Output only: the forward data and backSpline's coefficients.
suppressPackageStartupMessages(library(jsonlite))
library(splines)
set.seed(133)
out <- list()
for (k in 1:40) {
  n <- sample(4:9, 1)
  x <- sort(runif(n, 0, 10)); x <- x + seq_len(n) * 0.05
  inc <- rexp(n - 1) * exp(seq(-1, 1, length.out = n - 1) * sample(c(-2, -1, 0, 1, 2), 1)) + 0.01
  y <- cumsum(c(runif(1), inc))
  b <- tryCatch(backSpline(interpSpline(x, y)), error = function(e) conditionMessage(e))
  out[[k]] <- if (is.character(b)) list(x = x, y = y, error = b) else list(x = x, y = y, knots = as.vector(b$knots), coef = as.vector(b$coefficients))
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
