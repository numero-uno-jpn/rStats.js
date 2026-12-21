# W1 numerics, second batch, item 2 (D1444): the range check of forecast's na.interp (the outside reader: when the
# seasonal interpolation leaves [min - R/2, max + R/2] of the observed values, R = max - min, the linear interpolation
# is used). Series with long missing runs at the ends and strong trends, so that the regression fill (and the seasonal
# component of its robust stl) can go far out; for each, R's na.interp, the seasonal reconstruction rebuilt from public
# calls (02-nainterp-steps.R) and the linear interpolation; and a series whose regression is rank-deficient (a cycle
# position never observed). Public calls and printed values only.
suppressPackageStartupMessages(library(forecast))
d17 <- function(x) paste(format(x, digits = 17), collapse = " ")
rebuild <- function(x, freq) {
  miss <- which(is.na(x)); n <- length(x); tt <- seq_len(n)
  ff <- fourier(x, K = min(5, floor(freq / 2))); pp <- poly(tt, degree = min(max(floor(n / 10), 1), 6))
  fit <- lm(as.numeric(x) ~ ff + pp, na.action = na.exclude)
  fill <- as.numeric(x); fill[miss] <- predict(fit, newdata = list(ff = ff, pp = pp))[miss]
  s <- stl(ts(fill, frequency = freq), s.window = 11, robust = TRUE)$time.series[, 1]
  as.numeric(approx(tt, as.numeric(x) - s, xout = tt, rule = 2)$y + s)
}
show <- function(label, x, freq) {
  x <- ts(x, frequency = freq)
  r <- as.numeric(na.interp(x)); b <- rebuild(x, freq)
  l <- approx(seq_along(x), as.numeric(x), xout = seq_along(x), rule = 2)$y
  o <- as.numeric(x)[!is.na(x)]; rg <- max(o) - min(o)
  out <- max(b) > max(o) + 0.5 * rg || min(b) < min(o) - 0.5 * rg
  cat("== ", label, " freq ", freq, " out ", out, " equals_rebuilt ", isTRUE(all.equal(r, b, tolerance = 1e-12)),
      " equals_linear ", isTRUE(all.equal(r, l, tolerance = 1e-12)), "\n", sep = "")
  cat("x", d17(as.numeric(x)), "\n")
  cat("na.interp", d17(r), "\n")
}
set.seed(2026)
for (k in 1:12) {
  n <- sample(c(49, 61, 73, 85), 1)
  x <- 10 + 0.002 * (1:n)^2 * sample(c(-1, 1), 1) + 2 * sin(2 * pi * (1:n) / 12) + rnorm(n, sd = 0.8)
  miss <- c(seq_len(sample(0:3, 1)), n - seq_len(sample(4:11, 1)) + 1, sample(10:(n - 15), 2))
  show(paste("trend", k), replace(x, unique(miss), NA), 12)
}
for (k in 1:8) {
  n <- 61
  x <- 5 + 3 * sin(2 * pi * (1:n) / 12) + rnorm(n, sd = 0.3)
  x[c(20, 21)] <- x[c(20, 21)] + c(15, -15)
  miss <- c(n - 0:(5 + k), 22:24)
  show(paste("spike", k), replace(x, unique(miss), NA), 12)
}
# half of the series missing at the end, a strong polynomial trend: the fill is far out
set.seed(99)
for (k in 1:10) {
  n <- 61
  x <- 10 + 0.0004 * ((1:n) - 20)^3 * sample(c(-1, 1), 1) + 2 * sin(2 * pi * (1:n) / 12) + rnorm(n, sd = 1.5)
  show(paste("half", k), replace(x, (n - 24 + k %% 3):n, NA), 12)
}
# an alternating component (period 2, the harmonic the Fourier terms with K = 5 leave out) and one cycle position
# missing in every cycle: the regression puts there minus the alternating sum of the observed values, far out
set.seed(5)
for (a in c(5, 1, 0.3)) {
  x <- 10 + a * (-1)^(1:60) + rnorm(60, sd = 0.2)
  show(paste("alternating", a), replace(x, seq(6, 60, by = 12), NA), 12)
  show(paste("alternating", a, "one kept"), replace(x, seq(6, 48, by = 12), NA), 12)
}
set.seed(31)
x <- 10 + 2 * sin(2 * pi * (1:30) / 12) + rnorm(30, sd = 0.6)
show("rank-deficient 30 of 12", replace(x, c(2, 7, 11, 19, 23), NA), 12)
x <- 10 + 2 * sin(2 * pi * (1:40) / 4) + rnorm(40, sd = 0.6)
show("quarterly rank-deficient", replace(x, c(3, 7, 11, 15, 19, 23, 27), NA), 4)
x <- 10 + 2 * sin(2 * pi * (1:9) / 2) + rnorm(9, sd = 0.6)
show("n 9 freq 2 (degree max(0, 1))", replace(x, 4, NA), 2)
