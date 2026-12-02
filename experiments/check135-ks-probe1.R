# 1.35.0 fuzz: the asymptotic two-sample Kolmogorov-Smirnov p-value (fuzz135-htest cases 613, 625, 648 differ from
# rStats.js by 1e-6 to 3e-5 relative). R's upper tail of the limit next to Kolmogorov's limiting distribution from its
# two textbook series, each summed until the terms vanish: P(K <= z) = 1 - 2 sum (-1)^(k-1) exp(-2 k^2 z^2) and
# P(K <= z) = sqrt(2 pi) / z sum exp(-(2k-1)^2 pi^2 / (8 z^2)), on a grid of z, for the two-sample and the one-sample
# asymptotic p-values. Public calls only.
suppressPackageStartupMessages(library(jsonlite))
lim_a <- function(z) 2 * sum((-1)^(0:99) * exp(-2 * (1:100)^2 * z^2))
lim_b <- function(z) 1 - sqrt(2 * pi) / z * sum(exp(-(2 * (1:100) - 1)^2 * pi^2 / (8 * z^2)))
zs <- c(0.3, 0.5, 0.7, 0.8, 0.9, 0.95, 0.99, 1, 1.01, 1.1, 1.3, 1.6, 2, 3)
out <- lapply(zs, function(z) {
  m <- 10; n <- 10; q <- z / sqrt(m * n / (m + n))
  two <- psmirnov(q, sizes = c(m, n), exact = FALSE, lower.tail = FALSE)
  x <- qnorm((1:50 - 0.5) / 50)
  list(z = z, series_a = sprintf("%.17g", lim_a(z)), series_b = sprintf("%.17g", lim_b(z)),
    psmirnov_upper = sprintf("%.17g", two))
})
# the cases of the fuzz test, through ks.test
k <- list(ks.test(c(5.993, 14.413, 8.683, 5.386, 10.582, 8.730, 9.878, 10.204, 7.825, 11.222),
  c(9.887, 9.901, 12.901, 11.247, 8.976, 10.627, 9.234, 13.577, 11.052, 6.415), exact = FALSE)$p.value)
cat(toJSON(list(R = R.version.string, grid = out, case625 = sprintf("%.17g", k[[1]]),
  case625_series = sprintf("%.17g", lim_a(0.4 * sqrt(5)))), auto_unbox = TRUE, digits = NA))
