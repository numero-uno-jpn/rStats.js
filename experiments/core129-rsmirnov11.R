# 1.29.0 experiment 6k (6j's script with more variants): qhyper(u, a, b, k), k - qhyper(1 - u, b, a, k) and rhyper(1, a, b, k)
# for the count of A in a group, besides 6j's two.
# Before: from 6i, "less" missed: whether it is "greater" with the samples' sizes swapped; and with ties
# (one uniform per distinct value but the last), the number of values of A (the sample with more left, the first on a
# tie) in a group of k equal values: k - qhyper(u, b, a, k) or qhyper(1 - u, a, b, k) (log section 6).
suppressPackageStartupMessages(library(jsonlite))
rule <- function(sizes, alt, cnt = rep(1, sum(sizes)), variant = 1) {
  m <- sizes[1]; n <- sizes[2]; ml <- m; nl <- n; ax <- numeric(length(cnt))
  for (g in seq_along(cnt)) {
    k <- cnt[g]
    if (g < length(cnt)) {
      u <- if (variant == 5) NA else runif(1)
      if (ml >= nl) { a <- ml; b <- nl } else { a <- nl; b <- ml }
      na <- switch(variant, k - qhyper(u, b, a, k), qhyper(1 - u, a, b, k), qhyper(u, a, b, k), k - qhyper(1 - u, b, a, k), NA)
      if (variant == 5) na <- rhyper(1, a, b, k)
      xk <- if (ml >= nl) na else k - na
    } else xk <- ml
    ax[g] <- xk; ml <- ml - xk; nl <- nl - (k - xk)
  }
  d <- cumsum(ax) / m - cumsum(cnt - ax) / n
  switch(alt, two.sided = max(abs(d)), greater = max(0, d), less = max(0, -d))
}
check <- function(sizes, alt, z = NULL, swap = FALSE, variant = 1, seeds = 1:400) {
  cnt <- if (is.null(z)) rep(1, sum(sizes)) else as.vector(table(z))
  r <- vapply(seeds, function(s) { set.seed(s); rsmirnov(1, sizes = sizes, z = z, alternative = alt) }, 0)
  c <- vapply(seeds, function(s) { set.seed(s); if (swap) rule(rev(sizes), "greater", cnt, variant) else rule(sizes, alt, cnt, variant) }, 0)
  sum(abs(r - c) > 1e-12)
}
z1 <- c(1, 2, 2, 3, 3, 3, 4, 5, 5, 6, 7, 7)
z2 <- c(1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 5, 5)
out <- lapply(1:5, function(v) c(check(c(5, 7), "two.sided", z1, variant = v), check(c(5, 7), "greater", z1, variant = v), check(c(6, 6), "greater", z2, variant = v), check(c(4, 8), "two.sided", z2, variant = v)))
cat(toJSON(out))
