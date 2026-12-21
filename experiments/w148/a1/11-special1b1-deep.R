# A1 item 4 (special1b1, the deep check of gamma and the incomplete gamma): R's gamma, lgamma, pgamma and qgamma at
# designed points: near the poles (-k + d), at the overflow and underflow edges, large arguments, near 1 and 2 (lgamma's
# cancellation), the incomplete gamma on both sides of its mode (x = a (1 + k / sqrt(a))) over shapes from 1e-10 to
# 1e10 and at extreme x, both tails, as logs too, and qgamma at tail probabilities. Values as "%.17g" strings
suppressPackageStartupMessages(library(jsonlite))
g <- function(v) sprintf("%.17g", v)
pole <- c()
for (k in c(1, 2, 10, 50, 100, 170, 171, 180)) for (d in c(1e-15, 1e-10, 1e-5, 0.5)) pole <- c(pole, -k + d, -k - d)
xg <- c(pole, 1e-300, 5e-324, -1e-300, 1e-10, 0.5, 1.5, -0.5, -1.5, 1 + 1e-10, 2 - 1e-10, 1 - 1e-8, 2 + 1e-8,
  10.5, 100, 150, 170, 171, 171.6, 171.62, 171.624, 172, -170.5, -171.5, -177.5, -180.5, -183.5)
xl <- c(xg, 1e10, 1e100, 1e305, 1e308, 2.5e305, -1e10 - 0.5, 3, 4, 1 - 1e-15, 2 + 1e-15)
shapes <- c(1e-10, 0.1, 1, 10, 100, 1e4, 1e6, 1e10)
pg <- list()
for (a in shapes) {
  xs <- unique(c(a * (1 + c(-30, -5, -1, -0.1, 0, 0.1, 1, 5, 30) / sqrt(a)), 1e-300, 1e-10, 1e300))
  xs <- xs[xs > 0]
  for (x in xs) for (lower in c(TRUE, FALSE)) for (lg in c(FALSE, TRUE))
    pg[[length(pg) + 1]] <- list(a = g(a), x = g(x), lower = lower, log = lg, v = g(pgamma(x, a, lower.tail = lower, log.p = lg)))
}
qg <- list()
for (a in shapes) {
  for (p in c(1e-300, 1e-100, 1e-10, 0.01, 0.5, 0.99, 1 - 1e-10)) for (lower in c(TRUE, FALSE))
    qg[[length(qg) + 1]] <- list(a = g(a), p = g(p), lower = lower, log = FALSE, v = g(suppressWarnings(qgamma(p, a, lower.tail = lower))))
  for (lp in c(-1e5, -700, -50, -1e-10)) for (lower in c(TRUE, FALSE))
    qg[[length(qg) + 1]] <- list(a = g(a), p = g(lp), lower = lower, log = TRUE, v = g(suppressWarnings(qgamma(lp, a, lower.tail = lower, log.p = TRUE))))
}
out <- list(gamma = lapply(xg, function(x) list(x = g(x), v = g(suppressWarnings(gamma(x))))),
  lgamma = lapply(xl, function(x) list(x = g(x), v = g(suppressWarnings(lgamma(x))))),
  pgamma = pg, qgamma = qg)
cat(toJSON(out, auto_unbox = TRUE), "\n")
