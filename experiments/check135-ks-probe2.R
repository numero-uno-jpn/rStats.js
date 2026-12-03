# 1.35.0 fuzz: follow-up of check135-ks-probe1 (R's asymptotic upper tail is 0 at z = 3, where Kolmogorov's limit is
# 3.05e-8). A finer grid of z from 1 to 4, through psmirnov(exact = FALSE) and through ks.test(exact = FALSE) for two
# samples (shifted normal scores) and for one sample against pnorm, next to the limit from its first series summed
# until the terms vanish. Public calls only.
suppressPackageStartupMessages(library(jsonlite))
lim_a <- function(z) 2 * sum((-1)^(0:99) * exp(-2 * (1:100)^2 * z^2))
f <- function(v) sprintf("%.17g", v)
grid <- lapply(c(1, 1.5, 2, 2.2, 2.4, 2.6, 2.8, 2.9, 3, 3.5, 4), function(z) {
  q <- z / sqrt(5)
  list(z = z, limit = f(lim_a(z)), psmirnov = f(psmirnov(q, sizes = c(10, 10), exact = FALSE, lower.tail = FALSE)))
})
# two samples of 40 with D = 1 (z = sqrt(20) = 4.47) and D = 0.6 (z = 2.68)
x <- qnorm((1:40 - 0.5) / 40)
two <- lapply(c(10, 1.3), function(s) { t <- ks.test(x, x + s, exact = FALSE); list(D = f(t$statistic), p = f(t$p.value), limit = f(lim_a(sqrt(20) * t$statistic))) })
# one sample of 50 against pnorm with a shift: D about 0.42 (z = 2.97)
one <- lapply(c(1.1, 0.6), function(s) { t <- ks.test(x + s, "pnorm", exact = FALSE); list(D = f(t$statistic), p = f(t$p.value), limit = f(lim_a(sqrt(40) * t$statistic))) })
cat(toJSON(list(R = R.version.string, grid = grid, two = two, one = one), auto_unbox = TRUE, digits = NA))
