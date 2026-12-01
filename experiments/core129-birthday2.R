# 1.29.0 experiment 9b: the candidate found from 9 (log section 9), checked over the grid and at the edges:
# lambda = n^k exp(-n/c) / (c^(k-1) k! (1 - n/(c(k+1)))), P = 1 - exp(-lambda) for coincident k >= 3; and the cases
# around n > c (k - 1) (a coincidence certain), n < k, non-integer n.
suppressPackageStartupMessages(library(jsonlite))
cand <- function(n, cl, k) { x <- n / cl; -expm1(-(n^k / (cl^(k - 1) * factorial(k))) * exp(-x) / (1 - x / (k + 1))) }
g <- expand.grid(n = c(3, 4, 7, 23, 50, 88, 150, 300, 500, 729, 730, 731), cl = c(30, 365, 1000), k = c(3, 4, 6, 10))
g$r <- mapply(function(n, cl, k) pbirthday(n, classes = cl, coincident = k), g$n, g$cl, g$k)
g$c <- mapply(cand, g$n, g$cl, g$k)
out <- list(maxdiff = max(abs(g$r - g$c)[is.finite(g$c)]), rows = g[abs(g$r - g$c) > 1e-14 | !is.finite(g$c), ],
  nonint = c(pbirthday(88.4, coincident = 3), pbirthday(88, coincident = 3), pbirthday(89, coincident = 3), pbirthday(88.6, coincident = 3)),
  big_ratio = c(pbirthday(130, classes = 30, coincident = 4), pbirthday(91, classes = 30, coincident = 4), pbirthday(120, classes = 30, coincident = 5)))
cat(toJSON(out, digits = NA, dataframe = "rows"))
