# W1 numerics, second batch, item 2 (D1444): forecast's na.interp on designed series: odd lengths (R's stl takes the
# true median of |remainder| for odd n, D0800), missing values inside, in runs, scattered and at the ends, frequency
# 12, 4 and 1, short seasonal series (at most two periods observed), and series meant to reach the range check (the
# fallback to linear interpolation). Then tsclean and nsdiffs on some of them. And, for the 48-value series of the
# fixture (fuzz1351-na-ts), the implied robustness scale of R's stl on the regression fill (02-nainterp-steps.R):
# remainder of outer = k - 1, weights of outer = k, h = |R| / sqrt(1 - sqrt(w)) against 6 median |R|.
# Public calls and printed values only.
suppressPackageStartupMessages(library(forecast))
d17 <- function(x) paste(format(x, digits = 17), collapse = " ")
out <- function(label, x, freq) {
  cat("== ", label, " freq ", freq, "\n", sep = "")
  cat("x", d17(x), "\n")
  r <- tryCatch(na.interp(ts(x, frequency = freq)), error = function(e) { cat("ERROR:", conditionMessage(e), "\n"); NULL })
  if (!is.null(r)) cat("na.interp", d17(as.numeric(r)), "\n")
  if (freq > 1 && length(x) > 2 * freq) {
    tc <- tryCatch(tsclean(ts(x, frequency = freq)), error = function(e) NULL)
    if (!is.null(tc)) cat("tsclean", d17(as.numeric(tc)), "\n")
    nd <- tryCatch(nsdiffs(ts(x, frequency = freq)), error = function(e) paste("ERROR", conditionMessage(e)))
    cat("nsdiffs", nd, "\n")
  }
}
set.seed(147)
mk <- function(n, freq, amp = 2) 10 + amp * sin(2 * pi * (1:n) / freq) + 0.03 * (1:n) + rnorm(n, sd = 0.6)
for (n in c(47, 49, 61)) {
  x <- mk(n, 12)
  out(paste("odd", n, "one inside"), replace(x, 20, NA), 12)
  out(paste("odd", n, "run of three"), replace(x, 17:19, NA), 12)
  out(paste("odd", n, "scattered"), replace(x, c(5, 23, 40), NA), 12)
  out(paste("odd", n, "first"), replace(x, 1, NA), 12)
  out(paste("odd", n, "last"), replace(x, n, NA), 12)
  out(paste("odd", n, "first two and last"), replace(x, c(1, 2, n), NA), 12)
}
x <- mk(41, 4)
out("quarterly 41 run", replace(x, 10:12, NA), 4)
out("quarterly 41 ends", replace(x, c(1, 41), NA), 4)
x <- mk(40, 4)
out("quarterly 40 run", replace(x, 10:12, NA), 4)
x <- mk(30, 1)
out("non-seasonal run and ends", replace(x, c(1, 10:12, 30), NA), 1)
x <- mk(25, 12)
out("short 25 last", replace(x, 25, NA), 12)
out("short 25 three", replace(x, c(3, 15, 24), NA), 12)
x <- mk(24, 12)
out("two periods 24", replace(x, c(5, 24), NA), 12)
x <- mk(30, 12)
out("30 of 12, 6 missing (24 observed)", replace(x, c(2, 7, 11, 19, 23, 28), NA), 12)
out("30 of 12, 5 missing (25 observed)", replace(x, c(2, 7, 11, 19, 23), NA), 12)
# meant to reach the range check: a short series whose regression fill is far out at the end
set.seed(7)
for (k in 1:6) {
  x <- 10 + 3 * sin(2 * pi * (1:27) / 12) + rnorm(27, sd = 2)
  out(paste("range", k), replace(x, c(25:27), NA), 12)
}
# the fixture's series 1, 7 and 9: the implied robustness scale of R's stl on the regression fill
X <- list(
c(10.952999999999999, 12.129, 12.717000000000001, 11.327, 10.976000000000001, 9.359, 7.0800000000000001, 7.3949999999999996, 9.2469999999999999, 8.6690000000000005, 8.7319999999999993, 9.3209999999999997, 10.914, 13.032, 13.545, 13.071, NA, NA, NA, 7.5140000000000002, 7.1349999999999998, 8.4969999999999999, 7.5, 8.7669999999999995, 11.561999999999999, 12.94, 12.369, 11.952999999999999, 11.035, 12.130000000000001, 12.163, 7.9560000000000004, 7.3239999999999998, 8.1560000000000006, 10.845000000000001, 10.097, 9.2100000000000009, 11.904999999999999, 11.984999999999999, 10.702999999999999, 10.484, 10.807, 8.7530000000000001, 8.016, 6.9279999999999999, 8.0790000000000006, 8.8789999999999996, 11.497999999999999))
for (k in seq_along(X)) {
  x <- ts(X[[k]], frequency = 12); miss <- which(is.na(x)); n <- length(x); tt <- seq_len(n)
  ff <- fourier(x, K = 5); pp <- poly(tt, degree = 4)
  fit <- lm(as.numeric(x) ~ ff + pp, na.action = na.exclude)
  fill <- as.numeric(x); fill[miss] <- predict(fit, newdata = list(ff = ff, pp = pp))[miss]
  cat("== scale, fixture series", k, "\n")
  for (o in 1:15) {
    r0 <- stl(ts(fill, frequency = 12), s.window = 11, inner = 1, outer = o - 1)$time.series[, 3]
    w1 <- stl(ts(fill, frequency = 12), s.window = 11, inner = 1, outer = o)$weights
    a <- abs(as.numeric(r0)); u <- which(w1 > 0 & w1 < 1 & a > 0)
    h <- a[u] / sqrt(1 - sqrt(w1[u]))
    s <- sort(a)
    cat("outer", o, "implied h", d17(median(h)), "spread", d17(diff(range(h))), "6 median", d17(6 * median(a)),
        "ranks", d17(match(TRUE, abs(3 * (s[n / 2 + 1] + s) - median(h)) < 1e-9 * median(h))), "\n")
  }
}
