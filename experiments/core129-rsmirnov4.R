# 1.29.0 experiment 6d: rsmirnov with one uniform per distinct value, inverted through the hypergeometric: of the n_k
# observations of value k, qhyper(u, m left, n left, n_k) (or the same counted for the second sample) go to the first
# sample; the last value takes what is left (log section 6). Public functions only.
suppressPackageStartupMessages(library(jsonlite))
cand <- function(n, sizes, z = NULL, alt = "two.sided", seed = 1, second = FALSE, flip = FALSE) {
  set.seed(seed); r <- rsmirnov(n, sizes = sizes, z = z, alternative = alt)
  m <- sizes[1]; nn <- sizes[2]
  zz <- if (is.null(z)) seq_len(m + nn) else z
  cnt <- as.vector(table(zz))
  set.seed(seed)
  sim <- vapply(1:n, function(k) {
    ml <- m; nl <- nn; a <- numeric(length(cnt))
    for (j in seq_along(cnt)) {
      if (j < length(cnt)) {
        u <- runif(1); if (flip) u <- 1 - u
        a[j] <- if (second) cnt[j] - qhyper(u, nl, ml, cnt[j]) else qhyper(u, ml, nl, cnt[j])
      } else a[j] <- ml
      ml <- ml - a[j]; nl <- nl - (cnt[j] - a[j])
    }
    d <- cumsum(a) / m - cumsum(cnt - a) / nn
    switch(alt, two.sided = max(abs(d)), greater = max(d), less = max(-d))
  }, 0)
  max(abs(sim - r))
}
grid <- expand.grid(second = c(FALSE, TRUE), flip = c(FALSE, TRUE))
res <- lapply(seq_len(nrow(grid)), function(i) {
  g <- grid[i, ]
  c(second = g$second, flip = g$flip,
    noties = cand(10, c(5, 7), second = g$second, flip = g$flip),
    ties = cand(10, c(5, 7), c(1, 2, 2, 3, 3, 3, 4, 5, 5, 6, 7, 7), second = g$second, flip = g$flip),
    greater = cand(10, c(5, 7), alt = "greater", second = g$second, flip = g$flip),
    unequal = cand(8, c(9, 4), seed = 3, second = g$second, flip = g$flip))
})
cat(toJSON(res, digits = NA))
