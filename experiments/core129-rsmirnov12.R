# 1.29.0 experiment 6l: rsmirnov as a random 2 x G table with fixed margins: r2dtable(1, c(m, n), counts of the
# distinct values) (Patefield's algorithm, one uniform per column but the last), the first row the first sample's
# counts (log section 6). With and without ties, every alternative; "less" also with the rows swapped.
suppressPackageStartupMessages(library(jsonlite))
stat <- function(ax, cnt, m, n, alt) {
  d <- cumsum(ax) / m - cumsum(cnt - ax) / n
  switch(alt, two.sided = max(abs(d)), greater = max(0, d), less = max(0, -d))
}
check <- function(sizes, alt, z = NULL, seeds = 1:400) {
  m <- sizes[1]; n <- sizes[2]
  cnt <- if (is.null(z)) rep(1, m + n) else as.vector(table(z))
  r <- vapply(seeds, function(s) { set.seed(s); rsmirnov(1, sizes = sizes, z = z, alternative = alt) }, 0)
  c1 <- vapply(seeds, function(s) { set.seed(s); t <- r2dtable(1, c(m, n), cnt)[[1]]; stat(t[1, ], cnt, m, n, alt) }, 0)
  c2 <- vapply(seeds, function(s) { set.seed(s); t <- r2dtable(1, c(n, m), cnt)[[1]]; stat(t[2, ], cnt, m, n, alt) }, 0)
  c(r2d = sum(abs(r - c1) > 1e-12), r2d_swapped = sum(abs(r - c2) > 1e-12))
}
z1 <- c(1, 2, 2, 3, 3, 3, 4, 5, 5, 6, 7, 7)
z2 <- c(1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 5, 5)
out <- list(noties_t = check(c(5, 7), "two.sided"), noties_g = check(c(3, 4), "greater"), noties_l = check(c(3, 4), "less"),
  ties_t = check(c(5, 7), "two.sided", z1), ties_g = check(c(6, 6), "greater", z2), ties_l = check(c(4, 8), "less", z2), ties_t2 = check(c(4, 8), "two.sided", z2))
cat(toJSON(out, auto_unbox = TRUE))
