# The series where rStats.js now has a smaller SSE: R's SSE at the same parameters (given), and by R's own search
d <- read.csv("/w/hw2.csv"); p <- split(d, d$id)
r <- t(sapply(p, function(s) {
  y <- ts(s$y, frequency = s$period[1]); l <- s$label[1]; a <- max(s$alpha[1], 1e-300)
  b <- if (l == "level") FALSE else s$beta[1]; g <- if (l %in% c("level", "trend")) FALSE else s$gamma[1]; kind <- if (l == "multiplicative") l else "additive"
  own <- tryCatch(suppressWarnings(if (l == "level") HoltWinters(y, beta = FALSE, gamma = FALSE) else if (l == "trend") HoltWinters(y, gamma = FALSE) else HoltWinters(y, seasonal = kind)), error = function(e) list(SSE = NA))
  c(given = HoltWinters(y, alpha = a, beta = b, gamma = g, seasonal = kind)$SSE, own = own$SSE, now = s$sse[1], old = s$old[1])
}))
cat("series", nrow(r), "largest relative difference of the SSE at the same parameters", max(abs(r[, "given"] / r[, "now"] - 1)), "\n")
k <- !is.na(r[, "own"]); cat("R's own search: errors", sum(!k), "\n"); r <- r[k, ]
cat("R's own search: above by more than 1e-6", sum(r[, "own"] > r[, "now"] * (1 + 1e-6)), "below", sum(r[, "own"] < r[, "now"] * (1 - 1e-6)), "as 1.51.1", sum(abs(r[, "own"] / r[, "old"] - 1) < 1e-6), "\n")
