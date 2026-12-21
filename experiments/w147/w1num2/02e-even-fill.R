# W1 numerics, second batch, item 2 (D1444): for three series of even length where rStats.js's naInterp still differs
# (02b "30 of 12, 5 missing"; 02d "alternating 0.3 one kept" and "quarterly rank-deficient"): R's regression fill and
# the implied robustness scale of R's stl on it (remainder of outer = k - 1, weights of outer = k), against 6 median.
# Public calls and printed values only.
suppressPackageStartupMessages(library(forecast))
d17 <- function(x) paste(format(x, digits = 17), collapse = " ")
steps <- function(label, x, freq) {
  x <- ts(x, frequency = freq); miss <- which(is.na(x)); n <- length(x); tt <- seq_len(n)
  ff <- fourier(x, K = min(5, floor(freq / 2))); pp <- poly(tt, degree = min(max(floor(n / 10), 1), 6))
  fit <- lm(as.numeric(x) ~ ff + pp, na.action = na.exclude)
  fill <- as.numeric(x); fill[miss] <- suppressWarnings(predict(fit, newdata = list(ff = ff, pp = pp)))[miss]
  cat("== ", label, "\nx ", d17(as.numeric(x)), "\nfill ", d17(fill[miss]), "\n", sep = "")
  wrong <- 0
  for (o in 1:15) {
    r0 <- stl(ts(fill, frequency = freq), s.window = 11, inner = 1, outer = o - 1)$time.series[, 3]
    w1 <- stl(ts(fill, frequency = freq), s.window = 11, inner = 1, outer = o)$weights
    a <- abs(as.numeric(r0)); u <- which(w1 > 0 & w1 < 1 & a > 0)
    h <- median(a[u] / sqrt(1 - sqrt(w1[u])))
    if (abs(h - 6 * median(a)) > 1e-9 * h) wrong <- wrong + 1
  }
  cat("passes with a scale other than 6 median:", wrong, "\n")
}
set.seed(147)
mk <- function(n, freq, amp = 2) 10 + amp * sin(2 * pi * (1:n) / freq) + 0.03 * (1:n) + rnorm(n, sd = 0.6)
for (n in c(47, 49, 61)) { x <- mk(n, 12) }
x <- mk(41, 4); x <- mk(41, 4); x <- mk(40, 4); x <- mk(30, 1); x <- mk(25, 12); x <- mk(24, 12)
x <- mk(30, 12)
steps("30 of 12, 5 missing (25 observed)", replace(x, c(2, 7, 11, 19, 23), NA), 12)
set.seed(5)
for (a in c(5, 1, 0.3)) {
  x <- 10 + a * (-1)^(1:60) + rnorm(60, sd = 0.2)
  if (a == 0.3) steps("alternating 0.3 one kept", replace(x, seq(6, 48, by = 12), NA), 12)
}
set.seed(31)
x <- 10 + 2 * sin(2 * pi * (1:30) / 12) + rnorm(30, sd = 0.6)
x <- 10 + 2 * sin(2 * pi * (1:40) / 4) + rnorm(40, sd = 0.6)
steps("quarterly rank-deficient", replace(x, c(3, 7, 11, 15, 19, 23, 27), NA), 4)
